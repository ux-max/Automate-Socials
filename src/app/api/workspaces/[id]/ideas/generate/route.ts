import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { checkWorkspaceRole } from '@/lib/rbac';
import { logger } from '@/lib/logger';
import { HfInference } from '@huggingface/inference';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const generateIdeaSchema = z.object({
  topic: z.string().min(1, 'Topic/Prompt is required').max(1000, 'Topic is too long'),
});

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function cleanJSONString(str: string): string {
  let inString = false;
  let escaped = false;
  let result = '';
  
  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    if (char === '\\') {
      escaped = !escaped;
      result += char;
    } else if (char === '"') {
      if (!escaped) {
        inString = !inString;
      }
      escaped = false;
      result += char;
    } else if (char === '\n' || char === '\r') {
      if (inString) {
        result += '\\n';
      } else {
        result += char;
      }
      escaped = false;
    } else if (char === '\t') {
      if (inString) {
        result += '\\t';
      } else {
        result += char;
      }
      escaped = false;
    } else {
      escaped = false;
      result += char;
    }
  }
  return result;
}

function parseMalformedJSON(str: string): any {
  try {
    const cleaned = cleanJSONString(str);
    const parsed = JSON.parse(cleaned);
    
    if (parsed && Array.isArray(parsed.ideas)) {
      parsed.ideas = parsed.ideas.map((idea: any) => {
        if (Array.isArray(idea.text)) {
          idea.text = idea.text.join('\n');
        }
        return idea;
      });
      return parsed;
    }
  } catch (parseError: any) {
    logger.warn(`[AI Ideas Generate] Standard JSON parse failed, trying regex extraction: ${parseError.message}`);
  }

  try {
    const ideas: any[] = [];
    const textRegex = /"text"\s*:\s*(\[[^\]]+\]|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g;
    const typeRegex = /"type"\s*:\s*["'](Text|Carousel|Reel|Video)["']/i;
    const tagsRegex = /"suggestedTags"\s*:\s*\[([^\]]*)\]/;

    const blocks = str.split(/\{\s*"text"|\{\s*'text'/);
    for (let i = 1; i < blocks.length; i++) {
      const block = blocks[i];
      
      const typeMatch = block.match(typeRegex);
      const type = typeMatch ? typeMatch[1] : 'Text';

      const tagsMatch = block.match(tagsRegex);
      let suggestedTags: string[] = [];
      if (tagsMatch) {
        suggestedTags = tagsMatch[1]
          .split(',')
          .map(t => t.replace(/["'\s]/g, ''))
          .filter(t => t.length > 0);
      }

      let rawText = '';
      const textMatch = ('"text"' + block).match(textRegex);
      if (textMatch) {
        rawText = textMatch[0].replace(/"text"\s*:\s*/, '').trim();
      } else {
        const upToType = block.split(/"type"/i)[0].trim();
        rawText = upToType.replace(/^:\s*/, '').replace(/,$/, '').trim();
      }

      let text = '';
      if (rawText.startsWith('[') && rawText.endsWith(']')) {
        try {
          const arr = JSON.parse(cleanJSONString(rawText));
          if (Array.isArray(arr)) {
            text = arr.join('\n');
          }
        } catch (e) {
          text = rawText
            .replace(/[\[\]]/g, '')
            .split(',')
            .map(item => item.replace(/^[ "'\s\n\r]+|[ "'\s\n\r]+$/g, ''))
            .filter(Boolean)
            .join('\n');
        }
      } else {
        text = rawText.replace(/^["']|["']$/g, '');
        text = text.replace(/\\n/g, '\n').replace(/\\"/g, '"');
      }

      if (text.trim()) {
        ideas.push({
          text,
          type,
          suggestedTags
        });
      }
    }

    if (ideas.length > 0) {
      logger.info(`[AI Ideas Generate] Regex extraction successfully recovered ${ideas.length} ideas.`);
      return { ideas };
    }
  } catch (err: any) {
    logger.error('[AI Ideas Generate] Regex fallback parsing also failed', err);
  }

  return null;
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // 1. Authenticate User
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const workspaceId = params.id;

    // 2. Check RBAC
    const { allowed } = await checkWorkspaceRole(authUser.id, workspaceId, [
      'OWNER',
      'ADMIN',
      'EDITOR',
    ]);

    if (!allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // 3. Validate body
    const body = await request.json();
    const validation = generateIdeaSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.format() },
        { status: 400 }
      );
    }

    const { topic } = validation.data;

    // 4. Setup Keys
    const hfToken = process.env.HF_TOKEN;
    const openAiKey = process.env.OPENAI_API_KEY;
    const geminiApiKey = process.env.GEMINI_API_KEY;

    const mockMode = (!openAiKey || openAiKey.trim() === '') && 
                     (!geminiApiKey || geminiApiKey.trim() === '') &&
                     (!hfToken || hfToken.trim() === '');

    if (mockMode) {
      logger.info(`[AI Ideas Generate] No AI API Keys configured. Running in Mock Mode.`);
      await sleep(1500);

      // Generate context-aware mocks
      const t = topic.toLowerCase();
      let suggestions = [];
      const emojis = ['🚀', '📈', '✨', '💡', '🔥', '🌟', '🎯', '⚡️', '🙌', '👀'];
      const randomEmoji = () => emojis[Math.floor(Math.random() * emojis.length)];
      const randomTopicHook = () => {
        const hooks = [
          `Let's talk about ${topic}!`,
          `Are you ready to transform your approach to ${topic}?`,
          `Here is the ultimate guide to mastering ${topic}.`,
          `Why is everyone talking about ${topic} right now?`,
          `Here is my favorite strategy for ${topic}.`
        ];
        return hooks[Math.floor(Math.random() * hooks.length)];
      };

      if (t.includes('productivity') || t.includes('time')) {
        suggestions = [
          {
            text: `Unlock an extra 10 hours a week with the 'batching' method. Group all meetings on Tuesday and Thursday to preserve deep focus blocks on Monday/Wednesday/Friday. ${randomEmoji()} #ProductivityTips #TimeManagement`,
            type: "Text",
            suggestedTags: ["Educational"]
          },
          {
            text: `Slide 1: Feeling overwhelmed? 📉\nSlide 2: Meet the 2-minute rule. If it takes < 2 mins, do it now. ${randomEmoji()}\nSlide 3: Result: 0 micro-stressors, high momentum.\nSlide 4: Try it today! #WorkplaceProductivity`,
            type: "Carousel",
            suggestedTags: ["Educational", "Promotion"]
          },
          {
            text: `[Visual: Host sits at desk typing fast, text bubble overlays: 'How I save 10 hours/week']. Caption: Here is my secret time-hack: time blocking. Split your calendar into themed blocks. Try it and let us know! ${randomEmoji()} #ReelTips #Workflow`,
            type: "Reel",
            suggestedTags: ["Culture"]
          }
        ];
      } else if (t.includes('hiring') || t.includes('team') || t.includes('job')) {
        suggestions = [
          {
            text: `We are growing! 🚀 We're looking for a Full-stack Engineer who loves NextJS and Postgres. Work in a highly collaborative setting and build products from scratch. Apply now! ${randomEmoji()} #TechJobs #NextJS`,
            type: "Text",
            suggestedTags: ["Hiring"]
          },
          {
            text: `Slide 1: Why join our team? 🌿\nSlide 2: Competitive salary & remote-first work environment. ${randomEmoji()}\nSlide 3: Health insurance & unlimited learning credits.\nSlide 4: We build things together! Check out open roles at the link! #CompanyCulture`,
            type: "Carousel",
            suggestedTags: ["Hiring", "Culture"]
          },
          {
            text: `[Visual: Fast cuts of smiling team members in video calls or meeting up]. Caption: What does building Automate Socials look like? Dynamic, creative, and remote-first. We are hiring engineers today! Apply now. ${randomEmoji()} #TeamCulture`,
            type: "Reel",
            suggestedTags: ["Culture", "Hiring"]
          }
        ];
      } else {
        suggestions = [
          {
            text: `${randomTopicHook()} ${randomEmoji()}\n\nElevate your ${topic} strategy today. Focus on consistency over volume, and make sure your posts speak directly to your audience's biggest paint points. #Expertise #Strategy #${topic.replace(/\s+/g, '')}`,
            type: "Text",
            suggestedTags: ["Educational"]
          },
          {
            text: `Slide 1: Mastering ${topic} in 3 steps ${randomEmoji()}\nSlide 2: Step 1: Research your audience challenges.\nSlide 3: Step 2: Formulate 3 distinct actionable solutions.\nSlide 4: Step 3: Implement and collect data.\nWhich step is hardest for you? #Tips`,
            type: "Carousel",
            suggestedTags: ["Educational"]
          },
          {
            text: `[Visual: Video host holds up product pointing at the screen].\n\nCaption: Let's talk about ${topic}. Most people think it is complicated. It's not! Just focus on this one simple framework: Listen first, publish second. ${randomEmoji()} #Reels #Growth #${topic.replace(/\s+/g, '')}`,
            type: "Video",
            suggestedTags: ["Educational", "Promotion"]
          }
        ];
      }

      return NextResponse.json({
        success: true,
        ideas: suggestions,
        mock: true,
      });
    }

    // Call LLM for generation
    const systemPrompt = `You are an elite creative director specializing in social media copy, viral hooks, and digital marketing ideas.
Your task is to take the user's topic or prompt and generate exactly 3 high-quality post ideas matching different formats.

Return exactly 3 ideas in this format:
- Idea 1: Format type 'Text' (Suitable for text platforms like LinkedIn/Facebook).
- Idea 2: Format type 'Carousel' (A slide-by-slide structure, e.g. Slide 1:, Slide 2:, etc. suitable for Instagram slides or LinkedIn PDFs).
- Idea 3: Format type 'Reel' or 'Video' (Short video script layout showing [Visual scene direction] + spoken caption text).

For each idea, assign 1-3 suggested tags from this list: "Educational", "Promotion", "Hiring", "Culture", "BehindTheScenes", "Engagement".

Return your response ONLY in JSON format matching this schema:
{
  "ideas": [
    {
      "text": "the detailed post text description or slide-by-slide copy",
      "type": "Text | Carousel | Reel | Video",
      "suggestedTags": ["Educational", "Culture"]
    }
  ]
}

Make sure text contains engaging copywriting, matching emojis, and hashtags. Return ONLY the JSON object. Do not wrap in markdown code blocks.`;

    const userPrompt = `Topic/Prompt: "${topic}"`;

    let generatedJson: any = null;

    // Try OpenAI first
    if (openAiKey && openAiKey.trim() !== '') {
      try {
        logger.info('[AI Ideas Generate] Generating ideas using OpenAI GPT-4o');
        const aiRes = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${openAiKey}`,
          },
          body: JSON.stringify({
            model: 'gpt-4o',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ],
            response_format: { type: 'json_object' },
            temperature: 0.85,
          })
        });

        if (aiRes.ok) {
          const resData = await aiRes.json();
          const content = resData.choices?.[0]?.message?.content;
          if (content) {
            generatedJson = parseMalformedJSON(content.trim());
          }
        } else {
          const errText = await aiRes.text();
          logger.warn(`[AI Ideas Generate] OpenAI failed: ${aiRes.status} — ${errText}`);
        }
      } catch (err: any) {
        logger.error('[AI Ideas Generate] OpenAI generation call failed', err);
      }
    }

    // Try Gemini fallback
    if (!generatedJson && geminiApiKey && geminiApiKey.trim() !== '') {
      try {
        logger.info('[AI Ideas Generate] Generating ideas using Gemini Flash fallback');
        const geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${geminiApiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: systemPrompt },
                  { text: userPrompt }
                ]
              }
            ],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.85,
            }
          })
        });

        if (geminiRes.ok) {
          const resData = await geminiRes.json();
          const text = resData.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            generatedJson = parseMalformedJSON(text.trim());
          }
        } else {
          const errText = await geminiRes.text();
          logger.warn(`[AI Ideas Generate] Gemini failed: ${geminiRes.status} — ${errText}`);
        }
      } catch (err: any) {
        logger.error('[AI Ideas Generate] Gemini generation call failed', err);
      }
    }

    // Try Hugging Face fallback
    if (!generatedJson && hfToken && hfToken.trim() !== '') {
      logger.info('[AI Ideas Generate] Attempting Hugging Face text generation fallback loop');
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
          logger.info(`[AI Ideas Generate] Requesting Hugging Face text model: ${model}`);
          const res = await hf.chatCompletion({
            model,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ],
            max_tokens: 1500,
            temperature: 0.85,
          });

          let contentStr = res.choices?.[0]?.message?.content || '';
          if (contentStr) {
            contentStr = contentStr.trim();
            logger.info(`[AI Ideas Generate] HF ideas completion payload from ${model}: "${contentStr}"`);

            if (contentStr.startsWith('```')) {
              const cleanedMatch = contentStr.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
              if (cleanedMatch && cleanedMatch[1]) {
                contentStr = cleanedMatch[1].trim();
              }
            }

            try {
              const parsed = parseMalformedJSON(contentStr);
              if (parsed && parsed.ideas && Array.isArray(parsed.ideas)) {
                generatedJson = parsed;
                logger.info(`[AI Ideas Generate] Successfully generated ideas using Hugging Face model: ${model}`);
                break;
              }
            } catch (e: any) {
              logger.warn(`[AI Ideas Generate] Hugging Face JSON parse failed for model ${model}: ${e.message}`);
            }
          }
        } catch (err: any) {
          logger.warn(`[AI Ideas Generate] Hugging Face model ${model} failed: ${err.message || err}`);
        }
      }
    }

    if (generatedJson && generatedJson.ideas && Array.isArray(generatedJson.ideas)) {
      return NextResponse.json({
        success: true,
        ideas: generatedJson.ideas,
      });
    }

    throw new Error('All AI generation models failed or returned invalid response format.');
  } catch (error: any) {
    logger.error(`[AI Ideas Generate] Generate ideas failed for workspace ${params.id}`, error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
