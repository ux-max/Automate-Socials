"use client";

export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from 'react';
import { 
  Typography, 
  Button, 
  Input, 
  Switch, 
  message, 
  Tabs, 
  Upload, 
  Spin, 
  Select, 
  Card,
  Popconfirm,
  Tag,
  Modal
} from 'antd';
import { 
  ArrowLeftOutlined, 
  SaveOutlined, 
  PlusOutlined, 
  DeleteOutlined, 
  ArrowUpOutlined, 
  ArrowDownOutlined, 
  GlobalOutlined, 
  UserOutlined, 
  UploadOutlined,
  EyeOutlined,
  ThunderboltOutlined,
  HeartOutlined,
  LoadingOutlined,
  EditOutlined
} from '@ant-design/icons';
import { createSupabaseBrowserClient } from '@/lib/supabase-client';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;
const { Option } = Select;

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

interface LandingPage {
  id: string;
  workspaceId: string;
  title: string;
  slug: string;
  description: string | null;
  avatarUrl: string | null;
  theme: any;
  links: any;
  socials: any;
  settings: any;
  published: boolean;
}

const FONTS = ['Inter', 'Outfit', 'Playfair Display', 'Space Grotesk'];
const BUTTON_STYLES = [
  { value: 'rounded', label: 'Rounded Corners' },
  { value: 'square', label: 'Sharp Square' },
  { value: 'pill', label: 'Capsule Pill' },
  { value: 'shadow', label: 'Shadow Offset' }
];

interface StyleTemplate {
  name: string;
  backgroundType: 'color' | 'gradient';
  backgroundColor: string;
  gradientFrom?: string;
  gradientTo?: string;
  textColor: string;
  buttonColor: string;
  buttonTextColor: string;
  buttonStyle: 'rounded' | 'square' | 'pill' | 'shadow';
  fontFamily: 'Inter' | 'Outfit' | 'Playfair Display' | 'Space Grotesk';
}

const TEMPLATES: StyleTemplate[] = [
  {
    name: 'Alexoo',
    backgroundType: 'gradient',
    backgroundColor: '#0F172A',
    gradientFrom: '#1E0B36',
    gradientTo: '#0B0414',
    textColor: '#FFFFFF',
    buttonColor: '#7C3AED',
    buttonTextColor: '#FFFFFF',
    buttonStyle: 'rounded',
    fontFamily: 'Outfit'
  },
  {
    name: 'Alba',
    backgroundType: 'color',
    backgroundColor: '#FBBF24',
    textColor: '#1E293B',
    buttonColor: '#DC2626',
    buttonTextColor: '#FFFFFF',
    buttonStyle: 'pill',
    fontFamily: 'Outfit'
  },
  {
    name: 'Novika',
    backgroundType: 'color',
    backgroundColor: '#000000',
    textColor: '#FFFFFF',
    buttonColor: '#E11D48',
    buttonTextColor: '#FFFFFF',
    buttonStyle: 'pill',
    fontFamily: 'Space Grotesk'
  },
  {
    name: 'Wang',
    backgroundType: 'color',
    backgroundColor: '#E0F2FE',
    textColor: '#1E3A8A',
    buttonColor: '#2563EB',
    buttonTextColor: '#FFFFFF',
    buttonStyle: 'pill',
    fontFamily: 'Playfair Display'
  },
  {
    name: 'Emmanuel',
    backgroundType: 'color',
    backgroundColor: '#F3F4F6',
    textColor: '#111827',
    buttonColor: '#000000',
    buttonTextColor: '#FFFFFF',
    buttonStyle: 'rounded',
    fontFamily: 'Inter'
  },
  {
    name: 'Mogli',
    backgroundType: 'color',
    backgroundColor: '#0A0A0A',
    textColor: '#FFFFFF',
    buttonColor: '#F43F5E',
    buttonTextColor: '#FFFFFF',
    buttonStyle: 'pill',
    fontFamily: 'Outfit'
  },
  {
    name: 'Start Page',
    backgroundType: 'color',
    backgroundColor: '#854D0E',
    textColor: '#FFFFFF',
    buttonColor: '#D97706',
    buttonTextColor: '#FFFFFF',
    buttonStyle: 'rounded',
    fontFamily: 'Outfit'
  },
  {
    name: 'Flowers Shop',
    backgroundType: 'color',
    backgroundColor: '#ECFDF5',
    textColor: '#065F46',
    buttonColor: '#047857',
    buttonTextColor: '#FFFFFF',
    buttonStyle: 'rounded',
    fontFamily: 'Playfair Display'
  },
  {
    name: 'Pizzaa',
    backgroundType: 'color',
    backgroundColor: '#FFF7ED',
    textColor: '#7C2D12',
    buttonColor: '#EA580C',
    buttonTextColor: '#FFFFFF',
    buttonStyle: 'pill',
    fontFamily: 'Space Grotesk'
  }
];

export default function PageBuilder() {
  const router = useRouter();
  const params = useParams();
  const supabase = createSupabaseBrowserClient();

  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Editor states mapped to LandingPage columns
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [published, setPublished] = useState(true);

  // Theme states
  const [theme, setTheme] = useState<ThemeSettings>({
    backgroundType: 'color',
    backgroundColor: '#F9FAFB',
    textColor: '#111827',
    buttonColor: '#1F2937',
    buttonTextColor: '#FFFFFF',
    buttonStyle: 'rounded',
    fontFamily: 'Inter',
    layout: 'classic'
  });

  // Custom links states
  const [links, setLinks] = useState<LinkNode[]>([]);
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [newLinkIcon, setNewLinkIcon] = useState('');
  const [newLinkHighlighted, setNewLinkHighlighted] = useState(false);

  // Social Links states
  const [socials, setSocials] = useState<SocialLinks>({});

  // SEO states
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');

  // AI Background states
  const [isAiBgModalOpen, setIsAiBgModalOpen] = useState(false);
  const [aiBgPrompt, setAiBgPrompt] = useState('');
  const [aiBgType, setAiBgType] = useState<'animated' | 'image'>('animated');
  const [generatingBg, setGeneratingBg] = useState(false);
  const [generatedBgPreview, setGeneratedBgPreview] = useState<{
    backgroundType: 'color' | 'gradient' | 'animated' | 'image';
    backgroundColor: string;
    gradientFrom?: string;
    gradientTo?: string;
    backgroundImageUrl?: string;
    textColor: string;
    buttonColor: string;
    buttonTextColor: string;
  } | null>(null);

  const handleGenerateBg = async () => {
    if (!aiBgPrompt.trim()) {
      message.warning('Please enter a description for the background style.');
      return;
    }
    setGeneratingBg(true);
    setGeneratedBgPreview(null);
    try {
      const res = await fetch('/api/ai/generate-background', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiBgPrompt, type: aiBgType })
      });
      if (res.ok) {
        const data = await res.json();
        setGeneratedBgPreview(data.palette);
        message.success('AI background palette generated!');
      } else {
        throw new Error('Background generation failed');
      }
    } catch (err) {
      console.error(err);
      message.error('Failed to generate background color palette');
    } finally {
      setGeneratingBg(false);
    }
  };

  const handleApplyBg = async () => {
    if (!generatedBgPreview || !workspaceId || !params.pageId) return;

    const newTheme: ThemeSettings = {
      ...theme,
      backgroundType: generatedBgPreview.backgroundType,
      backgroundColor: generatedBgPreview.backgroundColor,
      gradientFrom: generatedBgPreview.gradientFrom,
      gradientTo: generatedBgPreview.gradientTo,
      backgroundImageUrl: generatedBgPreview.backgroundImageUrl,
      textColor: generatedBgPreview.textColor,
      buttonColor: generatedBgPreview.buttonColor,
      buttonTextColor: generatedBgPreview.buttonTextColor
    };

    // Apply locally
    setTheme(newTheme);

    // Save directly to the backend to sync with live page
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/pages/${params.pageId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          slug: slug.toLowerCase().trim(),
          description,
          avatarUrl,
          theme: newTheme,
          links,
          socials,
          settings: {
            seoTitle: seoTitle || title,
            seoDescription: seoDescription || description
          },
          published
        }),
      });

      if (res.ok) {
        message.success('AI background applied and synced with live pages!');
        setIsAiBgModalOpen(false);
        setAiBgPrompt('');
        setGeneratedBgPreview(null);
      } else {
        throw new Error('Sync failed');
      }
    } catch (err) {
      console.error(err);
      message.error('Applied theme locally, but failed to sync to the server. Please click Save Changes.');
    }
  };

  // Mobile View vs Desk View preview
  const [previewTab, setPreviewTab] = useState<'editor' | 'preview'>('editor');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Load Data
  useEffect(() => {
    const loadPageData = async () => {
      try {
        const syncRes = await fetch('/api/user/sync', { method: 'POST' });
        if (!syncRes.ok) return;
        const syncData = await syncRes.json();
        const workspace = syncData.user?.workspaces?.[0];
        
        if (workspace && params.pageId) {
          setWorkspaceId(workspace.id);
          const pageRes = await fetch(`/api/workspaces/${workspace.id}/pages/${params.pageId}`);
          if (pageRes.ok) {
            const pageData = await pageRes.json();
            const page: LandingPage = pageData.landingPage;

            setTitle(page.title);
            setSlug(page.slug);
            setDescription(page.description || '');
            setAvatarUrl(page.avatarUrl || '');
            setPublished(page.published);
            setTheme(page.theme as ThemeSettings);
            setLinks((page.links as LinkNode[]) || []);
            setSocials((page.socials as SocialLinks) || {});
            
            const seo = page.settings || {};
            setSeoTitle(seo.seoTitle || page.title);
            setSeoDescription(seo.seoDescription || page.description || '');
          } else {
            message.error('Page not found');
            router.push('/pages');
          }
        }
      } catch (err) {
        console.error('Error fetching page details:', err);
        message.error('Failed to load page details');
      } finally {
        setLoading(false);
      }
    };

    loadPageData();
  }, [params.pageId]);

  // Upload Avatar
  const handleUploadAvatar = async (file: File) => {
    setUploadingAvatar(true);
    const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const path = `avatars/${Date.now()}_${cleanName}`;
    try {
      const { data, error } = await supabase.storage
        .from('post-media')
        .upload(path, file);

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('post-media')
        .getPublicUrl(path);

      setAvatarUrl(publicUrl);
      message.success('Avatar uploaded successfully!');
    } catch (err: any) {
      console.error('Avatar upload failed:', err);
      message.error(`Upload failed: ${err.message || err}`);
    } finally {
      setUploadingAvatar(false);
    }
    return false; // Prevent default upload
  };

  // Link Management Operations
  const handleAddLink = () => {
    if (!newLinkLabel.trim() || !newLinkUrl.trim()) {
      message.warning('Please enter both label and URL.');
      return;
    }
    let url = newLinkUrl.trim();
    if (!/^https?:\/\//i.test(url)) {
      url = 'https://' + url;
    }

    const newLink: LinkNode = {
      id: Date.now().toString(),
      label: newLinkLabel,
      url,
      icon: newLinkIcon || undefined,
      isHighlighted: newLinkHighlighted,
      isVisible: true
    };

    setLinks([...links, newLink]);
    resetLinkForm();
  };

  const handleEditLink = (link: LinkNode) => {
    setEditingLinkId(link.id);
    setNewLinkLabel(link.label);
    setNewLinkUrl(link.url);
    setNewLinkIcon(link.icon || '');
    setNewLinkHighlighted(link.isHighlighted);
  };

  const handleUpdateLink = () => {
    if (!newLinkLabel.trim() || !newLinkUrl.trim()) {
      message.warning('Please enter both label and URL.');
      return;
    }
    let url = newLinkUrl.trim();
    if (!/^https?:\/\//i.test(url)) {
      url = 'https://' + url;
    }

    setLinks(links.map(link => 
      link.id === editingLinkId 
        ? { ...link, label: newLinkLabel, url, icon: newLinkIcon || undefined, isHighlighted: newLinkHighlighted }
        : link
    ));
    resetLinkForm();
  };

  const handleDeleteLink = (id: string) => {
    setLinks(links.filter(l => l.id !== id));
    if (editingLinkId === id) {
      resetLinkForm();
    }
  };

  const handleMoveLink = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === links.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const newLinks = [...links];
    const temp = newLinks[index];
    newLinks[index] = newLinks[targetIndex];
    newLinks[targetIndex] = temp;
    setLinks(newLinks);
  };

  const handleToggleVisibility = (id: string) => {
    setLinks(links.map(link => 
      link.id === id ? { ...link, isVisible: !link.isVisible } : link
    ));
  };

  const resetLinkForm = () => {
    setEditingLinkId(null);
    setNewLinkLabel('');
    setNewLinkUrl('');
    setNewLinkIcon('');
    setNewLinkHighlighted(false);
  };

  // Submit Save
  const handleSave = async () => {
    if (!title.trim()) {
      message.warning('Please specify a title.');
      return;
    }
    if (!slug.trim()) {
      message.warning('Slug is required.');
      return;
    }
    if (!/^[a-z0-9-_]+$/.test(slug)) {
      message.warning('Slug can only contain lowercase letters, numbers, hyphens, and underscores.');
      return;
    }
    if (!workspaceId || !params.pageId) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/pages/${params.pageId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          slug: slug.toLowerCase().trim(),
          description,
          avatarUrl,
          theme,
          links,
          socials,
          settings: {
            seoTitle: seoTitle || title,
            seoDescription: seoDescription || description
          },
          published
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        if (errData.details?.slug) {
          throw new Error('Slug is already in use. Please select a unique slug.');
        }
        throw new Error(errData.error || 'Failed to save changes');
      }

      message.success('Landing page saved successfully!');
    } catch (err: any) {
      console.error('Save failed:', err);
      message.error(err.message || 'Failed to save landing page');
    } finally {
      setSaving(false);
    }
  };

  // Socials Change handler
  const handleSocialChange = (key: keyof SocialLinks, val: string) => {
    setSocials({ ...socials, [key]: val });
  };

  // Theme styling helpers for preview
  const getThemeBackgroundStyles = () => {
    if (theme.backgroundType === 'image') {
      return { background: `url(${theme.backgroundImageUrl || ''}) center center / cover no-repeat` };
    }
    if (theme.backgroundType === 'animated') {
      const from = theme.gradientFrom || '#6366F1';
      const to = theme.gradientTo || '#EC4899';
      return { 
        background: `linear-gradient(270deg, ${from}, ${to}, ${from})`,
        backgroundSize: '400% 400%',
        animation: 'animatedGradient 15s ease infinite'
      };
    }
    if (theme.backgroundType === 'gradient') {
      const from = theme.gradientFrom || '#F3F4F6';
      const to = theme.gradientTo || '#E5E7EB';
      return { background: `linear-gradient(135deg, ${from}, ${to})` };
    }
    return { backgroundColor: theme.backgroundColor || '#F3F4F6' };
  };

  const getButtonStyle = (isHighlighted: boolean) => {
    const style: React.CSSProperties = {
      backgroundColor: theme.buttonColor || '#1F2937',
      color: theme.buttonTextColor || '#FFFFFF',
      transition: 'all 0.2s ease',
    };

    if (theme.buttonStyle === 'pill') {
      style.borderRadius = '9999px';
    } else if (theme.buttonStyle === 'rounded') {
      style.borderRadius = '12px';
    } else if (theme.buttonStyle === 'square') {
      style.borderRadius = '0px';
    } else if (theme.buttonStyle === 'shadow') {
      style.borderRadius = '12px';
      style.boxShadow = `4px 4px 0px 0px ${theme.textColor || '#111827'}`;
      style.border = `2px solid ${theme.textColor || '#111827'}`;
    }

    return style;
  };

  const getFontFamilyName = () => {
    switch (theme.fontFamily) {
      case 'Outfit': return 'var(--font-outfit, sans-serif)';
      case 'Playfair Display': return 'var(--font-playfair, serif)';
      case 'Space Grotesk': return 'var(--font-space, monospace)';
      default: return 'var(--font-inter, sans-serif)';
    }
  };

  // Social Icon SVGs
  const renderSocialIcon = (platform: string) => {
    const fill = theme.textColor || '#111827';
    switch (platform) {
      case 'instagram':
        return (
          <svg className="w-5 h-5" fill={fill} viewBox="0 0 24 24">
            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.051.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
          </svg>
        );
      case 'twitter':
        return (
          <svg className="w-5 h-5" fill={fill} viewBox="0 0 24 24">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
          </svg>
        );
      case 'youtube':
        return (
          <svg className="w-5 h-5" fill={fill} viewBox="0 0 24 24">
            <path d="M23.498 6.163a3.003 3.003 0 00-2.11-2.11C19.518 3.545 12 3.545 12 3.545s-7.518 0-9.388.507a3.003 3.003 0 00-2.11 2.11C0 8.033 0 12 0 12s0 3.967.502 5.837a3.003 3.003 0 002.11 2.11C4.482 20.455 12 20.455 12 20.455s7.518 0 9.388-.507a3.003 3.003 0 002.11-2.11C24 15.967 24 12 24 12s0-3.967-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
          </svg>
        );
      case 'facebook':
        return (
          <svg className="w-5 h-5" fill={fill} viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
          </svg>
        );
      case 'linkedin':
        return (
          <svg className="w-5 h-5" fill={fill} viewBox="0 0 24 24">
            <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
          </svg>
        );
      case 'github':
        return (
          <svg className="w-5 h-5" fill={fill} viewBox="0 0 24 24">
            <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
          </svg>
        );
      case 'website':
        return <GlobalOutlined style={{ fontSize: 18, color: fill }} />;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-[#F9F9F9]">
        <Spin indicator={<LoadingOutlined style={{ fontSize: 36, color: '#4f46e5' }} spin />} />
      </div>
    );
  }

  const livePageUrl = `/p/${slug}`;

  return (
    <div className="h-screen flex flex-col bg-[#F9F9F9] overflow-hidden">
      {/* Top action bar */}
      <div className="h-16 border-b border-gray-200 bg-white flex items-center justify-between px-6 z-10 shrink-0">
        <div className="flex items-center gap-4">
          <Link href="/pages">
            <Button icon={<ArrowLeftOutlined />} type="text" className="hover:bg-gray-100 flex items-center justify-center rounded-md" />
          </Link>
          <div>
            <Title level={4} className="!mb-0 font-bold text-gray-900">{title || 'Untitled Landing Page'}</Title>
            <Text className="text-[11px] text-gray-400 font-medium">PAGE ID: {params.pageId}</Text>
          </div>
        </div>

        {/* View Toggle on Mobile */}
        <div className="md:hidden">
          <Tabs 
            activeKey={previewTab}
            onChange={(key: any) => setPreviewTab(key)}
            className="border-none m-0"
            tabBarStyle={{ marginBottom: 0 }}
            items={[
              { key: 'editor', label: 'Editor' },
              { key: 'preview', label: 'Live Preview' }
            ]}
          />
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 border-r border-gray-100 pr-3">
            <Text className="text-xs text-gray-500 font-semibold">Published</Text>
            <Switch checked={published} onChange={setPublished} className="bg-gray-200" />
          </div>
          <a href={livePageUrl} target="_blank" rel="noopener noreferrer">
            <Button icon={<EyeOutlined />} className="rounded-full px-4 h-9 font-semibold flex items-center gap-1">
              View Public
            </Button>
          </a>
          <Button 
            type="primary" 
            icon={<SaveOutlined />} 
            onClick={handleSave}
            loading={saving}
            className="h-9 px-5 bg-indigo-600 hover:bg-indigo-500 border-none font-bold rounded-full text-white shadow-sm flex items-center gap-1"
          >
            Save Changes
          </Button>
        </div>
      </div>

      {/* Editor Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Side: Inputs Pane */}
        <div className={`w-full md:w-[60%] lg:w-[55%] border-r border-gray-200 bg-[#FAF9F6] flex flex-col overflow-y-auto p-8 ${
          previewTab === 'preview' ? 'hidden md:flex' : 'flex'
        }`}>
          <Tabs 
            defaultActiveKey="header" 
            className="editor-tabs"
            tabBarStyle={{ marginBottom: 28 }}
            items={[
              {
                key: 'header',
                label: <span className="font-bold text-sm">Header Details</span>,
                children: (
                  <div className="space-y-6 pb-12 pt-2">
                    <Card
                      title={
                        <div>
                          <Text className="font-bold text-gray-900 block text-base">Branding & Logo</Text>
                          <Text className="text-gray-400 text-xs font-normal block mt-1">Upload a profile photo or brand logo for the landing page header.</Text>
                        </div>
                      }
                      className="border border-gray-100 rounded-2xl shadow-xs bg-white"
                      bodyStyle={{ padding: '24px' }}
                    >
                      {/* Avatar Upload */}
                      <div className="flex flex-col sm:flex-row items-center gap-6">
                        <div className="relative w-20 h-20 rounded-full border-2 border-dashed border-gray-200 overflow-hidden bg-gray-50 flex items-center justify-center shrink-0">
                          {avatarUrl ? (
                            <Image src={avatarUrl} alt="Avatar" fill className="object-cover" />
                          ) : (
                            <UserOutlined className="text-gray-300 text-3xl" />
                          )}
                        </div>
                        <div className="space-y-2 flex-1">
                          <Upload 
                            beforeUpload={handleUploadAvatar}
                            showUploadList={false}
                            accept="image/*"
                          >
                            <Button icon={<UploadOutlined />} loading={uploadingAvatar} className="rounded-xl font-bold border-gray-200 hover:border-gray-400 h-9">
                              Upload Avatar Image
                            </Button>
                          </Upload>
                          <Text type="secondary" className="text-xs block leading-relaxed">
                            Recommended: Square dimensions (e.g. 500x500px). Supports PNG, JPG under 5MB.
                          </Text>
                        </div>
                        {avatarUrl && (
                          <Button danger size="small" type="link" onClick={() => setAvatarUrl('')} className="font-bold">
                            Delete Profile Image
                          </Button>
                        )}
                      </div>
                    </Card>

                    <Card
                      title={
                        <div>
                          <Text className="font-bold text-gray-900 block text-base">Profile Info</Text>
                          <Text className="text-gray-400 text-xs font-normal block mt-1">Specify your name or brand title and a brief introduction statement.</Text>
                        </div>
                      }
                      className="border border-gray-100 rounded-2xl shadow-xs bg-white"
                      bodyStyle={{ padding: '24px' }}
                    >
                      <div className="space-y-5">
                        {/* Title */}
                        <div>
                          <label className="text-gray-800 font-bold text-xs uppercase tracking-wider block mb-1.5">Page Header Title</label>
                          <Input 
                            placeholder="e.g. Himanshu Pundir | SaaS Builder" 
                            value={title} 
                            onChange={e => setTitle(e.target.value)} 
                            className="rounded-xl h-11 border-gray-200 focus:border-indigo-500 font-semibold"
                            aria-label="Page Header Title"
                          />
                        </div>

                        {/* Subtitle/Bio */}
                        <div>
                          <label className="text-gray-800 font-bold text-xs uppercase tracking-wider block mb-1.5">Bio / Description Intro</label>
                          <TextArea 
                            placeholder="Introduce yourself or describe your business in 2-3 sentences." 
                            value={description} 
                            onChange={e => setDescription(e.target.value)} 
                            className="rounded-xl border-gray-200 focus:border-indigo-500 p-3 leading-relaxed text-sm"
                            rows={4}
                            maxLength={500}
                            aria-label="Bio / Description Intro"
                          />
                        </div>
                      </div>
                    </Card>
                  </div>
                )
              },
              {
                key: 'links',
                label: <span className="font-bold text-sm">Buttons & Links</span>,
                children: (
                  <div className="space-y-6 pb-12 pt-2">
                    {/* Add/Edit Link Section */}
                    <Card 
                      title={
                        <div>
                          <Text className="font-bold text-gray-900 block text-base">
                            {editingLinkId ? '📝 Edit Selected Button' : '⚡ Add Custom Button Link'}
                          </Text>
                          <Text className="text-gray-400 text-xs font-normal block mt-1">
                            {editingLinkId ? 'Update button label, URL link address, and visual highlight configs.' : 'Insert active action buttons, catalog links, or custom paths.'}
                          </Text>
                        </div>
                      }
                      className="border border-gray-100 rounded-2xl shadow-xs bg-white"
                      bodyStyle={{ padding: '24px' }}
                    >
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="text-xs text-gray-600 font-bold block mb-1.5">Button Text Label</label>
                            <Input 
                              placeholder="e.g. 🎯 Portfolio Projects" 
                              value={newLinkLabel} 
                              onChange={e => setNewLinkLabel(e.target.value)} 
                              className="rounded-xl h-10 border-gray-200 font-semibold"
                            />
                          </div>
                          <div>
                            <label className="text-xs text-gray-600 font-bold block mb-1.5">Target Action URL</label>
                            <Input 
                              placeholder="e.g. https://my-portfolio.com" 
                              value={newLinkUrl} 
                              onChange={e => setNewLinkUrl(e.target.value)} 
                              className="rounded-xl h-10 border-gray-200"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                          <div>
                            <label className="text-xs text-gray-600 font-bold block mb-1.5">Button Icon Emoji (Optional)</label>
                            <Input 
                              placeholder="e.g. 🚀, 📖, 🌐" 
                              value={newLinkIcon} 
                              onChange={e => setNewLinkIcon(e.target.value)} 
                              className="rounded-xl h-10 border-gray-200"
                              maxLength={5}
                            />
                          </div>
                          <div className="flex items-center gap-3 pt-4 sm:pt-0">
                            <Switch checked={newLinkHighlighted} onChange={setNewLinkHighlighted} className="bg-gray-200" />
                            <div>
                              <Text className="text-xs text-gray-800 font-bold block">Highlight Button</Text>
                              <Text className="text-[10px] text-gray-400 font-medium block">Pulsate the button dynamically to attract visitors.</Text>
                            </div>
                          </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                          {editingLinkId && (
                            <Button onClick={resetLinkForm} className="rounded-xl h-10 font-bold px-5">
                              Cancel
                            </Button>
                          )}
                          <Button 
                            type="primary" 
                            icon={<PlusOutlined />} 
                            onClick={editingLinkId ? handleUpdateLink : handleAddLink}
                            className="bg-indigo-600 hover:bg-indigo-500 border-none font-bold rounded-xl h-10 text-white shadow-xs flex items-center gap-1 px-5"
                          >
                            {editingLinkId ? 'Save Button Settings' : 'Add New Button'}
                          </Button>
                        </div>
                      </div>
                    </Card>

                    {/* Links list */}
                    <Card
                      title={
                        <div>
                          <Text className="font-bold text-gray-900 block text-base">Active Custom Buttons ({links.length})</Text>
                          <Text className="text-gray-400 text-xs font-normal block mt-1">Re-order buttons using arrows. Toggle visibility to temporarily hide buttons.</Text>
                        </div>
                      }
                      className="border border-gray-100 rounded-2xl shadow-xs bg-white"
                      bodyStyle={{ padding: '24px' }}
                    >
                      <div className="space-y-3.5">
                        {links.length === 0 ? (
                          <div className="py-12 text-center border border-dashed border-gray-150 rounded-xl bg-gray-50/50 text-gray-400 text-sm font-medium">
                            No links created yet. Complete the form above to add your first button link.
                          </div>
                        ) : (
                          links.map((link, index) => (
                            <div 
                              key={link.id}
                              className={`border border-gray-100 rounded-xl p-4 bg-white shadow-xs flex items-center justify-between gap-4 transition-all ${
                                !link.isVisible ? 'opacity-50 bg-gray-50/40' : ''
                              } ${editingLinkId === link.id ? 'ring-2 ring-indigo-500/20 border-indigo-500' : ''}`}
                            >
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  {link.icon && <span className="text-base">{link.icon}</span>}
                                  <Text className="font-bold text-gray-900 truncate text-sm">{link.label}</Text>
                                  {link.isHighlighted && (
                                    <Tag color="purple" className="m-0 text-[9px] font-bold py-0.5 px-2.5 rounded-full border-none">
                                      Pulsating
                                    </Tag>
                                  )}
                                </div>
                                <Text type="secondary" className="text-xs truncate block break-all font-medium">{link.url}</Text>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {/* Move Controls */}
                                <Button 
                                  size="small" 
                                  icon={<ArrowUpOutlined />} 
                                  disabled={index === 0}
                                  onClick={() => handleMoveLink(index, 'up')}
                                  className="flex items-center justify-center rounded-lg w-8 h-8 border-gray-200"
                                />
                                <Button 
                                  size="small" 
                                  icon={<ArrowDownOutlined />} 
                                  disabled={index === links.length - 1}
                                  onClick={() => handleMoveLink(index, 'down')}
                                  className="flex items-center justify-center rounded-lg w-8 h-8 border-gray-200"
                                />

                                {/* Toggle Visibility */}
                                <Button 
                                  size="small" 
                                  className={`font-bold text-xs px-3 rounded-lg h-8 border-none ${
                                    link.isVisible ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-400'
                                  }`}
                                  onClick={() => handleToggleVisibility(link.id)}
                                >
                                  {link.isVisible ? 'Visible' : 'Hidden'}
                                </Button>

                                {/* Edit / Delete */}
                                <Button 
                                  size="small" 
                                  icon={<EditOutlined className="text-gray-500" />}
                                  onClick={() => handleEditLink(link)}
                                  className="flex items-center justify-center rounded-lg w-8 h-8 border-gray-200"
                                />
                                <Popconfirm
                                  title="Remove link button?"
                                  onConfirm={() => handleDeleteLink(link.id)}
                                >
                                  <Button 
                                    size="small" 
                                    danger 
                                    icon={<DeleteOutlined />}
                                    className="flex items-center justify-center rounded-lg w-8 h-8 border-red-100"
                                  />
                                </Popconfirm>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </Card>
                  </div>
                )
              },
              {
                key: 'theme',
                label: <span className="font-bold text-sm">Theme Settings</span>,
                children: (
                  <div className="space-y-6 pb-12 pt-2">
                    <Card
                      title={
                        <div>
                          <Text className="font-bold text-gray-900 block text-base">Preset Style Templates</Text>
                          <Text className="text-gray-400 text-xs font-normal block mt-1">
                            Instantly apply pre-configured theme layouts. Applying a template only updates colors, fonts, and button styles—your content remains untouched.
                          </Text>
                        </div>
                      }
                      className="border border-gray-100 rounded-2xl shadow-xs bg-white"
                      bodyStyle={{ padding: '24px' }}
                    >
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {TEMPLATES.map(tpl => {
                          const bgStyle = tpl.backgroundType === 'gradient'
                            ? `linear-gradient(135deg, ${tpl.gradientFrom}, ${tpl.gradientTo})`
                            : tpl.backgroundColor;
                          
                          let btnRadius = '6px';
                          if (tpl.buttonStyle === 'pill') btnRadius = '9999px';
                          if (tpl.buttonStyle === 'square') btnRadius = '0px';
                          if (tpl.buttonStyle === 'shadow') btnRadius = '6px';

                          return (
                            <div 
                              key={tpl.name}
                              onClick={() => {
                                setTheme({
                                  backgroundType: tpl.backgroundType,
                                  backgroundColor: tpl.backgroundColor,
                                  gradientFrom: tpl.gradientFrom,
                                  gradientTo: tpl.gradientTo,
                                  textColor: tpl.textColor,
                                  buttonColor: tpl.buttonColor,
                                  buttonTextColor: tpl.buttonTextColor,
                                  buttonStyle: tpl.buttonStyle,
                                  fontFamily: tpl.fontFamily
                                });
                                message.success(`Applied "${tpl.name}" theme template!`);
                              }}
                              className="border border-gray-200 rounded-xl p-3 bg-white hover:bg-gray-50/50 hover:border-gray-400 cursor-pointer transition-all flex flex-col items-center text-center shadow-xs hover:shadow-sm group relative overflow-hidden"
                            >
                              <div 
                                className="w-full h-16 rounded-lg mb-2 flex flex-col items-center justify-center p-2 border border-black/5"
                                style={{ background: bgStyle }}
                              >
                                <span className="text-[11px] font-bold tracking-tight mb-1" style={{ color: tpl.textColor }}>
                                  Aa
                                </span>
                                <div 
                                  className="w-12 h-3.5 text-[6px] flex items-center justify-center font-bold"
                                  style={{ 
                                    backgroundColor: tpl.buttonColor, 
                                    color: tpl.buttonTextColor,
                                    borderRadius: btnRadius
                                  }}
                                >
                                  Button
                                </div>
                              </div>
                              <span className="text-xs font-bold text-gray-800 group-hover:text-indigo-600 transition-colors">
                                {tpl.name}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </Card>

                    <Card
                      title={
                        <div>
                          <Text className="font-bold text-gray-900 block text-base">Choose Page Layout Preset</Text>
                          <Text className="text-gray-400 text-xs font-normal block mt-1">
                            Select the layout alignment and design structure for your landing page header and buttons.
                          </Text>
                        </div>
                      }
                      className="border border-gray-100 rounded-2xl shadow-xs bg-white mb-6"
                      bodyStyle={{ padding: '24px' }}
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {[
                          {
                            value: 'classic',
                            label: 'Classic Center',
                            desc: 'Centered branding header with centered button lists.'
                          },
                          {
                            value: 'left',
                            label: 'Profile Left-Align',
                            desc: 'Left-aligned header profile text and left-aligned button items.'
                          },
                          {
                            value: 'glass-card',
                            label: 'Glass Header Card',
                            desc: 'Frosted glass container card enveloping your header profile.'
                          }
                        ].map(lay => {
                          const isActive = (theme.layout || 'classic') === lay.value;
                          return (
                            <div
                              key={lay.value}
                              onClick={() => setTheme({ ...theme, layout: lay.value as any })}
                              className={`border rounded-xl p-4 cursor-pointer transition-all flex flex-col justify-between h-28 ${
                                isActive 
                                  ? 'border-indigo-600 bg-indigo-50/10 ring-2 ring-indigo-500/20' 
                                  : 'border-gray-200 bg-white hover:border-gray-400 hover:bg-gray-50/50'
                              }`}
                            >
                              <div>
                                <span className={`text-xs font-bold block ${isActive ? 'text-indigo-600' : 'text-gray-800'}`}>
                                  {lay.label}
                                </span>
                                <span className="text-[10px] text-gray-400 font-medium block mt-1 leading-relaxed">
                                  {lay.desc}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 mt-2">
                                <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${isActive ? 'border-indigo-600' : 'border-gray-300'}`}>
                                  {isActive && <div className="w-1.5 h-1.5 rounded-full bg-indigo-600" />}
                                </div>
                                <span className={`text-[9px] font-bold uppercase tracking-wider ${isActive ? 'text-indigo-600' : 'text-gray-400'}`}>
                                  {isActive ? 'Active' : 'Select'}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </Card>

                    <Card
                      title={
                        <div>
                          <Text className="font-bold text-gray-900 block text-base">Layout & Font Type</Text>
                          <Text className="text-gray-400 text-xs font-normal block mt-1">Configure background types and font typography styles.</Text>
                        </div>
                      }
                      className="border border-gray-100 rounded-2xl shadow-xs bg-white"
                      bodyStyle={{ padding: '24px' }}
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="text-xs text-gray-600 font-bold block mb-1.5">Background Style Mode</label>
                          <Select 
                            value={theme.backgroundType} 
                            onChange={(val: any) => setTheme({ ...theme, backgroundType: val })}
                            className="w-full h-10 rounded-xl"
                          >
                            <Option value="color">Solid Flat Color</Option>
                            <Option value="gradient">Linear Gradient</Option>
                          </Select>
                        </div>
                        <div>
                          <label className="text-xs text-gray-600 font-bold block mb-1.5">Primary Typography Font</label>
                          <Select 
                            value={theme.fontFamily} 
                            onChange={(val: any) => setTheme({ ...theme, fontFamily: val })}
                            className="w-full h-10 rounded-xl"
                          >
                            {FONTS.map(f => <Option key={f} value={f}>{f}</Option>)}
                          </Select>
                        </div>
                      </div>
                    </Card>

                    <Card
                      title={
                        <div>
                          <Text className="font-bold text-gray-900 block text-base">Theme Color Palette</Text>
                          <Text className="text-gray-400 text-xs font-normal block mt-1">Pick highly readable color combinations for text, buttons, and background.</Text>
                        </div>
                      }
                      extra={
                        <Button 
                          type="primary" 
                          icon={<ThunderboltOutlined />}
                          onClick={() => setIsAiBgModalOpen(true)}
                          className="bg-indigo-600 hover:bg-indigo-700 border-none font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-sm text-xs h-9 text-white"
                        >
                          Generate with AI
                        </Button>
                      }
                      className="border border-gray-100 rounded-2xl shadow-xs bg-white"
                      bodyStyle={{ padding: '24px' }}
                    >
                      <div className="space-y-5">
                        {theme.backgroundType === 'color' ? (
                          <div>
                            <label className="text-xs text-gray-600 font-bold block mb-1.5">Solid Background Color</label>
                            <div className="flex gap-3">
                              <Input 
                                type="color" 
                                value={theme.backgroundColor} 
                                onChange={e => setTheme({ ...theme, backgroundColor: e.target.value })}
                                className="w-14 h-10 p-0.5 border-gray-200 cursor-pointer rounded-lg shrink-0"
                              />
                              <Input 
                                value={theme.backgroundColor} 
                                onChange={e => setTheme({ ...theme, backgroundColor: e.target.value })}
                                className="rounded-lg h-10 border-gray-200 font-semibold"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label className="text-xs text-gray-600 font-bold block mb-1.5">Gradient Start Color</label>
                              <div className="flex gap-2">
                                <Input 
                                  type="color" 
                                  value={theme.gradientFrom || '#0F172A'} 
                                  onChange={e => setTheme({ ...theme, gradientFrom: e.target.value })}
                                  className="w-14 h-10 p-0.5 border-gray-200 cursor-pointer rounded-lg shrink-0"
                                />
                                <Input 
                                  value={theme.gradientFrom || '#0F172A'} 
                                  onChange={e => setTheme({ ...theme, gradientFrom: e.target.value })}
                                  className="rounded-lg h-10 border-gray-200 font-semibold text-xs"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="text-xs text-gray-600 font-bold block mb-1.5">Gradient End Color</label>
                              <div className="flex gap-2">
                                <Input 
                                  type="color" 
                                  value={theme.gradientTo || '#1E293B'} 
                                  onChange={e => setTheme({ ...theme, gradientTo: e.target.value })}
                                  className="w-14 h-10 p-0.5 border-gray-200 cursor-pointer rounded-lg shrink-0"
                                />
                                <Input 
                                  value={theme.gradientTo || '#1E293B'} 
                                  onChange={e => setTheme({ ...theme, gradientTo: e.target.value })}
                                  className="rounded-lg h-10 border-gray-200 font-semibold text-xs"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="text-xs text-gray-600 font-bold block mb-1.5">Header & Body Text Color</label>
                            <div className="flex gap-2">
                              <Input 
                                type="color" 
                                value={theme.textColor} 
                                onChange={e => setTheme({ ...theme, textColor: e.target.value })}
                                className="w-14 h-10 p-0.5 border-gray-200 cursor-pointer rounded-lg shrink-0"
                              />
                              <Input 
                                value={theme.textColor} 
                                onChange={e => setTheme({ ...theme, textColor: e.target.value })}
                                className="rounded-lg h-10 border-gray-200 font-semibold"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-xs text-gray-600 font-bold block mb-1.5">Button Corner Shape Style</label>
                            <Select 
                              value={theme.buttonStyle} 
                              onChange={(val: any) => setTheme({ ...theme, buttonStyle: val })}
                              className="w-full h-10 rounded-xl"
                            >
                              {BUTTON_STYLES.map(s => <Option key={s.value} value={s.value}>{s.label}</Option>)}
                            </Select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="text-xs text-gray-600 font-bold block mb-1.5">Button Background Color</label>
                            <div className="flex gap-2">
                              <Input 
                                type="color" 
                                value={theme.buttonColor} 
                                onChange={e => setTheme({ ...theme, buttonColor: e.target.value })}
                                className="w-14 h-10 p-0.5 border-gray-200 cursor-pointer rounded-lg shrink-0"
                              />
                              <Input 
                                value={theme.buttonColor} 
                                onChange={e => setTheme({ ...theme, buttonColor: e.target.value })}
                                className="rounded-lg h-10 border-gray-200 font-semibold"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-xs text-gray-600 font-bold block mb-1.5">Button Text Color</label>
                            <div className="flex gap-2">
                              <Input 
                                type="color" 
                                value={theme.buttonTextColor} 
                                onChange={e => setTheme({ ...theme, buttonTextColor: e.target.value })}
                                className="w-14 h-10 p-0.5 border-gray-200 cursor-pointer rounded-lg shrink-0"
                              />
                              <Input 
                                value={theme.buttonTextColor} 
                                onChange={e => setTheme({ ...theme, buttonTextColor: e.target.value })}
                                className="rounded-lg h-10 border-gray-200 font-semibold"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </div>
                )
              },
              {
                key: 'socials',
                label: <span className="font-bold text-sm">Socials</span>,
                children: (
                  <div className="space-y-6 pb-12 pt-2">
                    <Card
                      title={
                        <div>
                          <Text className="font-bold text-gray-900 block text-base">Social Profile Links</Text>
                          <Text className="text-gray-400 text-xs font-normal block mt-1">Connect links that will show as responsive SVG footer icons on your public page.</Text>
                        </div>
                      }
                      className="border border-gray-100 rounded-2xl shadow-xs bg-white"
                      bodyStyle={{ padding: '24px' }}
                    >
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="text-xs text-gray-600 font-bold block mb-1">Instagram URL</label>
                            <Input 
                              placeholder="https://instagram.com/username" 
                              value={socials.instagram || ''} 
                              onChange={e => handleSocialChange('instagram', e.target.value)} 
                              className="rounded-lg h-9 border-gray-200"
                            />
                          </div>
                          <div>
                            <label className="text-xs text-gray-600 font-bold block mb-1">Twitter (X) URL</label>
                            <Input 
                              placeholder="https://twitter.com/username" 
                              value={socials.twitter || ''} 
                              onChange={e => handleSocialChange('twitter', e.target.value)} 
                              className="rounded-lg h-9 border-gray-200"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="text-xs text-gray-600 font-bold block mb-1">YouTube Channel URL</label>
                            <Input 
                              placeholder="https://youtube.com/c/channel" 
                              value={socials.youtube || ''} 
                              onChange={e => handleSocialChange('youtube', e.target.value)} 
                              className="rounded-lg h-9 border-gray-200"
                            />
                          </div>
                          <div>
                            <label className="text-xs text-gray-600 font-bold block mb-1">Facebook Page URL</label>
                            <Input 
                              placeholder="https://facebook.com/page" 
                              value={socials.facebook || ''} 
                              onChange={e => handleSocialChange('facebook', e.target.value)} 
                              className="rounded-lg h-9 border-gray-200"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="text-xs text-gray-600 font-bold block mb-1">LinkedIn Profile URL</label>
                            <Input 
                              placeholder="https://linkedin.com/in/profile" 
                              value={socials.linkedin || ''} 
                              onChange={e => handleSocialChange('linkedin', e.target.value)} 
                              className="rounded-lg h-9 border-gray-200"
                            />
                          </div>
                          <div>
                            <label className="text-xs text-gray-600 font-bold block mb-1">GitHub Account URL</label>
                            <Input 
                              placeholder="https://github.com/username" 
                              value={socials.github || ''} 
                              onChange={e => handleSocialChange('github', e.target.value)} 
                              className="rounded-lg h-9 border-gray-200"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-xs text-gray-600 font-bold block mb-1">Main Website URL</label>
                          <Input 
                            placeholder="https://yourwebsite.com" 
                            value={socials.website || ''} 
                            onChange={e => handleSocialChange('website', e.target.value)} 
                            className="rounded-lg h-9 border-gray-200"
                          />
                        </div>
                      </div>
                    </Card>
                  </div>
                )
              },
              {
                key: 'settings',
                label: <span className="font-bold text-sm">Settings</span>,
                children: (
                  <div className="space-y-6 pb-12 pt-2">
                    <Card
                      title={
                        <div>
                          <Text className="font-bold text-gray-900 block text-base">URL Slug Path</Text>
                          <Text className="text-gray-400 text-xs font-normal block mt-1">Define the custom path extensions for your public page URL.</Text>
                        </div>
                      }
                      className="border border-gray-100 rounded-2xl shadow-xs bg-white"
                      bodyStyle={{ padding: '24px' }}
                    >
                      <div>
                        <Input 
                          placeholder="e.g. main-linktree" 
                          value={slug} 
                          onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ''))} 
                          className="rounded-xl h-11 border-gray-200 font-bold text-gray-900"
                          addonBefore="/p/"
                        />
                        <Text type="secondary" className="text-xs block mt-2.5 leading-normal">
                          Public Link Address: <a href={livePageUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-600 font-bold hover:underline">{`${window.location.protocol}//${window.location.host}/p/${slug || '<slug>'}`}</a>
                        </Text>
                      </div>
                    </Card>
                  </div>
                )
              }
            ].map(tab => ({
              ...tab,
              children: <div className="mt-4">{tab.children}</div>
            }))}
          />
        </div>

        {/* Right Side: Interactive Mobile Preview Frame */}
        <div className={`flex-1 bg-gray-100 md:flex flex-col items-center justify-center p-6 relative overflow-y-auto ${
          previewTab === 'editor' ? 'hidden md:flex' : 'flex'
        }`}>
          <style dangerouslySetInnerHTML={{__html: `
            @keyframes animatedGradient {
              0% { background-position: 0% 50% }
              50% { background-position: 100% 50% }
              100% { background-position: 0% 50% }
            }
            .hide-scrollbar::-webkit-scrollbar {
              display: none;
            }
            .hide-scrollbar {
              -ms-overflow-style: none;
              scrollbar-width: none;
            }
          `}} />
          {/* Background overlay info */}
          <div className="absolute top-4 left-6 pointer-events-none hidden lg:block">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
              <ThunderboltOutlined /> LIVE MOBILE PREVIEW (REAL-TIME RENDERING)
            </span>
          </div>

          {/* iPhone Frame Casing Container */}
          <div 
            className="w-[320px] h-[640px] rounded-[48px] bg-[#0E0E0F] border-[12px] border-[#222224] shadow-2xl relative flex flex-col overflow-hidden shrink-0"
            style={{ 
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.4), inset 0 0 0 2px rgba(255, 255, 255, 0.1)',
            }}
          >
            {/* Notch Speaker */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-[#222224] rounded-b-2xl z-20 flex items-center justify-center">
              <div className="w-10 h-1 bg-[#151516] rounded-full mb-1" />
            </div>

            {/* Simulated Live Render Content Screen */}
            <div 
              className="flex-1 flex flex-col p-6 pt-10 pb-8 relative overflow-y-auto overflow-x-hidden hide-scrollbar"
              style={{
                ...getThemeBackgroundStyles(),
                fontFamily: getFontFamilyName(),
                color: theme.textColor || '#111827',
              }}
            >
              {/* Header inside phone */}
              {(theme.layout || 'classic') === 'glass-card' ? (
                <div 
                  className="flex flex-col items-center text-center mt-4 mb-6 p-5 rounded-3xl border backdrop-blur-sm transition-all"
                  style={{
                    backgroundColor: theme.textColor === '#FFFFFF' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)',
                    borderColor: theme.textColor === '#FFFFFF' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.06)',
                  }}
                >
                  <div className="relative w-14 h-14 rounded-full overflow-hidden bg-white/10 border border-black/10 flex items-center justify-center mb-3">
                    {avatarUrl ? (
                      <Image src={avatarUrl} alt="Avatar Preview" fill className="object-cover" />
                    ) : (
                      <UserOutlined style={{ fontSize: 20, color: theme.textColor }} />
                    )}
                  </div>
                  <Text 
                    style={{ color: theme.textColor || '#111827' }} 
                    className="font-bold text-sm line-clamp-1 block px-2 leading-tight"
                  >
                    {title || 'My Page Name'}
                  </Text>
                  {description && (
                    <Text 
                      style={{ color: theme.textColor || '#111827', opacity: 0.8 }} 
                      className="text-[10px] block mt-1 px-2 leading-normal line-clamp-3 font-medium"
                    >
                      {description}
                    </Text>
                  )}
                </div>
              ) : (
                <div className={`flex flex-col mt-4 mb-6 w-full ${
                  theme.layout === 'left' ? 'items-start text-left px-2' : 'items-center text-center'
                }`}>
                  <div className="relative w-16 h-16 rounded-full overflow-hidden bg-white/10 border border-black/10 flex items-center justify-center mb-3">
                    {avatarUrl ? (
                      <Image src={avatarUrl} alt="Avatar Preview" fill className="object-cover" />
                    ) : (
                      <UserOutlined style={{ fontSize: 24, color: theme.textColor }} />
                    )}
                  </div>
                  <Text 
                    style={{ color: theme.textColor || '#111827' }} 
                    className="font-bold text-base line-clamp-1 block leading-tight px-1"
                  >
                    {title || 'My Page Name'}
                  </Text>
                  {description && (
                    <Text 
                      style={{ color: theme.textColor || '#111827', opacity: 0.8 }} 
                      className="text-[11px] block mt-1 leading-normal line-clamp-3 font-medium px-1"
                    >
                      {description}
                    </Text>
                  )}
                </div>
              )}

              {/* Links Render */}
              <div className="flex-1 space-y-3.5 my-2">
                {links.filter(l => l.isVisible).length === 0 ? (
                  <div 
                    className="py-12 text-center rounded-xl text-[11px] border border-dashed flex flex-col items-center justify-center p-4"
                    style={{ 
                      color: theme.textColor, 
                      borderColor: theme.textColor,
                      opacity: 0.4
                    }}
                  >
                    <PlusOutlined className="text-lg mb-1" />
                    No active links. Create links in the editor panel to display.
                  </div>
                ) : (
                  links.filter(l => l.isVisible).map((link) => {
                    const btnStyle = getButtonStyle(link.isHighlighted);
                    
                    return (
                      <a 
                        key={link.id}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`w-full py-3 px-4 font-bold text-xs flex items-center transition-all select-none no-underline ${
                          theme.layout === 'left' ? 'justify-between' : 'justify-center'
                        } ${
                          link.isHighlighted ? 'animate-[pulse_2s_infinite]' : ''
                        }`}
                        style={btnStyle}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateY(-1px) scale(1.02)';
                          if (theme.buttonStyle === 'shadow') {
                            e.currentTarget.style.boxShadow = `2px 2px 0px 0px ${theme.textColor}`;
                          }
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = '';
                          if (theme.buttonStyle === 'shadow') {
                            e.currentTarget.style.boxShadow = `4px 4px 0px 0px ${theme.textColor}`;
                          }
                        }}
                      >
                        <div className={`flex items-center gap-2 truncate ${theme.layout === 'left' ? '' : 'mx-auto'}`}>
                          {link.icon && <span className="text-sm shrink-0">{link.icon}</span>}
                          <span className="truncate">{link.label}</span>
                        </div>
                        {theme.layout === 'left' && <span className="text-[10px] shrink-0 opacity-70">➔</span>}
                      </a>
                    );
                  })
                )}
              </div>

              {/* Social icons bottom */}
              <div className={`flex items-center gap-4 flex-wrap mt-auto pt-6 border-t border-black/5 ${
                theme.layout === 'left' ? 'justify-start px-2' : 'justify-center'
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
                        className="hover:scale-110 transition-transform p-1 block"
                        style={{ color: theme.textColor }}
                      >
                        {renderSocialIcon(platform)}
                      </a>
                    );
                  })
                ) : (
                  <Text style={{ color: theme.textColor, opacity: 0.3 }} className="text-[9px] font-semibold flex items-center gap-1">
                    <HeartOutlined /> BUILD WITH SCHEDULER
                  </Text>
                )}
              </div>

              {/* Made with Scheduler Branding */}
              <div className="flex items-center justify-center mt-6 mb-2 w-full select-none">
                <div 
                  className="flex items-center gap-1.5 py-1 px-2.5 rounded-full border backdrop-blur-xs text-[9px] font-bold tracking-tight shadow-3xs"
                  style={{
                    backgroundColor: theme.textColor === '#FFFFFF' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.03)',
                    borderColor: theme.textColor === '#FFFFFF' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)',
                    color: theme.textColor || '#111827',
                    opacity: 0.85
                  }}
                >
                  <span className="opacity-70 font-medium">Made with</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/Logo.png" alt="Scheduler Logo" className="w-3.5 h-3.5 object-contain" />
                  <span>Scheduler</span>
                </div>
              </div>
            </div>

            {/* Bottom Home Indicator Bar */}
            <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-28 h-1 bg-[#222224] rounded-full z-20" />
          </div>
        </div>
      </div>

      {/* AI BACKGROUND MODAL */}
      <Modal
        title={
          <div className="flex items-center gap-2 text-gray-900 font-bold text-lg border-b border-gray-100 pb-3">
            <ThunderboltOutlined className="text-indigo-600" />
            <span>Generate Background with AI</span>
          </div>
        }
        open={isAiBgModalOpen}
        onCancel={() => { if (!generatingBg) setIsAiBgModalOpen(false); }}
        footer={null}
        width={500}
        destroyOnClose
      >
        <div className="py-4 space-y-5">
          {!generatingBg ? (
            <div className="space-y-4">
              <div>
                <Text className="text-gray-700 font-semibold block mb-2 text-xs">
                  Choose AI Generation Style
                </Text>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div
                    onClick={() => {
                      setAiBgType('animated');
                      setGeneratedBgPreview(null);
                    }}
                    className={`border rounded-xl p-3 text-center cursor-pointer transition-all ${
                      aiBgType === 'animated'
                        ? 'border-indigo-600 bg-indigo-50/10 font-bold text-indigo-600'
                        : 'border-gray-200 bg-white hover:border-gray-300 text-gray-500 font-medium'
                    }`}
                  >
                    <span className="text-xs block">🌊 Animated Gradient</span>
                  </div>
                  <div
                    onClick={() => {
                      setAiBgType('image');
                      setGeneratedBgPreview(null);
                    }}
                    className={`border rounded-xl p-3 text-center cursor-pointer transition-all ${
                      aiBgType === 'image'
                        ? 'border-indigo-600 bg-indigo-50/10 font-bold text-indigo-600'
                        : 'border-gray-200 bg-white hover:border-gray-300 text-gray-500 font-medium'
                    }`}
                  >
                    <span className="text-xs block">🖼️ AI Generated Image</span>
                  </div>
                </div>

                <Text className="text-gray-700 font-semibold block mb-2 text-xs">
                  Describe the theme or vibe you want
                </Text>
                <Input 
                  placeholder={
                    aiBgType === 'image'
                      ? "e.g. futuristic neon coding desk, dark starry sky, clean abstract geometric shapes"
                      : "e.g. cozy warm coffee shop, retro purple synthwave, clean minimal white"
                  }
                  value={aiBgPrompt}
                  onChange={e => setAiBgPrompt(e.target.value)}
                  className="rounded-xl h-11 border-gray-200"
                />
              </div>

              {generatedBgPreview && (
                <div className="space-y-2 border border-gray-100 rounded-2xl p-4 bg-gray-50/50">
                  <Text className="text-gray-700 font-bold text-[10px] uppercase tracking-wider block">Generated Theme Preview</Text>
                  
                  {/* Colored Box */}
                  <div 
                    className="w-full h-24 rounded-xl flex items-center justify-center border border-black/5 shadow-3xs"
                    style={{
                      background: generatedBgPreview.backgroundType === 'image'
                        ? `url(${generatedBgPreview.backgroundImageUrl}) center center / cover no-repeat`
                        : generatedBgPreview.backgroundType === 'animated'
                        ? `linear-gradient(270deg, ${generatedBgPreview.gradientFrom}, ${generatedBgPreview.gradientTo}, ${generatedBgPreview.gradientFrom})`
                        : generatedBgPreview.backgroundType === 'gradient'
                        ? `linear-gradient(135deg, ${generatedBgPreview.gradientFrom}, ${generatedBgPreview.gradientTo})`
                        : generatedBgPreview.backgroundColor,
                      backgroundSize: generatedBgPreview.backgroundType === 'animated' ? '400% 400%' : undefined,
                      animation: generatedBgPreview.backgroundType === 'animated' ? 'animatedGradient 15s ease infinite' : undefined
                    }}
                  >
                    <span 
                      style={{ 
                        color: generatedBgPreview.textColor,
                        textShadow: generatedBgPreview.backgroundType === 'image' ? '1px 1px 3px rgba(0,0,0,0.6)' : undefined 
                      }} 
                      className="text-xs font-bold"
                    >
                      Theme Preview Text
                    </span>
                  </div>

                  {/* Buttons Preview Row */}
                  <div className="flex gap-2 justify-center pt-2">
                    <div 
                      className="py-2 px-6 text-xs font-bold shadow-3xs flex items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: generatedBgPreview.buttonColor,
                        color: generatedBgPreview.buttonTextColor
                      }}
                    >
                      Sample Button
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-2 flex justify-end gap-3 border-t border-gray-50 pt-4">
                <Button 
                  onClick={() => setIsAiBgModalOpen(false)}
                  className="rounded-xl px-5 h-10 font-semibold"
                >
                  Cancel
                </Button>
                {generatedBgPreview ? (
                  <Button
                    type="primary"
                    onClick={handleApplyBg}
                    className="h-10 px-6 bg-indigo-600 hover:bg-indigo-700 border-none font-bold rounded-xl shadow-sm text-white"
                  >
                    Apply Background
                  </Button>
                ) : (
                  <Button
                    type="primary"
                    icon={<ThunderboltOutlined />}
                    onClick={handleGenerateBg}
                    className="h-10 px-6 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 border-none font-bold rounded-xl shadow-sm text-white flex items-center gap-1"
                  >
                    Generate Style
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-10 space-y-4">
              <Spin indicator={<LoadingOutlined style={{ fontSize: 36, color: '#4f46e5' }} spin />} />
              <div className="text-center space-y-1">
                <Text className="text-gray-900 font-bold text-sm block">Analyzing Theme Request</Text>
                <Text className="text-gray-400 text-xs block">AI is designing color codes, calculating typography contrast ratios...</Text>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
