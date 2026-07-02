import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser, createSupabaseServerClient } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { checkWorkspaceRole } from '@/lib/rbac';
import { generateProductPostSchema } from '@/lib/validations';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------------------------------------------------------------------------
// STYLE PROMPT SYSTEM
// These prompts describe the ENTIRE scene including the product rendered
// naturally inside it. The AI model receives the original product image as
// a reference and re-generates the product within the described scene.
// ---------------------------------------------------------------------------
const STYLE_PROMPTS: Record<string, Record<string, string>> = {
  Product: {
    'Agency': 'A high-end Vogue-style hero campaign photoshoot of this exact product package. Dramatic editorial lighting, bold luxury backdrop, cinematic depth of field. The product is the hero placed on a dramatic surface, premium commercial photography.',
    'Lifestyle': 'A lived-in, in-context product photograph. This exact product package placed naturally on a kitchen counter / wooden table / outdoor picnic spread with organic surroundings, warm natural lighting, cozy domestic scene.',
    'Editorial': 'A bold fashion-magazine editorial art piece featuring this exact product package. Creative styling, artistic color grading, high contrast lighting, avant-garde creative direction.',
    'Studio': 'A clean catalog hero photoshoot of this exact product package sitting on a stone or plaster podium/block, solid neutral grey backdrop, crisp commercial studio lighting, sharp focus, clean shadows.',
    'E-commerce': 'A clean standard white-background e-commerce product listing of this exact product package. Flat pure white backdrop, bright soft even lighting, no shadows, sharp details, centered product.',
    'Director\'s Cut': 'A cinematic dramatic high-end lighting scene with this exact product package. Dark moody backdrop with warm spotlights and atmospheric haze, epic cinematic spotlighting, volumetric light beams.'
  },
  Model: {
    'Agency': 'A high-end Vogue-style hero campaign photoshoot showing a beautiful fashion model confidently holding this exact product package. Dramatic editorial lighting, bold luxury backdrop, commercial photography.',
    'Lifestyle': 'A warm lifestyle photograph showing a smiling young woman casually holding and eating from this exact product package in a natural setting like a park bench, home kitchen, or living room. Realistic warm lighting, candid natural pose.',
    'Editorial': 'A bold fashion-magazine editorial piece showing a stylish model posing with this exact product package. Creative styling, artistic color grading, high contrast artistic lighting, avant-garde direction.',
    'Studio': 'A clean catalog photoshoot of a model presenting this exact product package in a professional studio. Soft studio lighting, neutral solid background, the model holds the product forward toward camera.',
    'E-commerce': 'A clean lifestyle e-commerce shot of a model holding this exact product package and smiling. Bright soft even lighting, neutral modern interior background, relatable pose.',
    'Director\'s Cut': 'A cinematic dramatic high-end lighting shot of a model holding this exact product package. Dark moody atmosphere with warm spotlights and cinematic haze, dramatic shadows on the model\'s face.'
  }
};

// ---------------------------------------------------------------------------
// PiAPI Flux Kontext — SUBJECT-PRESERVING scene generation.
// Sends the product image as reference. Flux Kontext keeps the product
// packaging, text, branding, and colors EXACTLY intact while generating
// a completely new photoshoot scene around it.
// ---------------------------------------------------------------------------
async function piApiKontext(
  piApiKey: string,
  productImageUrl: string,
  prompt: string,
): Promise<Buffer | null> {
  logger.info(`[AI Product Generate] PiAPI Flux Kontext — prompt: ${prompt.substring(0, 100)}...`);

  const taskRes = await fetch('https://api.piapi.ai/api/v1/task', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': piApiKey,
    },
    body: JSON.stringify({
      model: 'Qubico/flux1-dev-advanced',
      task_type: 'kontext',
      input: {
        image: productImageUrl,
        prompt,
        seed: Math.floor(Math.random() * 2147483647) + 1,
      }
    })
  });

  if (!taskRes.ok) {
    const errText = await taskRes.text();
    logger.warn(`[AI Product Generate] PiAPI Kontext task creation failed: ${taskRes.status} — ${errText}`);
    return null;
  }

  const taskData = await taskRes.json();
  const taskId = taskData.data?.task_id;
  if (!taskId) {
    logger.warn('[AI Product Generate] PiAPI Kontext returned no task_id');
    return null;
  }

  logger.info(`[AI Product Generate] PiAPI Kontext task created: ${taskId}. Polling...`);

  // Kontext takes ~40-50s. Poll for up to 90 seconds.
  for (let i = 0; i < 45; i++) {
    await sleep(2000);
    const pollRes = await fetch(`https://api.piapi.ai/api/v1/task/${taskId}`, {
      method: 'GET',
      headers: { 'x-api-key': piApiKey },
    });
    if (!pollRes.ok) continue;

    const pollData = await pollRes.json();
    const status = pollData.data?.status;

    if (status === 'completed') {
      const outputUrl = pollData.data?.output?.image_url || pollData.data?.output?.image_urls?.[0];
      if (outputUrl) {
        logger.info(`[AI Product Generate] PiAPI Kontext completed! Output: ${outputUrl}`);
        const downloadRes = await fetch(outputUrl);
        if (downloadRes.ok) {
          const arrayBuffer = await downloadRes.arrayBuffer();
          return Buffer.from(arrayBuffer);
        }
      }
      return null;
    } else if (status === 'failed') {
      logger.warn('[AI Product Generate] PiAPI Kontext task failed.');
      return null;
    }
  }

  logger.warn('[AI Product Generate] PiAPI Kontext task timed out after 90s.');
  return null;
}

// ---------------------------------------------------------------------------
// Gemini Native img2img — uses Gemini's multimodal generation with product
// image as inline context. Gemini natively re-generates the product in scene.
// ---------------------------------------------------------------------------
async function geminiImg2Img(
  geminiApiKey: string,
  productImageUrl: string,
  prompt: string,
): Promise<Buffer | null> {
  logger.info(`[AI Product Generate] Gemini native img2img generation`);

  // First download the product image to get base64
  const imgRes = await fetch(productImageUrl);
  if (!imgRes.ok) return null;
  const imgArrayBuffer = await imgRes.arrayBuffer();
  const base64Image = Buffer.from(imgArrayBuffer).toString('base64');

  // Determine mime type
  const contentType = imgRes.headers.get('content-type') || 'image/png';
  const mimeType = contentType.split(';')[0].trim();

  const geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${geminiApiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              inlineData: {
                mimeType,
                data: base64Image,
              }
            },
            {
              text: prompt,
            }
          ]
        }
      ],
      generationConfig: {
        responseModalities: ["IMAGE"],
      }
    })
  });

  if (!geminiRes.ok) {
    const errText = await geminiRes.text();
    logger.warn(`[AI Product Generate] Gemini img2img failed: ${geminiRes.status} — ${errText}`);
    return null;
  }

  const resJson = await geminiRes.json();
  const base64Data = resJson.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (base64Data) {
    logger.info('[AI Product Generate] Gemini native img2img generation succeeded');
    return Buffer.from(base64Data, 'base64');
  }

  logger.warn('[AI Product Generate] Gemini response did not contain image data');
  return null;
}

// ---------------------------------------------------------------------------
// MAIN POST HANDLER
// ---------------------------------------------------------------------------
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string, productId: string } }
) {
  try {
    // 1. Authenticate User
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      logger.warn('[AI Product Generate] Unauthorized access attempt');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id: workspaceId, productId } = params;

    // 2. Check RBAC
    const { allowed } = await checkWorkspaceRole(authUser.id, workspaceId, [
      'OWNER',
      'ADMIN',
      'EDITOR',
    ]);

    if (!allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // 3. Parse and Validate body
    const body = await request.json();
    const validation = generateProductPostSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.format() },
        { status: 400 }
      );
    }

    const { shootWith, style, additionalInstructions, generateText } = validation.data;

    // 4. Retrieve Product details
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product || product.workspaceId !== workspaceId) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // 5. Setup Keys & Supabase
    const openAiKey = process.env.OPENAI_API_KEY;
    const geminiApiKey = process.env.GEMINI_API_KEY;
    const hfToken = process.env.HF_TOKEN;
    const piApiKey = process.env.PI_API_KEY;
    const supabase = createSupabaseServerClient();

    const filename = `product_ai_${Date.now()}_${Math.random().toString(36).substring(2)}.png`;
    const storagePath = `public/${filename}`;

    const mockMode = (!hfToken || hfToken.trim() === '') && 
                   (!openAiKey || openAiKey.trim() === '') && 
                   (!geminiApiKey || geminiApiKey.trim() === '') &&
                   (!piApiKey || piApiKey.trim() === '');

    if (mockMode) {
      logger.info(`[AI Product Generate] No AI API Keys configured. Running in Mock Mode.`);
      await sleep(1500);
      const caption = `Introducing ${product.name}! ✨\n\nOur unique selling point: ${product.usp}.\n\nAbout the product: ${product.description}.\n\nDesigned for perfection, styled as a ${style}. ${additionalInstructions ? `Note: ${additionalInstructions}` : ''}`;
      const hashtags = ['ProductLaunch', 'CreativeMarketing', style.replace(/\s+/g, ''), 'SmartAutomation'];
      return NextResponse.json({
        success: true,
        imageUrl: product.imageUrl,
        caption,
        hashtags,
        mock: true,
      });
    }

    // =====================================================================
    // PHASE A: BUILD THE IMAGE GENERATION PROMPT
    //
    // Use the style + shootWith to build a detailed prompt. If GPT-4o is
    // available, we ask it to refine the prompt after analyzing the product
    // image, so it can describe the exact packaging details (colors, text,
    // shape) for the image model to faithfully reproduce.
    // =====================================================================
    const baseStylePrompt = STYLE_PROMPTS[shootWith]?.[style] || STYLE_PROMPTS['Product']['Studio'];

    let imagePrompt = `${baseStylePrompt} The product is "${product.name}" — ${product.usp}. Faithfully reproduce the exact product packaging from the reference image: same colors, text, logo placement, shape. Do NOT invent new packaging. ${additionalInstructions || ''}`.trim();

    if (openAiKey && openAiKey.trim() !== '' && product.imageUrl) {
      try {
        logger.info(`[AI Product Generate] Using GPT-4o vision to build a precise product description`);
        const visionRes = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${openAiKey}`,
          },
          body: JSON.stringify({
            model: 'gpt-4o',
            messages: [
              {
                role: 'system',
                content: `You are a world-class commercial product photography director. You will be shown a product image.

Your job:
1. Analyze the product packaging in high detail:
   - Identify the exact product category (e.g. snack bar, drink can, cosmetic jar, chocolate bar, supplement pouch).
   - Read all text on the label/packaging (e.g. brand name, product line, flavor name like "SUPERYOU", "PROTEIN WAFER", "STRAWBERRY CREME").
   - Spot the color palette, shape, materials, and overall branding style.
2. Formulate a single, extremely detailed, professional product photoshoot prompt that describes the exact product and a premium environment styled in: "${style}".

Style guidelines: ${baseStylePrompt}

The prompt MUST follow these guidelines to achieve unmatched realism:
- **Product & Text Preservation**: Describe the packaging type, its key colors, logo placement, and exact text labels (e.g. "SUPERYOU"). Add instructions like: "The text '[exact text]' must be perfectly sharp, legible, and printed cleanly on the wrapper".
- **Dynamic Angles & Laying**: Instead of always upright, suggest a dynamic composition. E.g. "The product package is lying slightly angled on a slate block", or "tilted on a soft surface".
- **Complementary Ingredients & Food Props**: If the product is food or beverage, include beautifully styled matching elements. E.g. "Next to the package, a delicious crispy wafer cookie split in half shows layers of pink cream", "fresh strawberry powder dusts the slate block", or "fresh raw ingredients scattered around the background".
- **Premium Background & Props**: Specify luxurious styling elements that match the product colors. E.g. "draped in flowing pink silk and satin fabric folds", "placed on a polished dark marble tabletop", or "resting on a textured grey slate stone platform".
- **Cinematic Lighting & Atmosphere**: Request high-end lighting details. E.g. "dramatic volumetric spotlights casting clean sharp shadows", "soft diffuse rim lighting highlighting the edges", "subtle wisps of atmospheric smoke/haze in the background".
- **Single Paragraph format**: Do NOT include explanations, bullet points, or intros. Return only the final detailed prompt optimized for Flux/Kontext models.
${additionalInstructions ? `- Also incorporate: ${additionalInstructions}` : ''}

Return ONLY a JSON object: {"imagePrompt": "your prompt here"}. No markdown formatting.`,
              },
              {
                role: 'user',
                content: [
                  {
                    type: 'text',
                    text: `Product: "${product.name}". USP: "${product.usp}". Description: "${product.description}". Generate the image prompt now.`,
                  },
                  {
                    type: 'image_url',
                    image_url: { url: product.imageUrl },
                  },
                ],
              },
            ],
            response_format: { type: 'json_object' },
          }),
        });

        if (visionRes.ok) {
          const visionData = await visionRes.json();
          const contentStr = visionData.choices?.[0]?.message?.content;
          if (contentStr) {
            const parsed = JSON.parse(contentStr.trim());
            if (parsed.imagePrompt) {
              imagePrompt = parsed.imagePrompt;
              logger.info(`[AI Product Generate] GPT-4o refined prompt: ${imagePrompt.substring(0, 120)}...`);
            }
          }
        }
      } catch (err: any) {
        logger.error('[AI Product Generate] GPT-4o vision prompt refinement failed, using base prompt', err);
      }
    }

    // =====================================================================
    // PHASE B: IMAGE GENERATION — REFERENCE-BASED (img2img)
    //
    // Send the ORIGINAL product image as the input reference to an img2img
    // model. The AI sees the product packaging and re-renders it natively
    // within the described scene — with proper lighting, shadows, and
    // context. No manual compositing needed.
    //
    // Denoise controls how much the AI transforms the image:
    //   Product mode: 0.50 — preserves more of the original packaging
    //   Model mode:   0.62 — allows more freedom to add a human model
    //
    // Fallback chain: PiAPI img2img → Gemini native → text2img fallback
    // =====================================================================
    let imageBuffer: Buffer | null = null;
    const denoise = shootWith === 'Model' ? 0.62 : 0.50;

    // --- 1. Primary: PiAPI Flux Kontext (Qubico/flux1-dev-advanced) ---
    if (!imageBuffer && piApiKey && piApiKey.trim() !== '' && product.imageUrl) {
      try {
        imageBuffer = await piApiKontext(piApiKey, product.imageUrl, imagePrompt);
      } catch (err: any) {
        logger.error('[AI Product Generate] PiAPI Kontext failed', err);
      }
    }

    // --- 2. Fallback: Gemini native with image context ---
    if (!imageBuffer && geminiApiKey && geminiApiKey.trim() !== '' && product.imageUrl) {
      try {
        const geminiPrompt = `Generate a professional commercial ${style} photoshoot image of this exact product. ${imagePrompt} Faithfully reproduce the product packaging from the reference image with correct branding, colors, and text.`;
        imageBuffer = await geminiImg2Img(geminiApiKey, product.imageUrl, geminiPrompt);
      } catch (err: any) {
        logger.error('[AI Product Generate] Gemini img2img failed', err);
      }
    }

    // --- 3. Fallback: Hugging Face text-to-image (no reference, last resort) ---
    if (!imageBuffer && hfToken && hfToken.trim() !== '') {
      try {
        logger.info('[AI Product Generate] Falling back to Hugging Face text-to-image (no reference)');
        const { HfInference } = await import('@huggingface/inference');
        const hf = new HfInference(hfToken);
        const imageBlob = await hf.textToImage({
          model: 'XLabs-AI/flux-RealismLora',
          inputs: imagePrompt,
        }) as any;

        if (imageBlob instanceof Blob) {
          const arrayBuffer = await imageBlob.arrayBuffer();
          imageBuffer = Buffer.from(arrayBuffer);
        }
      } catch (err: any) {
        logger.error('[AI Product Generate] Hugging Face text-to-image failed', err);
      }
    }

    // --- 4. Fallback: OpenAI DALL-E 3 (text-to-image, last resort) ---
    if (!imageBuffer && openAiKey && openAiKey.trim() !== '') {
      try {
        logger.info('[AI Product Generate] Falling back to DALL-E 3 text-to-image');
        const imageRes = await fetch('https://api.openai.com/v1/images/generations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${openAiKey}`,
          },
          body: JSON.stringify({
            model: 'dall-e-3',
            prompt: imagePrompt,
            n: 1,
            size: '1024x1024',
          })
        });
        if (imageRes.ok) {
          const imageData = await imageRes.json();
          const generatedUrl = imageData.data?.[0]?.url;
          if (generatedUrl) {
            const downloadRes = await fetch(generatedUrl);
            if (downloadRes.ok) {
              const arrayBuffer = await downloadRes.arrayBuffer();
              imageBuffer = Buffer.from(arrayBuffer);
            }
          }
        }
      } catch (err: any) {
        logger.error('[AI Product Generate] DALL-E 3 text-to-image failed', err);
      }
    }

    // =====================================================================
    // PHASE C: UPLOAD TO STORAGE
    // =====================================================================
    let imageUrl = '';
    if (imageBuffer) {
      const { error: uploadError } = await supabase.storage
        .from('post-media')
        .upload(storagePath, imageBuffer, {
          contentType: 'image/png',
          upsert: true,
        });

      if (uploadError) {
        throw new Error(`Supabase Storage upload failed: ${uploadError.message}`);
      }

      const { data: { publicUrl } } = supabase.storage
        .from('post-media')
        .getPublicUrl(storagePath);
      imageUrl = publicUrl;
    } else {
      logger.warn('[AI Product Generate] All image generation failed. Using original product image.');
      imageUrl = product.imageUrl;
    }

    // =====================================================================
    // PHASE D: TEXT COPY GENERATION
    // =====================================================================
    let caption = `Get ready for ${product.name}! 🌟\n\nDesigned to showcase excellence: ${product.description}\n\nKey advantage: ${product.usp}`;
    let hashtags: string[] = ['ProductCatalog', 'SocialMarketing', style.replace(/\s+/g, '')];

    if (generateText && openAiKey && openAiKey.trim() !== '') {
      try {
        logger.info('[AI Product Generate] Generating marketing copy using GPT-4o');
        const textRes = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${openAiKey}`,
          },
          body: JSON.stringify({
            model: 'gpt-4o',
            messages: [
              {
                role: 'system',
                content: 'You are an elite copywriting agent specializing in high-conversion social media ads and posts. Write a highly persuasive caption and include 3-5 related hashtags. Highlight the product details and its USP. Return your response in JSON format matching the schema: {"caption": "your copy text here", "hashtags": ["tag1", "tag2", "tag3"]}. Return ONLY the JSON object.',
              },
              {
                role: 'user',
                content: `Product Name: "${product.name}". USP: "${product.usp}". About: "${product.description}". Visual Scene generated: "${imagePrompt}". Create an engaging social post caption.`,
              },
            ],
            response_format: { type: 'json_object' },
          })
        });

        if (textRes.ok) {
          const textData = await textRes.json();
          const contentStr = textData.choices?.[0]?.message?.content || '';
          if (contentStr) {
            const parsed = JSON.parse(contentStr.trim());
            if (parsed.caption) {
              caption = parsed.caption;
            }
            if (parsed.hashtags) {
              hashtags = parsed.hashtags;
            }
          }
        }
      } catch (err: any) {
        logger.error('[AI Product Generate] Text generation failed, using fallback', err);
      }
    }

    return NextResponse.json({
      success: true,
      imageUrl,
      caption,
      hashtags,
    });
  } catch (error: any) {
    logger.error(`[AI Product Generate] Pipeline failed for workspace ${params.id}, product ${params.productId}`, error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
