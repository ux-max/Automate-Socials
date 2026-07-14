import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { Inter, Outfit, Playfair_Display, Space_Grotesk } from 'next/font/google';

// Load Google Fonts
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const outfit = Outfit({ subsets: ['latin'], variable: '--font-outfit', display: 'swap' });
const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-playfair', display: 'swap' });
const space = Space_Grotesk({ subsets: ['latin'], variable: '--font-space', display: 'swap' });

interface LinkNode {
  id: string;
  label: string;
  url: string;
  icon?: string;
  isHighlighted: boolean;
  isVisible: boolean;
}

interface ThemeSettings {
  backgroundType: 'color' | 'gradient' | 'animated' | 'image';
  backgroundColor: string;
  gradientFrom?: string;
  gradientTo?: string;
  backgroundImageUrl?: string;
  textColor: string;
  buttonColor: string;
  buttonTextColor: string;
  buttonStyle: 'rounded' | 'square' | 'pill' | 'shadow';
  fontFamily: 'Inter' | 'Outfit' | 'Playfair Display' | 'Space Grotesk';
  layout?: 'classic' | 'left' | 'glass-card';
}

interface SocialLinks {
  instagram?: string;
  twitter?: string;
  youtube?: string;
  facebook?: string;
  linkedin?: string;
  github?: string;
  website?: string;
}

// Generate dynamic SEO metadata
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const page = await prisma.landingPage.findUnique({
    where: { slug: params.slug },
  });

  if (!page || !page.published) {
    return {
      title: 'Page Not Found',
    };
  }

  const seo = (page.settings as any) || {};
  return {
    title: seo.seoTitle || page.title,
    description: seo.seoDescription || page.description || '',
    openGraph: {
      title: seo.seoTitle || page.title,
      description: seo.seoDescription || page.description || '',
      images: page.avatarUrl ? [{ url: page.avatarUrl }] : [],
    },
  };
}

export default async function PublicLandingPage({ 
  params,
  searchParams
}: { 
  params: { slug: string };
  searchParams?: { [key: string]: string | string[] | undefined };
}) {
  const page = await prisma.landingPage.findUnique({
    where: { slug: params.slug },
  });

  // Verify existence and publication status
  if (!page || !page.published) {
    return notFound();
  }

  const isPreview = searchParams?.preview === 'true';

  // Record a visit entry asynchronously if not in preview mode
  if (!isPreview) {
    try {
      await prisma.landingPageVisit.create({
        data: {
          landingPageId: page.id,
        },
      });
    } catch (err) {
      console.error('Error logging page visit:', err);
    }
  }

  const theme = page.theme as ThemeSettings;
  const links = (page.links as LinkNode[]) || [];
  const socials = (page.socials as SocialLinks) || {};

  // Theme variable map
  const getFontFamilyName = () => {
    switch (theme.fontFamily) {
      case 'Outfit': return outfit.style.fontFamily;
      case 'Playfair Display': return playfair.style.fontFamily;
      case 'Space Grotesk': return space.style.fontFamily;
      default: return inter.style.fontFamily;
    }
  };

  const getBackgroundStyle = () => {
    if (theme.backgroundType === 'image') {
      return `url(${theme.backgroundImageUrl || ''}) center center / cover no-repeat`;
    }
    if (theme.backgroundType === 'animated') {
      const from = theme.gradientFrom || '#6366F1';
      const to = theme.gradientTo || '#EC4899';
      return `linear-gradient(270deg, ${from}, ${to}, ${from})`;
    }
    if (theme.backgroundType === 'gradient') {
      const from = theme.gradientFrom || '#F3F4F6';
      const to = theme.gradientTo || '#E5E7EB';
      return `linear-gradient(135deg, ${from}, ${to})`;
    }
    return theme.backgroundColor || '#F3F4F6';
  };

  const getButtonStyle = () => {
    let radius = '12px';
    let border = 'none';
    let shadow = 'none';

    if (theme.buttonStyle === 'pill') {
      radius = '9999px';
    } else if (theme.buttonStyle === 'square') {
      radius = '0px';
    } else if (theme.buttonStyle === 'shadow') {
      radius = '12px';
      border = `2px solid ${theme.textColor || '#111827'}`;
      shadow = `4px 4px 0px 0px ${theme.textColor || '#111827'}`;
    }

    return {
      borderRadius: radius,
      backgroundColor: theme.buttonColor || '#1F2937',
      color: theme.buttonTextColor || '#FFFFFF',
      border,
      boxShadow: shadow,
    };
  };

  // SVGs for socials
  const renderSocialIcon = (platform: string) => {
    const fill = theme.textColor || '#111827';
    switch (platform) {
      case 'instagram':
        return (
          <svg style={{ width: '20px', height: '20px', fill }} viewBox="0 0 24 24">
            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.051.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
          </svg>
        );
      case 'twitter':
        return (
          <svg style={{ width: '20px', height: '20px', fill }} viewBox="0 0 24 24">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
          </svg>
        );
      case 'youtube':
        return (
          <svg style={{ width: '20px', height: '20px', fill }} viewBox="0 0 24 24">
            <path d="M23.498 6.163a3.003 3.003 0 00-2.11-2.11C19.518 3.545 12 3.545 12 3.545s-7.518 0-9.388.507a3.003 3.003 0 00-2.11 2.11C0 8.033 0 12 0 12s0 3.967.502 5.837a3.003 3.003 0 002.11 2.11C4.482 20.455 12 20.455 12 20.455s7.518 0 9.388-.507a3.003 3.003 0 002.11-2.11C24 15.967 24 12 24 12s0-3.967-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
          </svg>
        );
      case 'facebook':
        return (
          <svg style={{ width: '20px', height: '20px', fill }} viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
          </svg>
        );
      case 'linkedin':
        return (
          <svg style={{ width: '20px', height: '20px', fill }} viewBox="0 0 24 24">
            <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
          </svg>
        );
      case 'github':
        return (
          <svg style={{ width: '20px', height: '20px', fill }} viewBox="0 0 24 24">
            <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
          </svg>
        );
      case 'website':
        return (
          <svg style={{ width: '20px', height: '20px', fill }} viewBox="0 0 24 24">
            <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm-1.25 21.93c-3.83-.49-6.93-3.41-7.61-7.18h4.63c.4 3.44 1.77 6.42 2.98 7.18zm0-8.68H3.07c-.07-.41-.12-.83-.12-1.25s.05-.84.12-1.25h7.68v2.5zm0-4H3.07C3.76 5.48 6.86 2.56 10.69 2.07c-1.21.76-2.58 3.74-2.98 7.18zm1.25-7.18c1.3-.82 2.81-1.32 4.31-1.32v8.5h-4.31v-7.18zm0 8.68h4.31v2.5H12v-2.5zm0 8.5v-6h4.31v5.18c-1.5 0-3.01-.5-4.31-1.32zm5.56-1.32c1.21-.76 2.58-3.74 2.98-7.18h4.63c-.68 3.77-3.78 6.69-7.61 7.18zm0-8.68v-2.5h7.68c.07.41.12.83.12 1.25s-.05.84-.12 1.25h-7.68zm0-4V2.07c3.83.49 6.93 3.41 7.61 7.18h-4.63c-.4-3.44-1.77-6.42-2.98-7.18z"/>
          </svg>
        );
      default:
        return null;
    }
  };

  const activeLinks = links.filter(l => l.isVisible);
  const btnStyle = getButtonStyle();

  return (
    <div 
      className={`${inter.variable} ${outfit.variable} ${playfair.variable} ${space.variable} min-h-screen flex flex-col items-center justify-start py-12 px-6 relative overflow-x-hidden`}
      style={{
        background: getBackgroundStyle(),
        backgroundSize: theme.backgroundType === 'animated' ? '400% 400%' : undefined,
        animation: theme.backgroundType === 'animated' ? 'animatedGradient 15s ease infinite' : undefined,
        fontFamily: getFontFamilyName(),
        color: theme.textColor || '#111827',
      }}
    >
      {/* Standalone CSS for button hover & animations */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes animatedGradient {
          0% { background-position: 0% 50% }
          50% { background-position: 100% 50% }
          100% { background-position: 0% 50% }
        }
        @keyframes pulse-bounce {
          0%, 100% {
            transform: scale(1);
            filter: brightness(1);
          }
          50% {
            transform: scale(1.025);
            filter: brightness(1.08);
          }
        }
        .page-button-item {
          transition: transform 0.2s ease, box-shadow 0.2s ease, filter 0.2s ease;
          text-decoration: none;
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          box-sizing: border-box;
        }
        .page-button-item:hover {
          transform: translateY(-2px) scale(1.01);
          filter: brightness(1.05);
        }
        .page-button-item:active {
          transform: translateY(0) scale(1);
        }
        .page-button-highlighted {
          animation: pulse-bounce 2s infinite ease-in-out;
        }
        .social-link-item {
          transition: transform 0.2s ease, opacity 0.2s ease;
          opacity: 0.8;
        }
        .social-link-item:hover {
          transform: scale(1.15);
          opacity: 1;
        }
        .avatar-shadow {
          box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
        }
      `}} />

      {/* Main Container */}
      <div className="w-full max-w-[500px] flex flex-col items-center flex-1">
        {/* Profile Header */}
        {(theme.layout || 'classic') === 'glass-card' ? (
          <div 
            className="flex flex-col items-center text-center mt-6 mb-8 w-full p-6 rounded-3xl border backdrop-blur-md shadow-sm"
            style={{
              backgroundColor: theme.textColor === '#FFFFFF' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.03)',
              borderColor: theme.textColor === '#FFFFFF' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)',
            }}
          >
            <div className="relative w-24 h-24 rounded-full overflow-hidden bg-white/10 border border-black/5 flex items-center justify-center mb-4 avatar-shadow">
              {page.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={page.avatarUrl} alt="Profile Avatar" className="w-full h-full object-cover" />
              ) : (
                <svg style={{ width: '40px', height: '40px', fill: theme.textColor }} viewBox="0 0 24 24">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                </svg>
              )}
            </div>
            
            <h1 
              style={{ color: theme.textColor || '#111827' }} 
              className="font-bold text-2xl tracking-tight mb-2 px-4 leading-snug"
            >
              {page.title}
            </h1>

            {page.description && (
              <p 
                style={{ color: theme.textColor || '#111827', opacity: 0.85 }} 
                className="text-sm px-6 leading-relaxed font-medium"
              >
                {page.description}
              </p>
            )}
          </div>
        ) : (
          <div className={`flex flex-col mt-6 mb-8 w-full ${
            theme.layout === 'left' ? 'items-start text-left pl-4' : 'items-center text-center'
          }`}>
            <div className="relative w-24 h-24 rounded-full overflow-hidden bg-white/10 border border-black/5 flex items-center justify-center mb-4 avatar-shadow">
              {page.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={page.avatarUrl} alt="Profile Avatar" className="w-full h-full object-cover" />
              ) : (
                <svg style={{ width: '40px', height: '40px', fill: theme.textColor }} viewBox="0 0 24 24">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                </svg>
              )}
            </div>
            
            <h1 
              style={{ color: theme.textColor || '#111827' }} 
              className="font-bold text-2xl tracking-tight mb-2 leading-snug"
            >
              {page.title}
            </h1>

            {page.description && (
              <p 
                style={{ color: theme.textColor || '#111827', opacity: 0.85 }} 
                className="text-sm leading-relaxed font-medium"
              >
                {page.description}
              </p>
            )}
          </div>
        )}

        {/* Buttons List */}
        <div className="w-full flex-1 space-y-4 px-2 mb-12">
          {activeLinks.length === 0 ? (
            <div className="py-16 text-center text-sm font-medium opacity-50 border border-dashed rounded-2xl p-6" style={{ borderColor: theme.textColor }}>
              No links currently active.
            </div>
          ) : (
            activeLinks.map((link) => {
              const customBtnStyle = { ...btnStyle };
              if (theme.buttonStyle === 'shadow') {
                customBtnStyle.boxShadow = `4px 4px 0px 0px ${theme.textColor || '#111827'}`;
              }

              return (
                <a 
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`page-button-item py-4 px-6 font-bold text-sm shadow-xs flex items-center transition-all ${
                    theme.layout === 'left' ? 'justify-between' : 'justify-center'
                  } ${
                    link.isHighlighted ? 'page-button-highlighted' : ''
                  }`}
                  style={customBtnStyle}
                >
                  <div className={`flex items-center gap-3 truncate ${theme.layout === 'left' ? '' : 'mx-auto'}`}>
                    {link.icon && <span className="text-lg shrink-0">{link.icon}</span>}
                    <span className="truncate">{link.label}</span>
                  </div>
                  {theme.layout === 'left' && <span className="text-xs shrink-0 opacity-70">➔</span>}
                </a>
              );
            })
          )}
        </div>

        {/* Footer Socials */}
        <div className={`flex items-center gap-5 flex-wrap w-full border-t border-black/5 pt-8 mt-auto ${
          theme.layout === 'left' ? 'justify-start pl-4' : 'justify-center'
        }`}>
          {Object.keys(socials).filter(key => socials[key as keyof SocialLinks]).length > 0 ? (
            Object.keys(socials).map((platform) => {
              const url = socials[platform as keyof SocialLinks];
              if (!url) return null;
              return (
                <a 
                  key={platform} 
                  href={url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="social-link-item p-1 block"
                >
                  {renderSocialIcon(platform)}
                </a>
              );
            })
          ) : (
            <span style={{ opacity: 0.4 }} className="text-[10px] font-bold tracking-wider uppercase">
              ⚡ Build With Scheduler
            </span>
          )}
        </div>

        {/* Made with Scheduler Branding */}
        <div className="flex items-center justify-center mt-10 mb-2 w-full select-none">
          <a 
            href="/" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="flex items-center gap-1.5 py-1.5 px-3.5 rounded-full border backdrop-blur-xs text-xs font-bold tracking-tight transition-all hover:scale-102 shadow-xs no-underline hover:opacity-100"
            style={{
              backgroundColor: theme.textColor === '#FFFFFF' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.03)',
              borderColor: theme.textColor === '#FFFFFF' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)',
              color: theme.textColor || '#111827',
              opacity: 0.85
            }}
          >
            <span className="opacity-70 font-semibold">Made with</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/Logo.png" alt="Scheduler Logo" className="w-4 h-4 object-contain" />
            <span className="font-bold">Scheduler</span>
          </a>
        </div>
      </div>
    </div>
  );
}
