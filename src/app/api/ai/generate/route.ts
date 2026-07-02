import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser, createSupabaseServerClient } from '@/lib/supabase-server';
import { checkWorkspaceRole } from '@/lib/rbac';
import { aiGenerationSchema } from '@/lib/validations';
import { logger } from '@/lib/logger';
import { HfInference } from '@huggingface/inference';

// Helper to delay execution
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Downloads a relevant placeholder image from Unsplash and uploads it to Supabase Storage.
 * Used as a fallback if the user's OpenAI/HuggingFace account lacks DALL-E/Ideogram access or during Mock mode.
 */
async function handleMockImageUpload(prompt: string, supabase: any, storagePath: string): Promise<string> {
  const lowercasePrompt = prompt.toLowerCase();
  let mockSourceUrl = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1024&auto=format&fit=crop'; // Abstract default

  if (
    lowercasePrompt.includes('code') || 
    lowercasePrompt.includes('dev') || 
    lowercasePrompt.includes('tech') || 
    lowercasePrompt.includes('programm') || 
    lowercasePrompt.includes('comput')
  ) {
    mockSourceUrl = 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?q=80&w=1024&auto=format&fit=crop'; // Tech coding
  } else if (
    lowercasePrompt.includes('market') || 
    lowercasePrompt.includes('business') || 
    lowercasePrompt.includes('sale') || 
    lowercasePrompt.includes('money') || 
    lowercasePrompt.includes('chart')
  ) {
    mockSourceUrl = 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=1024&auto=format&fit=crop'; // Marketing charts
  } else if (
    lowercasePrompt.includes('nature') || 
    lowercasePrompt.includes('mountain') || 
    lowercasePrompt.includes('travel') || 
    lowercasePrompt.includes('sky') || 
    lowercasePrompt.includes('forest')
  ) {
    mockSourceUrl = 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?q=80&w=1024&auto=format&fit=crop'; // Nature/Valley
  }

  logger.info(`[AI Generate] Downloading image placeholder from Unsplash: ${mockSourceUrl}`);
  const imageResponse = await fetch(mockSourceUrl);
  if (!imageResponse.ok) {
    throw new Error(`Failed to fetch placeholder image: ${imageResponse.statusText}`);
  }
  const arrayBuffer = await imageResponse.arrayBuffer();
  const imageBuffer = Buffer.from(arrayBuffer);

  const { error: uploadError } = await supabase.storage
    .from('post-media')
    .upload(storagePath, imageBuffer, {
      contentType: 'image/png',
      upsert: true,
    });

  if (uploadError) {
    throw new Error(`Placeholder image Supabase upload failed: ${uploadError.message}`);
  }

  const { data: { publicUrl } } = supabase.storage
    .from('post-media')
    .getPublicUrl(storagePath);

  return publicUrl;
}

/**
 * POST /api/ai/generate
 * Generates assets using Hugging Face (black-forest-labs/FLUX.1-schnell for images, Qwen/Qwen2.5-72B-Instruct for text) or OpenAI.
 * Falls back to Unsplash mock images if both platforms are unavailable.
 */
export async function POST(req: Request) {
  try {
    // 1. Authenticate user
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      logger.warn('[AI Generate] Unauthorized access attempt');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Parse and validate payload
    const body = await req.json();
    const validation = aiGenerationSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.format() },
        { status: 400 }
      );
    }

    const { prompt, generateText, workspaceId } = validation.data;

    // 3. Verify workspace authorization
    const { allowed } = await checkWorkspaceRole(authUser.id, workspaceId, [
      'OWNER',
      'ADMIN',
      'EDITOR',
      'VIEWER',
    ]);

    if (!allowed) {
      logger.warn(`[AI Generate] User ${authUser.id} forbidden from workspace ${workspaceId}`);
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const geminiApiKey = process.env.GEMINI_API_KEY;
    const piApiKey = process.env.PI_API_KEY;
    const hfToken = process.env.HF_TOKEN;
    const apiKey = process.env.OPENAI_API_KEY;
    const supabase = createSupabaseServerClient();
    const filename = `ai_${Date.now()}_${Math.random().toString(36).substring(2)}.png`;
    const storagePath = `public/${filename}`;

    let imageUrl = '';
    let caption = '';
    let hashtags: string[] = [];
    let imageFallback = false;
    const mockMode = (!hfToken || hfToken.trim() === '') && 
                   (!apiKey || apiKey.trim() === '') && 
                   (!geminiApiKey || geminiApiKey.trim() === '') &&
                   (!piApiKey || piApiKey.trim() === '');

    // --- MOCK FALLBACK MODE (No keys configured) ---
    if (mockMode) {
      logger.info(`[AI Generate] Neither HF_TOKEN, OPENAI_API_KEY, GEMINI_API_KEY, nor PI_API_KEY configured. Running in Mock Mode.`);
      
      // Simulate API latency
      await sleep(1500);

      // Download and upload Unsplash image
      imageUrl = await handleMockImageUpload(prompt, supabase, storagePath);

      // Generate context-aware mock caption
      if (generateText) {
        const words = prompt.trim().split(/\s+/).slice(0, 5).join(' ');
        caption = `Here is a custom social media concept created for: "${words}..."! 🚀\n\nThis mock content demonstrates how our GPT-4o integration generates context-appropriate copy and engaging descriptions for your marketing channels based on your prompt details.`;
        hashtags = ['SocialsAI', 'AutomationMock', 'ContentSuite', 'AICreative'];
      }

      return NextResponse.json({
        mock: true,
        imageUrl,
        caption,
        hashtags,
      });
    }

    // --- IMAGE GENERATION (PiAPI, Google Gemini API, Hugging Face FLUX, or OpenAI Fallback) ---
    let imageBuffer: Buffer | null = null;

    // 1. Try Nano Banana (PiAPI or Gemini AI Studio) first if key is configured
    const activePiApiKey = (piApiKey && piApiKey.trim() !== '') ? piApiKey : 
                           (geminiApiKey && geminiApiKey.trim() !== '' && !geminiApiKey.startsWith('AQ.')) ? geminiApiKey : null;
    const activeGeminiApiKey = (geminiApiKey && geminiApiKey.trim() !== '' && geminiApiKey.startsWith('AQ.')) ? geminiApiKey : null;

    if (activePiApiKey) {
      logger.info(`[AI Generate] Dispatching Nano Banana (PiAPI) image generation: nano-banana-pro`);
      try {
        const taskRes = await fetch('https://api.piapi.ai/api/v1/task', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': activePiApiKey,
          },
          body: JSON.stringify({
            model: 'gemini',
            task_type: 'nano-banana-pro',
            input: {
              prompt: prompt,
              output_format: 'png',
              aspect_ratio: '1:1',
              resolution: '1K'
            }
          })
        });

        if (taskRes.ok) {
          const taskData = await taskRes.json();
          const taskId = taskData.data?.task_id;
          if (taskId) {
            logger.info(`[AI Generate] PiAPI task created successfully. Task ID: ${taskId}. Polling...`);
            let completed = false;
            let piapiImageUrl = '';
            
            // Poll for task completion (up to 30 attempts, sleeping 1s each)
            for (let i = 0; i < 30; i++) {
              await sleep(1000);
              const pollRes = await fetch(`https://api.piapi.ai/api/v1/task/${taskId}`, {
                method: 'GET',
                headers: {
                  'x-api-key': activePiApiKey,
                }
              });

              if (pollRes.ok) {
                const pollData = await pollRes.json();
                const status = pollData.data?.status;
                if (status === 'completed') {
                  piapiImageUrl = pollData.data?.output?.image_urls?.[0] || pollData.data?.output?.image_url;
                  completed = true;
                  logger.info(`[AI Generate] PiAPI task completed! Image URL: ${piapiImageUrl}`);
                  break;
                } else if (status === 'failed') {
                  logger.warn(`[AI Generate] PiAPI task failed during execution.`);
                  break;
                }
              } else {
                logger.warn(`[AI Generate] PiAPI task polling failed with status: ${pollRes.status}`);
              }
            }

            if (completed && piapiImageUrl) {
              const downloadRes = await fetch(piapiImageUrl);
              if (downloadRes.ok) {
                const arrayBuffer = await downloadRes.arrayBuffer();
                imageBuffer = Buffer.from(arrayBuffer);
                logger.info(`[AI Generate] Successfully downloaded generated image from PiAPI`);
              }
            }
          } else {
            logger.warn(`[AI Generate] PiAPI response did not contain a valid task ID: ${JSON.stringify(taskData)}`);
          }
        } else {
          const errText = await taskRes.text();
          logger.warn(`[AI Generate] PiAPI task creation failed: ${errText}`);
        }
      } catch (err: any) {
        logger.error(`[AI Generate] Nano Banana API image generation failed: ${err.message || err}. Falling back.`);
      }
    }

    if (!imageBuffer && activeGeminiApiKey) {
      logger.info(`[AI Generate] Dispatching Google Gemini native image generation: gemini-2.5-flash-image`);
      try {
        const geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${activeGeminiApiKey}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: prompt
                  }
                ]
              }
            ],
            generationConfig: {
              responseModalities: ["IMAGE"]
            }
          })
        });

        if (geminiRes.ok) {
          const resJson = await geminiRes.json();
          const base64Data = resJson.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
          if (base64Data) {
            imageBuffer = Buffer.from(base64Data, 'base64');
            logger.info(`[AI Generate] Successfully generated image natively via Gemini API`);
          } else {
            logger.warn(`[AI Generate] Gemini API response did not contain inlineData: ${JSON.stringify(resJson)}`);
          }
        } else {
          const errText = await geminiRes.text();
          logger.warn(`[AI Generate] Gemini API image generation failed with status ${geminiRes.status}: ${errText}`);
        }
      } catch (err: any) {
        logger.error(`[AI Generate] Gemini API image generation error: ${err.message || err}`);
      }
    }

    // 2. Try Hugging Face FLUX as next fallback if no imageBuffer yet
    if (!imageBuffer && hfToken && hfToken.trim() !== '') {
      logger.info(`[AI Generate] Dispatching Hugging Face image generation model: black-forest-labs/FLUX.1-schnell`);
      try {
        const hf = new HfInference(hfToken);
        const imageBlob = await hf.textToImage({
          model: 'black-forest-labs/FLUX.1-schnell',
          inputs: prompt,
        }) as any;
        
        if (imageBlob instanceof Blob) {
          const arrayBuffer = await imageBlob.arrayBuffer();
          imageBuffer = Buffer.from(arrayBuffer);
        } else if (typeof imageBlob === 'string') {
          if (imageBlob.startsWith('data:')) {
            const base64Data = imageBlob.split(',')[1];
            imageBuffer = Buffer.from(base64Data, 'base64');
          } else {
            const downloadRes = await fetch(imageBlob);
            if (downloadRes.ok) {
              const arrayBuffer = await downloadRes.arrayBuffer();
              imageBuffer = Buffer.from(arrayBuffer);
            }
          }
        }
      } catch (err: any) {
        logger.warn(`[AI Generate] Hugging Face generation failed: ${err.message || err}. Trying OpenAI fallback.`);
      }
    }

    // 3. Try OpenAI DALL-E as next fallback if no imageBuffer yet
    if (!imageBuffer && apiKey && apiKey.trim() !== '') {
      logger.info(`[AI Generate] Dispatching OpenAI DALL-E image generation`);
      try {
        let imageRes = await fetch('https://api.openai.com/v1/images/generations', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: 'dall-e-3',
            prompt: prompt,
            n: 1,
            size: '1024x1024',
          }),
        });

        // Retry with DALL-E 2 if DALL-E 3 fails due to model access or quota
        if (!imageRes.ok) {
          const errText = await imageRes.text();
          let errMsg = '';
          try {
            const errJson = JSON.parse(errText);
            errMsg = errJson.error?.message || '';
          } catch (e) {
            errMsg = errText;
          }

          logger.warn(`[AI Generate] DALL-E 3 generation failed: ${errMsg}. Trying DALL-E 2...`);
          imageRes = await fetch('https://api.openai.com/v1/images/generations', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              model: 'dall-e-2',
              prompt: prompt,
              n: 1,
              size: '1024x1024',
            }),
          });
        }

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
        } else {
          const errText = await imageRes.text();
          logger.error(`[AI Generate] OpenAI DALL-E image generation failed on both models: ${errText}`);
        }
      } catch (err: any) {
        logger.error(`[AI Generate] OpenAI Image generation failed: ${err.message}`);
      }
    }

    // --- UPLOAD IMAGE BUFFER TO STORAGE ---
    if (imageBuffer) {
      logger.info(`[AI Generate] Streaming generated image to Supabase Storage: ${storagePath}`);
      const { error: uploadError } = await supabase.storage
        .from('post-media')
        .upload(storagePath, imageBuffer, {
          contentType: 'image/png',
          upsert: true,
        });

      if (uploadError) {
        logger.error(`[AI Generate] Supabase upload failed: ${uploadError.message}`);
        throw new Error(`Supabase Storage upload failed: ${uploadError.message}`);
      }

      const { data: { publicUrl } } = supabase.storage
        .from('post-media')
        .getPublicUrl(storagePath);

      imageUrl = publicUrl;
    } else {
      // Fallback to Unsplash placeholder image
      logger.warn(`[AI Generate] Image generation unavailable on both platforms. Falling back to Unsplash placeholder.`);
      imageUrl = await handleMockImageUpload(prompt, supabase, storagePath);
      imageFallback = true;
    }

    // --- TEXT AND HASHTAG GENERATION (GPT-4o or Hugging Face Fallback) ---
    if (generateText) {
      let textGenerated = false;

      // Try OpenAI GPT-4o first if apiKey is provided
      if (apiKey && apiKey.trim() !== '') {
        try {
          logger.info(`[AI Generate] Requesting GPT-4o text generation with image context: ${imageUrl}`);
          const textRes = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${apiKey}`,
            },
            body: JSON.stringify({
              model: 'gpt-4o',
              messages: [
                {
                  role: 'system',
                  content: 'You are an expert social media manager and content creator. Write an engaging social media post caption and include 3-5 relevant hashtags. Keep it under 2000 characters. Return your response in JSON format matching the schema: {"caption": "your caption text here", "hashtags": ["tag1", "tag2", "tag3"]}. Return ONLY the JSON object, with no markdown formatting or block quotes.',
                },
                {
                  role: 'user',
                  content: [
                    {
                      type: 'text',
                      text: `Based on this prompt/concept: "${prompt}", and the generated image context, create a matching post caption and related hashtags.`,
                    },
                    {
                      type: 'image_url',
                      image_url: {
                        url: imageUrl,
                      },
                    },
                  ],
                },
              ],
              response_format: { type: 'json_object' },
            }),
          });

          if (textRes.ok) {
            const textData = await textRes.json();
            let contentStr = textData.choices?.[0]?.message?.content || '';
            if (contentStr) {
              contentStr = contentStr.trim();
              logger.info(`[AI Generate] GPT-4o text completion payload: "${contentStr}"`);
              
              if (contentStr.startsWith('```')) {
                const cleanedMatch = contentStr.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
                if (cleanedMatch && cleanedMatch[1]) {
                  contentStr = cleanedMatch[1].trim();
                }
              }

              try {
                const parsed = JSON.parse(contentStr);
                caption = parsed.caption || '';
                hashtags = parsed.hashtags || [];
                textGenerated = true;
                logger.info(`[AI Generate] Successfully generated text using OpenAI GPT-4o`);
              } catch (e: any) {
                logger.warn(`[AI Generate] GPT-4o JSON parse failed, using raw text: ${e.message}`);
                caption = contentStr;
                textGenerated = true;
              }
            }
          } else {
            const errBody = await textRes.text();
            logger.warn(`[AI Generate] OpenAI text generation failed with status ${textRes.status}: ${errBody}. Falling back to Hugging Face.`);
          }
        } catch (err: any) {
          logger.error(`[AI Generate] OpenAI text generation error: ${err.message || err}. Falling back to Hugging Face.`);
        }
      }

      // Fallback to Hugging Face if OpenAI failed or wasn't tried
      if (!textGenerated && hfToken && hfToken.trim() !== '') {
        logger.info(`[AI Generate] Attempting Hugging Face text generation fallback loop`);
        const hf = new HfInference(hfToken);
        const textModels = [
          'meta-llama/Meta-Llama-3-8B-Instruct',
          'Qwen/Qwen2.5-72B-Instruct',
          'Qwen/Qwen2.5-7B-Instruct',
          'Qwen/Qwen2.5-1.5B-Instruct',
          'microsoft/Phi-3-mini-4k-instruct'
        ];

        for (const model of textModels) {
          try {
            logger.info(`[AI Generate] Requesting Hugging Face text model: ${model}`);
            const res = await hf.chatCompletion({
              model,
              messages: [
                {
                  role: 'system',
                  content: 'You are an expert social media manager and content creator. Write an engaging social media post caption and include 3-5 relevant hashtags. Keep it under 2000 characters. Return your response in JSON format matching the schema: {"caption": "your caption text here", "hashtags": ["tag1", "tag2", "tag3"]}. Return ONLY the JSON object, with no markdown formatting or block quotes.',
                },
                {
                  role: 'user',
                  content: `Based on this prompt/concept: "${prompt}", create the post caption and related hashtags.`,
                },
              ],
              max_tokens: 500,
            });

            let contentStr = res.choices?.[0]?.message?.content || '';
            if (contentStr) {
              contentStr = contentStr.trim();
              logger.info(`[AI Generate] HF text completion payload from ${model}: "${contentStr}"`);

              if (contentStr.startsWith('```')) {
                const cleanedMatch = contentStr.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
                if (cleanedMatch && cleanedMatch[1]) {
                  contentStr = cleanedMatch[1].trim();
                }
              }

              try {
                const parsed = JSON.parse(contentStr);
                caption = parsed.caption || '';
                hashtags = parsed.hashtags || [];
              } catch (e: any) {
                logger.warn(`[AI Generate] HF JSON parse failed, using raw text: ${e.message}`);
                caption = contentStr;
              }

              textGenerated = true;
              logger.info(`[AI Generate] Successfully generated text using Hugging Face model: ${model}`);
              break; // Stop trying other models
            }
          } catch (err: any) {
            logger.warn(`[AI Generate] Hugging Face text model ${model} failed: ${err.message || err}`);
          }
        }
      }

      // If text is still not generated, use mock fallback
      if (!textGenerated) {
        logger.warn(`[AI Generate] Text generation failed on all live providers. Falling back to mock text.`);
        const words = prompt.trim().split(/\s+/).slice(0, 5).join(' ');
        caption = `Here is a custom social media concept created for: "${words}..."! 🚀\n\nThis mock content demonstrates how our GPT-4o integration generates context-appropriate copy and engaging descriptions for your marketing channels based on your prompt details.`;
        hashtags = ['SocialsAI', 'AutomationMock', 'ContentSuite', 'AICreative'];
      }

      // Extract hashtags via regex if they were not populated by JSON
      if (hashtags.length === 0 && caption) {
        const hashRegex = /#(\w+)/g;
        const matches = caption.match(hashRegex);
        if (matches) {
          hashtags = matches.map(tag => tag.replace('#', ''));
        }
      }
    }

    return NextResponse.json({
      success: true,
      imageUrl,
      caption,
      hashtags,
      imageFallback,
    });
  } catch (error: any) {
    logger.error('[AI Generate] Route execution failed', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
