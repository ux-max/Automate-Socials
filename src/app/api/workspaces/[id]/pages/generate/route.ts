import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUser } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { checkWorkspaceRole } from '@/lib/rbac';
import { aiPageGenerationSchema } from '@/lib/validations';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

// Helper to delay execution (if needed for simulations)
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Generate a random slug from the title
function generateSlug(title: string): string {
  const clean = title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // remove non-alphanumeric/spaces/hyphens
    .replace(/[\s_-]+/g, '-') // collapse spaces/hyphens
    .replace(/^-+|-+$/g, ''); // trim starting/ending hyphens
  return `${clean}-${Math.random().toString(36).substring(2, 7)}`;
}

// Strip markdown block markers and json identifiers from LLM outputs
function cleanJsonResponse(rawText: string): string {
  let clean = rawText.trim();
  if (clean.startsWith('```')) {
    clean = clean.replace(/^```json\s*/i, '').replace(/^```\s*/, '');
    clean = clean.replace(/\s*```$/, '');
  }
  return clean.trim();
}

// Local thematic fallback template builder
function getLocalFallbackTemplate(prompt: string) {
  const lowercase = prompt.toLowerCase();
  
  // Attempt to extract a title from the prompt (e.g. search for text in quotes)
  let extractedTitle = '';
  const quotesMatch = prompt.match(/['"]([^'"]+)['"]/);
  if (quotesMatch && quotesMatch[1] && quotesMatch[1].length < 30) {
    extractedTitle = quotesMatch[1];
  } else {
    // Or take the words after "called" or "named"
    const calledMatch = prompt.match(/(?:called|named)\s+([A-Z][a-zA-Z\s]+)/);
    if (calledMatch && calledMatch[1]) {
      extractedTitle = calledMatch[1].trim();
    }
  }

  // Fallback title if extraction failed
  if (!extractedTitle) {
    if (lowercase.includes('coffee') || lowercase.includes('cafe')) {
      extractedTitle = 'Cozy Cafe & Coffee';
    } else if (lowercase.includes('tech') || lowercase.includes('software')) {
      extractedTitle = 'Tech Solutions';
    } else if (lowercase.includes('music') || lowercase.includes('band')) {
      extractedTitle = 'Music Projects';
    } else {
      extractedTitle = 'My Landing Page';
    }
  }

  // Generate description based on prompt
  let extractedDesc = `Welcome to ${extractedTitle}. Explore my latest updates, projects, and social links here.`;
  if (prompt.length > 30) {
    extractedDesc = prompt.substring(0, 140) + (prompt.length > 140 ? '...' : '');
  }

  // Match and generate custom link objects dynamically
  const links: any[] = [];
  let linkId = 1;

  if (lowercase.includes('menu')) {
    links.push({ id: String(linkId++), label: '☕ View Our Menu', url: 'https://example.com/menu', isHighlighted: true, isVisible: true });
  }
  if (lowercase.includes('order') || lowercase.includes('delivery')) {
    links.push({ id: String(linkId++), label: '🛵 Order Online', url: 'https://example.com/order', isHighlighted: false, isVisible: true });
  }
  if (lowercase.includes('location') || lowercase.includes('address') || lowercase.includes('hours')) {
    links.push({ id: String(linkId++), label: '📍 Hours & Location', url: 'https://example.com/location', isHighlighted: false, isVisible: true });
  }
  if (lowercase.includes('portfolio') || lowercase.includes('projects')) {
    links.push({ id: String(linkId++), label: '💼 View Portfolio Projects', url: 'https://github.com', isHighlighted: true, isVisible: true });
  }
  if (lowercase.includes('resume') || lowercase.includes('cv')) {
    links.push({ id: String(linkId++), label: '📄 Download My Resume', url: 'https://linkedin.com', isHighlighted: false, isVisible: true });
  }
  if (lowercase.includes('chat') || lowercase.includes('calendar') || lowercase.includes('schedule')) {
    links.push({ id: String(linkId++), label: '💬 Schedule a 1-on-1 Chat', url: 'https://calendly.com', isHighlighted: false, isVisible: true });
  }
  if (lowercase.includes('spotify') || lowercase.includes('music') || lowercase.includes('song')) {
    links.push({ id: String(linkId++), label: '🎧 Listen on Spotify', url: 'https://spotify.com', isHighlighted: true, isVisible: true });
  }
  if (lowercase.includes('youtube') || lowercase.includes('video')) {
    links.push({ id: String(linkId++), label: '📺 Watch Latest Videos', url: 'https://youtube.com', isHighlighted: false, isVisible: true });
  }
  if (lowercase.includes('ticket') || lowercase.includes('concert') || lowercase.includes('show')) {
    links.push({ id: String(linkId++), label: '🎫 Buy Tickets', url: 'https://example.com/tickets', isHighlighted: true, isVisible: true });
  }
  if (lowercase.includes('shop') || lowercase.includes('merch') || lowercase.includes('buy')) {
    links.push({ id: String(linkId++), label: '👕 Visit Our Shop', url: 'https://example.com/shop', isHighlighted: false, isVisible: true });
  }

  // If no specific links matched, add general ones
  if (links.length === 0) {
    links.push({ id: String(linkId++), label: '🌐 Official Website', url: 'https://example.com', isHighlighted: true, isVisible: true });
    links.push({ id: String(linkId++), label: '✨ Learn More', url: 'https://example.com/about', isHighlighted: false, isVisible: true });
  }

  // Dynamic color palette choice based on keywords
  let theme: {
    backgroundType: string;
    backgroundColor: string;
    gradientFrom?: string;
    gradientTo?: string;
    textColor: string;
    buttonColor: string;
    buttonTextColor: string;
    buttonStyle: 'rounded' | 'square' | 'pill' | 'shadow';
    fontFamily: 'Inter' | 'Outfit' | 'Playfair Display' | 'Space Grotesk';
  } = {
    backgroundType: 'color',
    backgroundColor: '#F3F4F6',
    textColor: '#1F2937',
    buttonColor: '#4F46E5',
    buttonTextColor: '#FFFFFF',
    buttonStyle: 'rounded',
    fontFamily: 'Inter'
  };

  if (lowercase.includes('brown') || lowercase.includes('coffee') || lowercase.includes('warm') || lowercase.includes('cozy')) {
    theme = {
      backgroundType: 'color',
      backgroundColor: '#FCF8F2',
      textColor: '#3E2723',
      buttonColor: '#8D6E63',
      buttonTextColor: '#FFFFFF',
      buttonStyle: 'rounded',
      fontFamily: 'Playfair Display'
    };
  } else if (lowercase.includes('dark') || lowercase.includes('tech') || lowercase.includes('minimalist') || lowercase.includes('black')) {
    theme = {
      backgroundType: 'gradient',
      backgroundColor: '#0F172A',
      gradientFrom: '#0F172A',
      gradientTo: '#1E293B',
      textColor: '#F8FAFC',
      buttonColor: '#0EA5E9',
      buttonTextColor: '#FFFFFF',
      buttonStyle: 'shadow',
      fontFamily: 'Space Grotesk'
    };
  } else if (lowercase.includes('pink') || lowercase.includes('music') || lowercase.includes('vibrant') || lowercase.includes('indie')) {
    theme = {
      backgroundType: 'gradient',
      backgroundColor: '#1E1B4B',
      gradientFrom: '#1E1B4B',
      gradientTo: '#311042',
      textColor: '#FDF2F8',
      buttonColor: '#D946EF',
      buttonTextColor: '#FFFFFF',
      buttonStyle: 'pill',
      fontFamily: 'Outfit'
    };
  }

  // Social profiles builder
  const socials: any = {};
  if (lowercase.includes('instagram')) socials.instagram = 'https://instagram.com';
  if (lowercase.includes('facebook')) socials.facebook = 'https://facebook.com';
  if (lowercase.includes('twitter') || lowercase.includes('x.com')) socials.twitter = 'https://twitter.com';
  if (lowercase.includes('github')) socials.github = 'https://github.com';
  if (lowercase.includes('linkedin')) socials.linkedin = 'https://linkedin.com';
  if (lowercase.includes('youtube')) socials.youtube = 'https://youtube.com';

  return {
    title: extractedTitle,
    description: extractedDesc,
    theme,
    links,
    socials
  };
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const authUser = await getAuthenticatedUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const workspaceId = params.id;
    const { allowed } = await checkWorkspaceRole(authUser.id, workspaceId, [
      'OWNER',
      'ADMIN',
      'EDITOR',
    ]);

    if (!allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const validation = aiPageGenerationSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validation.error.format() },
        { status: 400 }
      );
    }

    const { prompt } = validation.data;

    const openAiKey = process.env.OPENAI_API_KEY;
    const geminiApiKey = process.env.GEMINI_API_KEY;

    let generatedData: any = null;
    const mockMode = (!openAiKey || openAiKey.trim() === '') && (!geminiApiKey || geminiApiKey.trim() === '');

    const systemPrompt = `You are a high-end designer and AI landing page builder. Your task is to generate a Linktree-like landing page structure in JSON format from a user's prompt.
    The response must match this exact JSON schema:
    {
      "title": "A short engaging landing page title (max 50 chars)",
      "description": "A short bio or subtitle for the header section (max 150 chars)",
      "theme": {
        "backgroundType": "color" or "gradient",
        "backgroundColor": "A Hex color code for fallback or solid background (e.g. '#F3F4F6')",
        "gradientFrom": "Hex color code if backgroundType is gradient, else omit",
        "gradientTo": "Hex color code if backgroundType is gradient, else omit",
        "textColor": "Hex color code for body text (must contrast well with background)",
        "buttonColor": "Hex color code for buttons (must stand out)",
        "buttonTextColor": "Hex color code for text inside buttons (must contrast well with buttonColor)",
        "buttonStyle": "rounded" or "square" or "pill" or "shadow",
        "fontFamily": "Inter" or "Outfit" or "Playfair Display" or "Space Grotesk"
      },
      "links": [
        {
          "id": "unique string id",
          "label": "Call to action label with relevant emoji (e.g. '🛒 Buy Tickets', '🐙 GitHub')",
          "url": "A fully qualified URL matching the action type (default: 'https://example.com/...')",
          "isHighlighted": true or false (true if this link is a primary focus or has animation),
          "isVisible": true
        }
      ],
      "socials": {
        "instagram": "Profile URL or empty string",
        "twitter": "Profile URL or empty string",
        "youtube": "Profile URL or empty string",
        "facebook": "Profile URL or empty string",
        "linkedin": "Profile URL or empty string",
        "github": "Profile URL or empty string",
        "website": "Main website URL or empty string"
      }
    }

    Generate 3 to 5 relevant, context-specific links based on the user's business or personal profile. Choose colors, typography, and buttons that fit the style and mood of the request. Return ONLY the JSON object. Do not output any markup, code blocks, or explanations.`;

    if (mockMode) {
      logger.info(`[AI Page Generate] Running in local template mode.`);
      await sleep(1500); // simulate delay
      generatedData = getLocalFallbackTemplate(prompt);
    } else if (openAiKey && openAiKey.trim() !== '') {
      try {
        logger.info('[AI Page Generate] Requesting template generation from GPT-4o');
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${openAiKey}`,
          },
          body: JSON.stringify({
            model: 'gpt-4o',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: `Create a landing page layout for: "${prompt}"` }
            ],
            response_format: { type: 'json_object' }
          })
        });

        if (res.ok) {
          const data = await res.json();
          const content = data.choices?.[0]?.message?.content || '';
          if (content) {
            const cleaned = cleanJsonResponse(content);
            generatedData = JSON.parse(cleaned);
          }
        } else {
          logger.warn(`[AI Page Generate] OpenAI returned error status ${res.status}. Falling back.`);
        }
      } catch (err) {
        logger.error('[AI Page Generate] OpenAI request failed', err);
      }
    }

    // Try Gemini if OpenAI failed or is not available
    if (!generatedData && geminiApiKey && geminiApiKey.trim() !== '') {
      try {
        logger.info('[AI Page Generate] Requesting template generation from Gemini');
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: `${systemPrompt}\n\nUser request: Create a landing page layout for: "${prompt}"` }
                ]
              }
            ],
            generationConfig: {
              responseMimeType: 'application/json'
            }
          })
        });

        if (res.ok) {
          const data = await res.json();
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            const cleaned = cleanJsonResponse(text);
            generatedData = JSON.parse(cleaned);
          }
        } else {
          logger.warn(`[AI Page Generate] Gemini returned error status ${res.status}. Falling back.`);
        }
      } catch (err) {
        logger.error('[AI Page Generate] Gemini request failed', err);
      }
    }

    // Last resort fallback
    if (!generatedData) {
      logger.warn('[AI Page Generate] Both APIs failed. Using local fallback.');
      generatedData = getLocalFallbackTemplate(prompt);
    }

    // Ensure generatedData fits what we need and save to DB
    const title = generatedData.title || 'My AI Landing Page';
    const description = generatedData.description || '';
    
    // Sanitize theme settings
    const rawTheme = generatedData.theme || {};
    const theme = {
      backgroundType: rawTheme.backgroundType || 'color',
      backgroundColor: rawTheme.backgroundColor || '#F3F4F6',
      gradientFrom: rawTheme.gradientFrom || undefined,
      gradientTo: rawTheme.gradientTo || undefined,
      textColor: rawTheme.textColor || '#1F2937',
      buttonColor: rawTheme.buttonColor || '#4F46E5',
      buttonTextColor: rawTheme.buttonTextColor || '#FFFFFF',
      buttonStyle: ['rounded', 'square', 'pill', 'shadow'].includes(rawTheme.buttonStyle) 
        ? rawTheme.buttonStyle 
        : 'rounded',
      fontFamily: ['Inter', 'Outfit', 'Playfair Display', 'Space Grotesk'].includes(rawTheme.fontFamily)
        ? rawTheme.fontFamily
        : 'Inter'
    };

    // Sanitize and guarantee link schema values (maps 'text' -> 'label' if LLM chooses 'text')
    const links = (generatedData.links || []).map((link: any, index: number) => {
      return {
        id: link.id || String(index + 1),
        label: link.label || link.text || link.title || 'Link Button',
        url: link.url || 'https://example.com',
        isHighlighted: typeof link.isHighlighted === 'boolean' ? link.isHighlighted : false,
        isVisible: true
      };
    });

    // Sanitize socials
    const rawSocials = generatedData.socials || {};
    const socials = {
      instagram: rawSocials.instagram || '',
      twitter: rawSocials.twitter || rawSocials.x || '',
      youtube: rawSocials.youtube || '',
      facebook: rawSocials.facebook || '',
      linkedin: rawSocials.linkedin || '',
      github: rawSocials.github || '',
      website: rawSocials.website || ''
    };

    const slug = generateSlug(title);

    const landingPage = await prisma.landingPage.create({
      data: {
        workspaceId,
        title,
        slug,
        description,
        theme,
        links,
        socials,
        settings: {
          seoTitle: title,
          seoDescription: description
        },
        published: true
      }
    });

    logger.info(`[AI Page Generate] Successfully created AI page ${landingPage.id} with slug ${slug}`);
    return NextResponse.json({ success: true, landingPage }, { status: 201 });
  } catch (error: any) {
    logger.error(`[AI Page Generate] Route failed for workspace ${params.id}`, error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
