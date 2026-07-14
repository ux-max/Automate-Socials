import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

function cleanJsonResponse(rawText: string): string {
  let clean = rawText.trim();
  if (clean.startsWith('```')) {
    clean = clean.replace(/^```json\s*/i, '').replace(/^```\s*/, '');
    clean = clean.replace(/\s*```$/, '');
  }
  return clean.trim();
}

export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { prompt, type } = body; // type can be 'animated' or 'image'

    if (!prompt || !prompt.trim()) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    const bgType = type === 'image' ? 'image' : 'animated';

    const geminiApiKey = process.env.GEMINI_API_KEY;
    if (!geminiApiKey) {
      return NextResponse.json({ error: 'Gemini API key is not configured' }, { status: 500 });
    }

    let systemPrompt = '';
    if (bgType === 'image') {
      systemPrompt = `You are a professional UI/UX designer. The user wants to generate an AI image background based on this description: "${prompt}".
Your task is to analyze the prompt and return the best contrasting theme colors that will remain highly readable on top of this generated background image.
The response must match this exact JSON schema:
{
  "backgroundType": "image",
  "textColor": "Hex color code for body text (must contrast perfectly and have high visibility on top of the generated background image. Use white '#FFFFFF' for dark/colorful backgrounds, and dark grey '#111827' or black for light backgrounds)",
  "buttonColor": "Hex color code for buttons (must stand out and look harmonious)",
  "buttonTextColor": "Hex color code for text inside buttons (must contrast perfectly with buttonColor)"
}
Return ONLY the JSON object. Do not output any markup, markdown tags, or explanations.`;
    } else {
      systemPrompt = `You are a professional UI/UX designer. Your task is to generate a beautiful, modern landing page background color scheme from a user's prompt (e.g. "warm coffee brown cozy", "minimalist dark slate", "pastel pink garden").
The response must match this exact JSON schema:
{
  "backgroundType": "animated",
  "backgroundColor": "A Hex color code for fallback (e.g. '#F3F4F6')",
  "gradientFrom": "Hex color code for animated gradient start color (e.g. '#6366F1')",
  "gradientTo": "Hex color code for animated gradient end color (e.g. '#EC4899')",
  "textColor": "Hex color code for body text (must contrast perfectly and have high visibility on top of the generated background. Use white '#FFFFFF' or very light colors for dark backgrounds, and dark grey '#111827' or black for light backgrounds)",
  "buttonColor": "Hex color code for buttons (must stand out and look harmonious)",
  "buttonTextColor": "Hex color code for text inside buttons (must contrast perfectly with buttonColor)"
}
Note: The backgroundType MUST always be exactly "animated".
Return ONLY the JSON object. Do not output any markup, markdown tags, or explanations.`;
    }

    logger.info(`[AI Background Generate] Requesting background ${bgType} palette from Gemini for: "${prompt}"`);

    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: `${systemPrompt}\n\nUser request: Create a background style guide for: "${prompt}"` }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: 'application/json'
        }
      })
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gemini returned error status ${res.status}: ${errText}`);
    }

    const data = await res.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      throw new Error('Gemini returned an empty response candidate');
    }

    const cleaned = cleanJsonResponse(text);
    const parsedData = JSON.parse(cleaned);

    let palette = {};
    if (bgType === 'image') {
      const seed = Math.floor(Math.random() * 1000000);
      const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1080&height=1920&nologo=true&seed=${seed}`;
      palette = {
        backgroundType: 'image',
        backgroundImageUrl: imageUrl,
        backgroundColor: '#111827',
        textColor: parsedData.textColor || '#FFFFFF',
        buttonColor: parsedData.buttonColor || '#4F46E5',
        buttonTextColor: parsedData.buttonTextColor || '#FFFFFF'
      };
    } else {
      palette = {
        backgroundType: 'animated',
        backgroundColor: parsedData.backgroundColor || '#F3F4F6',
        gradientFrom: parsedData.gradientFrom || '#6366F1',
        gradientTo: parsedData.gradientTo || '#EC4899',
        textColor: parsedData.textColor || '#111827',
        buttonColor: parsedData.buttonColor || '#4F46E5',
        buttonTextColor: parsedData.buttonTextColor || '#FFFFFF'
      };
    }

    return NextResponse.json({ success: true, palette });
  } catch (error: any) {
    logger.error('[AI Background Generate] Generation failed', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
