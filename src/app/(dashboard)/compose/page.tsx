"use client";

export const dynamic = 'force-dynamic';

import { useState, useRef, useEffect, Suspense } from 'react';
import nextDynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { usePostStore, Post } from '@/store/postStore';
import { Typography, Button, Input, Checkbox, Avatar, Dropdown, DatePicker, TimePicker, Popover, Tooltip, message, Modal, Tag, Select } from 'antd';
import type { MenuProps } from 'antd';
import { 
  TagOutlined, 
  FileTextOutlined, 
  FormatPainterOutlined, 
  EyeOutlined, 
  ExpandAltOutlined, 
  CloseOutlined,
  PictureOutlined,
  SmileOutlined,
  PlusOutlined,
  DownOutlined,
  PushpinOutlined,
  ArrowRightOutlined,
  InfoCircleOutlined,
  UserOutlined,
  SendOutlined,
  GlobalOutlined,
  EllipsisOutlined,
  LikeOutlined,
  MessageOutlined,
  RetweetOutlined,
  HeartOutlined,
  CameraOutlined,
  SearchOutlined,
  DislikeOutlined,
  ShareAltOutlined,
  FilePdfOutlined,
  EnvironmentOutlined,
  PlaySquareOutlined,
  FontSizeOutlined,
  LinkOutlined,
  VideoCameraOutlined,
  PlayCircleFilled,
  EditOutlined,
  CalendarOutlined
} from '@ant-design/icons';
import Link from 'next/link';
import { LinkedinIcon, InstagramIcon, YoutubeIcon, GoogleIcon } from '@/components/SocialIcons';
import { createSupabaseBrowserClient } from '@/lib/supabase-client';
import MediaPickerModal from '@/components/MediaPickerModal';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(customParseFormat);

const { Text, Title } = Typography;
const { TextArea } = Input;

const EmojiPicker = nextDynamic(() => import('emoji-picker-react'), { ssr: false });

const MOCK_CHANNELS = [
  { id: '1', name: 'alex_creative', platform: 'instagram', icon: <InstagramIcon className="w-[1em] h-[1em]" />, color: '#E1306C', avatarBorder: '#E1306C' },
  { id: '2', name: 'Alex Rivera (YouTube)', platform: 'youtube', icon: <YoutubeIcon className="w-[1em] h-[1em]" />, color: '#FF0000', avatarBorder: '#FF0000' },
  { id: '3', name: 'Alex Rivera (LinkedIn)', platform: 'linkedin', icon: <LinkedinIcon className="w-[1em] h-[1em]" />, color: '#0A66C2', avatarBorder: '#0A66C2' },
];

const MOCK_TEMPLATES = [
  { id: 't1', title: 'Product Launch', tags: ['#Promotion', '#Announcement'], type: 'Text', text: 'Exciting news! 🚀 We are finally launching [Product Name]. It is designed to help you [Benefit 1] and [Benefit 2]. Check it out at the link in bio!' },
  { id: 't2', title: 'Quick Tip', tags: ['#Educational', '#Tips'], type: 'Text', text: 'Did you know? [Fact]. This simple trick can save you [Time/Money] every single week. Try it out today!' },
  { id: 't3', title: 'Hiring Post', tags: ['#Hiring', '#Team'], type: 'Text', text: 'We are growing! 📈 We are looking for a [Job Title] to join our remote team. If you are passionate about [Topic], we want to hear from you.' },
  { id: 't4', title: 'Customer Love', tags: ['#Testimonial', '#Success'], type: 'Text', text: '“ [Quote from Customer] ” - We love seeing our users win! Thank you [Customer Name] for the kind words. ❤️' },
  { id: 't5', title: 'Behind the Scenes', tags: ['#Culture', '#Story'], type: 'Text', text: 'Ever wondered how we [Process]? Here is a sneak peek into our daily workflow at [Company Name]. It is not always perfect, but we love what we do!' },
  { id: 't6', title: 'Monday Motivation', tags: ['#Motivation', '#Culture'], type: 'Text', text: 'Start your week with this: [Quote]. Remember that [Advice]. Let’s make this week count! ✨' },
  { id: 't7', title: 'Feature Spotlight', tags: ['#Product', '#Promotion'], type: 'Text', text: 'Meet our new [Feature Name]! 🌟 Now you can [Task] faster than ever before. Available for all users starting today.' },
  { id: 't8', title: 'Workshop Invite', tags: ['#Event', '#Educational'], type: 'Text', text: 'Join our free workshop on [Date] at [Time]! We will be covering everything about [Topic]. Register now: [Link]' },
  { id: 't9', title: 'Poll: Tools', tags: ['#Engagement', '#Question'], type: 'Text', text: 'Which tool do you use for [Task]? 🤔\nA) [Tool 1]\nB) [Tool 2]\nC) [Tool 3]\nLet us know in the comments!' },
  { id: 't10', title: 'Discount/Sale', tags: ['#Promo', '#Sale'], type: 'Text', text: 'Flash Sale! 🎉 For the next [Duration], get [Discount]% off on [Product/Service]. Use code [Code] at checkout. Shop now: [Link]' },
  { id: 't11', title: 'Employee Spotlight', tags: ['#Team', '#Culture'], type: 'Carousel', text: 'Meet [Employee Name], our amazing [Job Title]! They have been with us for [Time] and love [Hobby/Fun Fact]. Say hi to [Name] in the comments!' },
  { id: 't12', title: 'Company Milestone', tags: ['#Milestone', '#Celebration'], type: 'Video', text: 'We just hit [Milestone/Metric]! Thank you to all our amazing customers and team members for making this possible. Here is to the next big goal! 🥂' },
];

const TEMPLATE_CATEGORIES = ['All', 'Promotion', 'Hiring', 'Educational', 'Culture', 'Engagement'];

function ComposeContent() {
  const searchParams = useSearchParams();
  const channelIdParam = searchParams.get('channelId');
  const scheduledAtParam = searchParams.get('scheduledAt');
  const postId = searchParams.get('postId');
  const isSingleChannelMode = !!channelIdParam;

  const supabase = createSupabaseBrowserClient();

  const [unifiedText, setUnifiedText] = useState('');
  const [channelTexts, setChannelTexts] = useState<Record<string, string>>({});
  const [selectedChannels, setSelectedChannels] = useState<string[]>([]);
  const [activePreview, setActivePreview] = useState('');
  const [channels, setChannels] = useState<any[]>([]);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [channelsLoading, setChannelsLoading] = useState(true);

  const [isMediaPickerOpen, setIsMediaPickerOpen] = useState(false);
  const [mediaPickerTab, setMediaPickerTab] = useState('1');

  const handleMediaSelected = (url: string) => {
    if (isCustomizing && activePreview) {
      const currentUrls = mediaUrls[activePreview] || [];
      setMediaUrls({ ...mediaUrls, [activePreview]: [...currentUrls, url] });
    } else {
      setUnifiedMediaUrls([...unifiedMediaUrls, url]);
    }
  };

  // Handle popup window OAuth closure
  useEffect(() => {
    const successParam = searchParams.get('success');
    if (successParam === 'GoogleDriveConnected' || successParam === 'CanvaConnected') {
      if (window.opener) {
        try {
          window.opener.postMessage(successParam, '*');
        } catch (e) {
          console.error(e);
        }
        window.close();
      }
    }
  }, [searchParams]);

  const handleCanvaClick = () => {
    setMediaPickerTab('4');
    setIsMediaPickerOpen(true);
  };

  useEffect(() => {
    const fetchWorkspaceAndChannels = async () => {
      try {
        const syncRes = await fetch('/api/user/sync', { method: 'POST' });
        if (!syncRes.ok) return;
        const syncData = await syncRes.json();
        
        const workspace = syncData.user?.workspaces?.[0];
        if (workspace) {
          setWorkspaceId(workspace.id);
          const channelsRes = await fetch(`/api/workspaces/${workspace.id}/channels`);
          if (channelsRes.ok) {
            const channelsData = await channelsRes.json();
            const dbChs = channelsData.channels || [];
            if (dbChs.length > 0) {
              const mapped = dbChs.map((ch: any) => {
                let platformColor = '#0A66C2';
                let icon = null;
                if (ch.platform === 'linkedin') {
                  platformColor = '#0A66C2';
                  icon = <LinkedinIcon className="w-[1em] h-[1em]" />;
                } else if (ch.platform === 'instagram') {
                  platformColor = '#E1306C';
                  icon = <InstagramIcon className="w-[1em] h-[1em]" />;
                } else if (ch.platform === 'youtube') {
                  platformColor = '#FF0000';
                  icon = <YoutubeIcon className="w-[1em] h-[1em]" />;
                }
                return {
                  id: ch.id,
                  name: ch.username,
                  platform: ch.platform,
                  icon,
                  color: platformColor,
                  avatarBorder: platformColor,
                  profilePic: ch.profilePic,
                };
              });
              setChannels(mapped);
              
              // Only override selected channels if we're not editing a post or channelId parameter is not set
              if (!postId && !channelIdParam) {
                setSelectedChannels(mapped.map((m: any) => m.id));
                setActivePreview(mapped[0].id);
              } else if (channelIdParam) {
                // If single channel mode is requested via URL, select it
                const exists = mapped.some((m: any) => m.id === channelIdParam);
                if (exists) {
                  setSelectedChannels([channelIdParam]);
                  setActivePreview(channelIdParam);
                }
              }
            }
          }
        }
      } catch (err) {
        console.error('Error fetching workspace/channels:', err);
      } finally {
        setChannelsLoading(false);
      }
    };
    fetchWorkspaceAndChannels();
  }, [postId, channelIdParam]);

  useEffect(() => {
    if (channelIdParam) {
      setSelectedChannels([channelIdParam]);
      setActivePreview(channelIdParam);
      setIsCustomizing(false);
      
      if (scheduledAtParam) {
        // Now passing standard ISO string from QueueSlotsView
        const parsed = dayjs(scheduledAtParam);
        if (parsed.isValid()) {
          setScheduledDate(parsed);
          setScheduleMode('Schedule for specific date');
        }
      }
    }
  }, [channelIdParam, scheduledAtParam]);
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [mediaUrls, setMediaUrls] = useState<Record<string, string[]>>({});
  const [unifiedMediaUrls, setUnifiedMediaUrls] = useState<string[]>([]);
  const [activeMediaIndexes, setActiveMediaIndexes] = useState<Record<string, number>>({});
  const [showPreview, setShowPreview] = useState(true);
  const [scheduleMode, setScheduleMode] = useState('Set Date and Time');
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const [isAIOpen, setIsAIOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResult, setAiResult] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiGeneratedImage, setAiGeneratedImage] = useState('');
  const [aiGeneratedCaption, setAiGeneratedCaption] = useState('');
  const [aiGeneratedHashtags, setAiGeneratedHashtags] = useState<string[]>([]);
  const [generateTextOption, setGenerateTextOption] = useState(true);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [instagramType, setInstagramType] = useState<'post' | 'reel' | 'story'>('reel');
  const [instagramLocation, setInstagramLocation] = useState('');
  const [instagramFirstComment, setInstagramFirstComment] = useState('');
  const [linkedinFirstComment, setLinkedinFirstComment] = useState('');
  const [reelOverlayText, setReelOverlayText] = useState('');
  const [storyLink, setStoryLink] = useState('');
  const [storyOverlayText, setStoryOverlayText] = useState('');
  
  // Google Business Profile States
  const [googlePostType, setGooglePostType] = useState<'STANDARD' | 'EVENT' | 'OFFER'>('STANDARD');
  const [googleOfferCoupon, setGoogleOfferCoupon] = useState('');
  const [googleOfferTerms, setGoogleOfferTerms] = useState('');
  const [googleEventTitle, setGoogleEventTitle] = useState('');
  
  const [googleCtaType, setGoogleCtaType] = useState<string>('LEARN_MORE');
  const [googleCtaUrl, setGoogleCtaUrl] = useState<string>('');
  
  const [googleEventStartDate, setGoogleEventStartDate] = useState('');
  const [googleEventStartTime, setGoogleEventStartTime] = useState('09:00');
  const [googleEventEndDate, setGoogleEventEndDate] = useState('');
  const [googleEventEndTime, setGoogleEventEndTime] = useState('18:00');

  const [googleOfferStartDate, setGoogleOfferStartDate] = useState('');
  const [googleOfferStartTime, setGoogleOfferStartTime] = useState('09:00');
  const [googleOfferEndDate, setGoogleOfferEndDate] = useState('');
  const [googleOfferEndTime, setGoogleOfferEndTime] = useState('18:00');
  
  const [scheduledDate, setScheduledDate] = useState<any>(null);
  
  const router = useRouter();
  const { addPost, updatePost, posts } = usePostStore();

  useEffect(() => {
    if (postId) {
      const post = posts.find(p => p.id === postId);
      if (post) {
        setUnifiedText(post.unifiedText || '');
        setChannelTexts(post.channelTexts || {});
        setSelectedChannels(post.channels || []);
        setUnifiedMediaUrls(post.mediaUrls || []);
        setMediaUrls(post.channelMediaUrls || {}); // Ensure platform-specific media is loaded
        setScheduledDate(post.scheduledDate ? dayjs(post.scheduledDate) : null);
        setSelectedTags(post.tags || []);
        setInstagramType(post.instagramType || 'reel');
        setGooglePostType((post.googlePostType as any) || 'STANDARD');
        
        // Restore custom fields if present
        if (post.googleOffer) {
          const offer = typeof post.googleOffer === 'string' ? JSON.parse(post.googleOffer) : post.googleOffer;
          setGoogleOfferCoupon(offer.couponCode || '');
          setGoogleOfferTerms(offer.termsConditions || '');
          setGoogleOfferStartDate(offer.startDate || '');
          setGoogleOfferStartTime(offer.startTime || '09:00');
          setGoogleOfferEndDate(offer.endDate || '');
          setGoogleOfferEndTime(offer.endTime || '18:00');
        }
        
        if (post.googleEvent) {
          const event = typeof post.googleEvent === 'string' ? JSON.parse(post.googleEvent) : post.googleEvent;
          setGoogleEventTitle(event.title || '');
          setGoogleEventStartDate(event.startDate || '');
          setGoogleEventStartTime(event.startTime || '09:00');
          setGoogleEventEndDate(event.endDate || '');
          setGoogleEventEndTime(event.endTime || '18:00');
        }

        if (post.googleCta) {
          const cta = typeof post.googleCta === 'string' ? JSON.parse(post.googleCta) : post.googleCta;
          setGoogleCtaType(cta.ctaType || 'LEARN_MORE');
          setGoogleCtaUrl(cta.ctaUrl || '');
        }

        if (post.channels && post.channels.length > 0) {
          setActivePreview(post.channels[0]);
        }
      }
    }
  }, [postId, posts]);

  useEffect(() => {
    if (!postId) {
      const textParam = searchParams.get('text');
      const mediaParam = searchParams.get('media');
      if (textParam) {
        setUnifiedText(decodeURIComponent(textParam));
      }
      if (mediaParam) {
        const decodedMedia = decodeURIComponent(mediaParam);
        setUnifiedMediaUrls(decodedMedia ? decodedMedia.split(',') : []);
      }
    }
  }, [postId, searchParams]);

  const handleSavePost = (status: 'queue' | 'draft' | 'sent') => {
    const hasText = unifiedText.trim() || Object.values(channelTexts).some(t => t?.trim());
    const hasMedia = unifiedMediaUrls.length > 0 || Object.values(mediaUrls).some(m => m?.length > 0);
    
    if (!hasText && !hasMedia) {
      message.warning('Please add some content or media first');
      return;
    }

    const targetText = isCustomizing 
      ? (channelTexts[activePreview] || unifiedText) 
      : unifiedText;
      
    const targetMedia = isCustomizing
      ? (mediaUrls[activePreview] || unifiedMediaUrls)
      : unifiedMediaUrls;

    // Check if any selected channel is a real DB channel (not a mock ID '1', '2', '3')
    const isRealPost = selectedChannels.length > 0 && !selectedChannels.some(id => ['1', '2', '3'].includes(id));

    if (isRealPost && workspaceId) {
      const loadingHide = message.loading(
        status === 'sent' ? 'Publishing post...' : 'Saving post...',
        0
      );

      fetch(`/api/workspaces/${workspaceId}/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: targetText,
          mediaUrls: targetMedia,
          status,
          scheduledFor: scheduledDate ? (typeof scheduledDate === 'string' ? scheduledDate : scheduledDate.toISOString()) : null,
          channelIds: selectedChannels,
          instagramType: instagramType,
          googlePostType,
          googleOffer: googlePostType === 'OFFER' ? {
            couponCode: googleOfferCoupon,
            termsConditions: googleOfferTerms,
            startDate: googleOfferStartDate,
            startTime: googleOfferStartTime,
            endDate: googleOfferEndDate,
            endTime: googleOfferEndTime,
          } : undefined,
          googleEvent: googlePostType === 'EVENT' ? {
            title: googleEventTitle,
            startDate: googleEventStartDate,
            startTime: googleEventStartTime,
            endDate: googleEventEndDate,
            endTime: googleEventEndTime,
          } : undefined,
          googleCta: {
            ctaType: googleCtaType,
            ctaUrl: googleCtaUrl,
          },
        }),
      })
        .then(async (res) => {
          loadingHide();
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Failed to submit post.');
          }
          message.success(
            status === 'sent' 
              ? 'Post successfully published!' 
              : status === 'queue' 
                ? 'Post added to schedule queue' 
                : 'Post saved as draft'
          );
          router.push('/dashboard');
        })
        .catch((err) => {
          loadingHide();
          message.error(`Error: ${err.message}`);
        });
      return;
    }

    // Collect ALL media: unified + all per-channel images
    const allMedia = [
      ...unifiedMediaUrls,
      ...Object.values(mediaUrls).flat()
    ];
    // Remove duplicates
    const uniqueMedia = allMedia.filter((value, index, self) => self.indexOf(value) === index);

    const postData = {
      id: postId || `post-${Date.now()}`,
      status,
      channels: selectedChannels,
      unifiedText,
      channelTexts,
      mediaUrls: uniqueMedia,
      channelMediaUrls: mediaUrls,
      scheduledDate: scheduledDate ? (typeof scheduledDate === 'string' ? scheduledDate : scheduledDate.toISOString()) : null,
      createdAt: new Date().toISOString(),
      tags: selectedTags,
      instagramType: instagramType,
      googlePostType,
      googleOfferCoupon,
      googleOfferTerms,
      googleEventTitle,
    };

    if (postId) {
      updatePost(postId, postData);
      message.success('Post updated successfully');
    } else {
      addPost(postData);
      message.success(status === 'queue' ? 'Post added to queue' : status === 'sent' ? 'Post published' : 'Post saved as draft');
    }
    router.push('/dashboard');
  };

  const handleClose = () => {
    const hasText = unifiedText.trim() || Object.values(channelTexts).some(t => t?.trim());
    const hasMedia = unifiedMediaUrls.length > 0 || Object.values(mediaUrls).some(m => m?.length > 0);
    
    if ((hasText || hasMedia) && !postId) {
      handleSavePost('draft');
    } else {
      router.push('/dashboard');
    }
  };
  const [youtubeVisibility, setYoutubeVisibility] = useState<'public' | 'private' | 'unlisted'>('public');
  const [youtubeLicense, setYoutubeLicense] = useState<'standard' | 'creative_commons'>('standard');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const [pdfFile, setPdfFile] = useState<{ name: string, size: string } | null>(null);
  
  // Tag Management States
  const [tags, setTags] = useState<{id: string, name: string, color: string}[]>([
    { id: 'tag-1', name: 'Promotion', color: '#5CBB7A' },
    { id: 'tag-2', name: 'Educational', color: '#0A66C2' },
    { id: 'tag-3', name: 'Hiring', color: '#E1306C' }
  ]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isTagModalOpen, setIsTagModalOpen] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#282828');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const text = params.get('text');
    if (text) {
      setUnifiedText(text);
      setChannelTexts({
        '1': text,
        '2': text,
        '3': text
      });
    }
  }, []);

  const toggleChannel = (id: string) => {
    if (selectedChannels.includes(id)) {
      setSelectedChannels(selectedChannels.filter(c => c !== id));
      if (activePreview === id) setActivePreview(selectedChannels.filter(c => c !== id)[0] || '');
    } else {
      setSelectedChannels([...selectedChannels, id]);
      if (!activePreview) setActivePreview(id);
    }
  };

  const handleCustomizeClick = () => {
    const newTexts: Record<string, string> = { ...channelTexts };
    const newMedia: Record<string, string[]> = { ...mediaUrls };
    
    selectedChannels.forEach(id => {
      if (!newTexts[id]) newTexts[id] = unifiedText;
      if (!newMedia[id] || newMedia[id].length === 0) newMedia[id] = [...unifiedMediaUrls];
    });
    
    setChannelTexts(newTexts);
    setMediaUrls(newMedia);
    setIsCustomizing(true);
    if (selectedChannels.length > 0) setActivePreview(selectedChannels[0]);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, specificChannelId?: string) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const targetChannelId = specificChannelId || activePreview;
    const platform = targetChannelId ? channels.find(c => c.id === targetChannelId)?.platform : null;
    const isVideoRequired = platform === 'youtube' || (platform === 'instagram' && instagramType === 'reel');

    // Validation
    const invalidFiles = files.filter(f => {
      const isVideo = f.type.startsWith('video/');
      if (isVideoRequired && !isVideo) return true;
      return false;
    });

    if (invalidFiles.length > 0) {
      message.error(isVideoRequired ? "Only video files are allowed for this platform/type." : "Invalid file type.");
      return;
    }

    const uploadLoading = message.loading("Uploading media to cloud storage...", 0);
    try {
      const urls = await Promise.all(files.map(async (file) => {
        const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
        const path = `public/${Date.now()}_${Math.random().toString(36).substring(2)}_${cleanName}`;
        
        const { data, error } = await supabase.storage
          .from('post-media')
          .upload(path, file);

        if (error) {
          throw new Error(`Failed to upload ${file.name}: ${error.message}`);
        }

        const { data: { publicUrl } } = supabase.storage
          .from('post-media')
          .getPublicUrl(path);

        return publicUrl;
      }));

      uploadLoading();
      message.success("Media uploaded successfully!");

      if (specificChannelId) {
        const currentUrls = mediaUrls[specificChannelId] || [];
        setMediaUrls({ ...mediaUrls, [specificChannelId]: [...currentUrls, ...urls] });
      } else {
        setUnifiedMediaUrls([...unifiedMediaUrls, ...urls]);
      }
    } catch (err: any) {
      uploadLoading();
      message.error(err.message || "Failed to upload media.");
      console.error(err);
    }
  };

  const handleCreateTag = () => {
    if (!newTagName.trim()) {
      message.warning('Please enter a tag name');
      return;
    }
    const newTag = {
      id: `tag-${Date.now()}`,
      name: newTagName.trim(),
      color: newTagColor
    };
    setTags([...tags, newTag]);
    setNewTagName('');
    setIsTagModalOpen(false);
    message.success('Tag created successfully');
  };

  const handleGenerateAI = async () => {
    if (!aiPrompt.trim()) {
      message.warning('Please enter a prompt first.');
      return;
    }
    if (!workspaceId) {
      message.error('No workspace selected.');
      return;
    }

    setIsGenerating(true);
    setAiGeneratedImage('');
    setAiGeneratedCaption('');
    setAiGeneratedHashtags([]);

    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: aiPrompt,
          generateText: generateTextOption,
          workspaceId: workspaceId,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate assets');
      }

      if (data.mock) {
        message.info('Running in Mock Mode (No OpenAI API key configured).');
      } else if (data.imageFallback) {
        message.warning('DALL-E is not supported on this API key. Live copy was generated with a relevant placeholder image.');
      } else {
        message.success('Assets successfully generated by AI!');
      }

      setAiGeneratedImage(data.imageUrl || '');
      setAiGeneratedCaption(data.caption || '');
      setAiGeneratedHashtags(data.hashtags || []);
    } catch (error: any) {
      console.error('AI Generation Error:', error);
      message.error(error.message || 'An error occurred during AI asset generation.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUseAIImage = () => {
    if (!aiGeneratedImage) return;
    if (isCustomizing && activePreview) {
      const currentUrls = mediaUrls[activePreview] || [];
      setMediaUrls({ ...mediaUrls, [activePreview]: [...currentUrls, aiGeneratedImage] });
    } else {
      setUnifiedMediaUrls([...unifiedMediaUrls, aiGeneratedImage]);
    }
    message.success('Generated image added to post!');
  };

  const handleUseAICaption = () => {
    if (!aiGeneratedCaption) return;
    const tagString = aiGeneratedHashtags.length > 0 
      ? '\n\n' + aiGeneratedHashtags.map(h => h.startsWith('#') ? h : `#${h}`).join(' ') 
      : '';
    const fullText = aiGeneratedCaption + tagString;

    if (isCustomizing && activePreview) {
      setChannelTexts({ ...channelTexts, [activePreview]: fullText });
    } else {
      setUnifiedText(fullText);
    }
    message.success('Generated text added to post!');
  };

  const toggleTag = (tagId: string) => {
    if (selectedTags.includes(tagId)) {
      setSelectedTags(selectedTags.filter(id => id !== tagId));
    } else {
      setSelectedTags([...selectedTags, tagId]);
    }
  };

  const getContrastColor = (hexColor: string) => {
    const hex = hexColor.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return (yiq >= 128) ? '#1a1a1a' : '#ffffff';
  };

  const renderTagSelector = () => (
    <div className="w-64 p-2">
      <div className="flex justify-between items-center mb-3 px-1">
        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Select Tags</span>
        <Button 
          type="text" 
          size="small" 
          icon={<PlusOutlined />} 
          className="text-[#1E8E3E] text-xs flex items-center gap-1 h-6 px-1"
          onClick={() => setIsTagModalOpen(true)}
        >
          Create New
        </Button>
      </div>
      <div className="flex flex-wrap gap-2 mb-3">
        {tags.length > 0 ? (
          tags.map(tag => {
            const isSelected = selectedTags.includes(tag.id);
            return (
              <Tag
                key={tag.id}
                color={isSelected ? tag.color : 'default'}
                onClick={() => toggleTag(tag.id)}
                className={`cursor-pointer px-3 py-1 rounded-full border-none transition-all ${isSelected ? 'shadow-sm scale-105' : 'bg-gray-100 text-gray-500 opacity-70 hover:opacity-100'}`}
                style={{ 
                  backgroundColor: isSelected ? tag.color : '',
                  color: isSelected ? getContrastColor(tag.color) : ''
                }}
              >
                {tag.name}
              </Tag>
            );
          })
        ) : (
          <div className="text-gray-400 text-xs py-4 text-center w-full">No tags created yet</div>
        )}
      </div>
      {selectedTags.length > 0 && (
        <div className="pt-2 border-t border-gray-50">
           <Button type="text" size="small" danger className="text-[10px] h-6" onClick={() => setSelectedTags([])}>Clear All</Button>
        </div>
      )}
    </div>
  );


  const renderEditorToolbar = (platform?: string) => {
    const isInstagramSelected = selectedChannels.some(id => channels.find(c => c.id === id)?.platform === 'instagram');
    const isLinkedInSelected = selectedChannels.some(id => channels.find(c => c.id === id)?.platform === 'linkedin');
    const isGoogleSelected = selectedChannels.some(id => channels.find(c => c.id === id)?.platform === 'google');

    const commonEmojis = ['🚀', '✨', '🔥', '❤️', '🙌', '💡', '✅', '📈', '🤝', '🎯', '🌟', '📱'];
    const commonHashtags = ['#Innovation', '#Marketing', '#Business', '#Growth', '#Tech', '#AI', '#Success', '#Startup'];
    const linkedInMembers = [
      { name: 'Alex Rivera', role: 'Business Coach' },
      { name: 'Jane Smith', role: 'Product Manager @ Google' },
      { name: 'John Doe', role: 'Software Engineer @ Meta' },
      { name: 'LinkedIn Team', role: 'Official Account' }
    ];

    const insertTextAtCursor = (text: string) => {
      if (isCustomizing) {
        setChannelTexts({ ...channelTexts, [activePreview]: (channelTexts[activePreview] || '') + text });
      } else {
        setUnifiedText(unifiedText + text);
      }
    };

    return (
      <div className="flex flex-wrap items-center gap-y-4 gap-x-6 mt-3 px-3 py-2 bg-gray-50/50 rounded-xl border-t border-gray-100 w-full overflow-hidden">
        <div className="flex flex-wrap items-center gap-4 flex-1 min-w-[300px]">
          {/* Third Party Apps */}
          <Dropdown menu={{ 
            items: [
              { 
                key: 'canva', 
                label: 'Canva', 
                icon: <img src="https://www.canva.com/favicon.ico" className="w-4 h-4" alt="Canva" />, 
                onClick: handleCanvaClick
              },
              { 
                key: 'unsplash', 
                label: 'Unsplash', 
                icon: <img src="https://unsplash.com/favicon.ico" className="w-4 h-4" alt="Unsplash" />, 
                onClick: () => {
                  setMediaPickerTab('1');
                  setIsMediaPickerOpen(true);
                } 
              },
              { 
                key: 'gdrive', 
                label: 'Google Drive', 
                icon: <img src="https://ssl.gstatic.com/images/branding/product/1x/drive_2020q4_48dp.png" className="w-4 h-4" alt="Google Drive" />, 
                onClick: () => {
                  setMediaPickerTab('2');
                  setIsMediaPickerOpen(true);
                } 
              },
              { 
                key: 'gphotos', 
                label: 'Google Photos', 
                icon: <img src="https://www.gstatic.com/images/branding/product/1x/photos_96dp.png" className="w-4 h-4" alt="Google Photos" />, 
                onClick: () => {
                  setMediaPickerTab('3');
                  setIsMediaPickerOpen(true);
                } 
              }
            ] 
          }} trigger={['click']}>
            <div className="flex items-center cursor-pointer text-gray-600 hover:text-gray-900 transition-colors group">
               <PlusOutlined className="mr-1 group-hover:scale-110 transition-transform" />
               <DownOutlined className="text-[10px]" />
            </div>
          </Dropdown>

          {/* Emojis */}
          <Popover content={
            <div className="p-0 border-none">
              <EmojiPicker 
                onEmojiClick={(emojiData) => insertTextAtCursor(emojiData.emoji)}
                width={350}
                height={400}
                lazyLoadEmojis={true}
                skinTonesDisabled={false}
                searchPlaceholder="Search emojis..."
                previewConfig={{ showPreview: false }}
              />
            </div>
          } trigger="click" overlayClassName="emoji-popover-custom">
            <SmileOutlined className="text-lg text-gray-500 cursor-pointer hover:text-gray-800 transition-colors hover:scale-110" />
          </Popover>
          


          {/* Hashtags */}
          <Popover content={
            <div className="flex flex-col gap-1 p-1 max-h-[200px] overflow-y-auto">
              {commonHashtags.map(h => (
                <div 
                  key={h} 
                  className="px-3 py-1.5 cursor-pointer hover:bg-gray-100 rounded-md transition-colors text-sm text-gray-600 font-medium"
                  onClick={() => insertTextAtCursor(' ' + h)}
                >
                  {h}
                </div>
              ))}
            </div>
          } trigger="click" title="Trending Hashtags">
            <span className="text-lg text-gray-500 font-bold cursor-pointer hover:text-gray-800 transition-colors hover:scale-110 leading-none">#</span>
          </Popover>

          {/* PDF Documents */}
          {platform !== 'youtube' && platform !== 'instagram' && platform !== 'linkedin' && (
            <>
              <Tooltip title="Upload PDF Document">
                <FilePdfOutlined 
                  className={`text-lg cursor-pointer transition-all hover:scale-110 ${pdfFile ? 'text-red-500' : 'text-gray-500 hover:text-gray-800'}`} 
                  onClick={() => pdfInputRef.current?.click()}
                />
              </Tooltip>
              <input 
                type="file" 
                ref={pdfInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept=".pdf" 
              />
            </>
          )}

           {/* Tagging */}
           {(platform === 'linkedin' || (!platform && isLinkedInSelected)) && (
             <div className="flex items-center gap-3 ml-2 border-l border-gray-100 pl-3">
               <Popover content={
                 <div className="flex flex-col gap-2 p-1 w-64">
                   {linkedInMembers.map(m => (
                     <div 
                       key={m.name} 
                       className="flex items-center gap-3 p-2 cursor-pointer hover:bg-gray-50 rounded-lg transition-colors border border-transparent hover:border-gray-100"
                       onClick={() => insertTextAtCursor(`@${m.name} `)}
                     >
                       <Avatar size="small" icon={<UserOutlined />} />
                       <div>
                         <div className="text-xs font-bold text-gray-800">{m.name}</div>
                         <div className="text-[10px] text-gray-400">{m.role}</div>
                       </div>
                     </div>
                   ))}
                 </div>
               } trigger="click" title="Tag Connections">
                 <span className="text-lg text-gray-500 font-bold cursor-pointer hover:text-gray-800 transition-colors hover:scale-110 leading-none">@</span>
               </Popover>

               <Popover 
                 content={
                   <div className="p-1 w-72">
                     <TextArea 
                       placeholder="Type your first comment here..." 
                       rows={4}
                       value={linkedinFirstComment}
                       onChange={(e) => setLinkedinFirstComment(e.target.value)}
                       className="rounded-xl text-sm"
                     />
                     <div className="mt-2 flex justify-end">
                        <Button size="small" type="primary" className="bg-[#0A66C2] rounded-md text-[10px]" onClick={() => message.success('LinkedIn first comment saved!')}>Save Comment</Button>
                     </div>
                   </div>
                 } 
                 trigger="click" 
                 title="LinkedIn First Comment"
               >
                 <Tooltip title="First Comment">
                   <MessageOutlined className={`text-lg cursor-pointer transition-colors ${linkedinFirstComment ? 'text-blue-500' : 'text-gray-400 hover:text-gray-700'}`} />
                 </Tooltip>
               </Popover>
             </div>
           )}

          {/* Facebook & Instagram Format & Settings */}
          {(platform === 'instagram' || platform === 'facebook' || (!platform && (isInstagramSelected || selectedChannels.some(id => channels.find(c => c.id === id)?.platform === 'facebook')))) && (
            <div className="flex items-center gap-3 border-l border-gray-200 pl-4 ml-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Format:</span>
                <Dropdown menu={{ 
                  items: [
                    { key: 'reel', label: 'Reel', onClick: () => setInstagramType('reel') },
                    { key: 'post', label: 'Post', onClick: () => setInstagramType('post') },
                    { key: 'story', label: 'Story', onClick: () => setInstagramType('story') }
                  ] 
                }} trigger={['click']}>
                  <Button size="small" className="text-[10px] h-6 px-2 rounded-md bg-purple-50 border-purple-100 text-purple-600 font-bold uppercase tracking-wider flex items-center gap-1 hover:bg-purple-100">
                    {instagramType} <DownOutlined className="text-[8px]" />
                  </Button>
                </Dropdown>
              </div>

              {/* Location & First Comment - Only for Post type */}
              {instagramType === 'post' && (
                <div className="flex items-center gap-3 ml-2 border-l border-gray-100 pl-3">
                  <Popover 
                    content={
                      <div className="p-1 w-64">
                        <Input 
                          placeholder="Search location..." 
                          prefix={<EnvironmentOutlined className="text-gray-400" />}
                          value={instagramLocation}
                          onChange={(e) => setInstagramLocation(e.target.value)}
                          className="rounded-lg"
                        />
                        <div className="mt-2 text-[10px] text-gray-400 font-medium px-1">SUGGESTIONS</div>
                        {['Mumbai, India', 'New Delhi', 'London, UK'].map(loc => (
                          <div 
                            key={loc} 
                            className="p-2 hover:bg-gray-50 rounded-md cursor-pointer text-xs transition-colors mt-1"
                            onClick={() => setInstagramLocation(loc)}
                          >
                            {loc}
                          </div>
                        ))}
                      </div>
                    } 
                    trigger="click" 
                    title="Add Location"
                  >
                    <Tooltip title="Add Location">
                      <EnvironmentOutlined className={`text-lg cursor-pointer transition-colors ${instagramLocation ? 'text-blue-500' : 'text-gray-400 hover:text-gray-700'}`} />
                    </Tooltip>
                  </Popover>

                  <Popover 
                    content={
                      <div className="p-1 w-72">
                        <TextArea 
                          placeholder="Type your first comment here (e.g. hashtags)..." 
                          rows={4}
                          value={instagramFirstComment}
                          onChange={(e) => setInstagramFirstComment(e.target.value)}
                          className="rounded-xl text-sm"
                        />
                        <div className="mt-2 flex justify-end">
                           <Button size="small" type="primary" className="bg-[#1E8E3E] rounded-md text-[10px]" onClick={() => message.success('First comment saved!')}>Save Comment</Button>
                        </div>
                      </div>
                    } 
                    trigger="click" 
                    title="First Comment"
                  >
                    <Tooltip title="First Comment">
                      <MessageOutlined className={`text-lg cursor-pointer transition-colors ${instagramFirstComment ? 'text-green-500' : 'text-gray-400 hover:text-gray-700'}`} />
                    </Tooltip>
                  </Popover>
                </div>
              )}

              {/* Reel Specific Settings */}
              {instagramType === 'reel' && (
                <div className="flex items-center gap-3 ml-2 border-l border-gray-100 pl-3">
                  <Popover 
                    content={
                      <div className="p-1 w-64">
                        <Input 
                          placeholder="Type overlay text..." 
                          prefix={<FontSizeOutlined className="text-gray-400" />}
                          value={reelOverlayText}
                          onChange={(e) => setReelOverlayText(e.target.value)}
                          className="rounded-lg"
                        />
                      </div>
                    } 
                    trigger="click" 
                    title="Add Reel Text"
                  >
                    <Tooltip title="Text Overlay">
                      <FontSizeOutlined className={`text-lg cursor-pointer transition-colors ${reelOverlayText ? 'text-purple-500' : 'text-gray-400 hover:text-gray-700'}`} />
                    </Tooltip>
                  </Popover>
                </div>
              )}

              {/* Story Specific Settings */}
              {instagramType === 'story' && (
                <div className="flex items-center gap-3 ml-2 border-l border-gray-200 pl-3">
                  <Popover 
                    content={
                      <div className="p-1 w-64">
                        <Input 
                          placeholder="Paste link URL..." 
                          prefix={<LinkOutlined className="text-gray-400" />}
                          value={storyLink}
                          onChange={(e) => setStoryLink(e.target.value)}
                          className="rounded-lg mb-3"
                        />
                        <div className="text-[10px] text-gray-400 font-medium px-1 mb-1 uppercase tracking-wider">Appearance</div>
                        <div className="bg-white border border-blue-100 p-2 rounded-lg flex items-center justify-center text-blue-600 font-bold text-xs gap-1.5 shadow-sm">
                           <LinkOutlined className="text-[10px]" /> LINK
                        </div>
                      </div>
                    } 
                    trigger="click" 
                    title="Add Link Sticker"
                  >
                    <Tooltip title="Link Sticker">
                      <LinkOutlined className={`text-lg cursor-pointer transition-colors ${storyLink ? 'text-blue-500' : 'text-gray-400 hover:text-gray-700'}`} />
                    </Tooltip>
                  </Popover>

                  <Popover 
                    content={
                      <div className="p-1 w-64">
                        <Input 
                          placeholder="Type story text..." 
                          prefix={<FontSizeOutlined className="text-gray-400" />}
                          value={storyOverlayText}
                          onChange={(e) => setStoryOverlayText(e.target.value)}
                          className="rounded-lg"
                        />
                      </div>
                    } 
                    trigger="click" 
                    title="Add Story Text"
                  >
                    <Tooltip title="Text Overlay">
                      <FontSizeOutlined className={`text-lg cursor-pointer transition-colors ${storyOverlayText ? 'text-purple-500' : 'text-gray-400 hover:text-gray-700'}`} />
                    </Tooltip>
                  </Popover>
                </div>
              )}
            </div>
          )}

          {/* Google Business Profile Settings */}
          {(platform === 'google' || (!platform && isGoogleSelected)) && (
            <div className="flex items-center gap-3 border-l border-gray-200 pl-4 ml-2">
               <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Google:</span>
                  <Dropdown menu={{ 
                    items: [
                      { key: 'STANDARD', label: 'Standard', onClick: () => setGooglePostType('STANDARD') },
                      { key: 'EVENT', label: 'Event', onClick: () => setGooglePostType('EVENT') },
                      { key: 'OFFER', label: 'Offer', onClick: () => setGooglePostType('OFFER') }
                    ] 
                  }} trigger={['click']}>
                    <Button size="small" className="text-[10px] h-6 px-2 rounded-md bg-blue-50 border-blue-100 text-blue-600 font-bold uppercase tracking-wider flex items-center gap-1 hover:bg-blue-100">
                      {googlePostType} <DownOutlined className="text-[8px]" />
                    </Button>
                  </Dropdown>
               </div>
               
               {googlePostType === 'OFFER' && (
                 <Popover 
                   content={
                     <div className="p-2 w-72">
                       <div className="mb-2">
                         <label className="block text-[10px] text-gray-400 font-bold mb-1 uppercase tracking-wider">Coupon Code (Optional)</label>
                         <Input 
                           placeholder="e.g. SUMMER50" 
                           value={googleOfferCoupon}
                           onChange={(e) => setGoogleOfferCoupon(e.target.value)}
                           className="rounded-lg text-xs"
                         />
                       </div>
                       <div className="mb-2">
                         <label className="block text-[10px] text-gray-400 font-bold mb-1 uppercase tracking-wider">Terms & Conditions (Optional)</label>
                         <TextArea 
                           placeholder="e.g. Valid on orders over $50." 
                           value={googleOfferTerms}
                           onChange={(e) => setGoogleOfferTerms(e.target.value)}
                           rows={2}
                           className="rounded-lg text-xs"
                         />
                       </div>
                       <div className="grid grid-cols-2 gap-2 mb-2">
                         <div>
                           <label className="block text-[10px] text-gray-400 font-bold mb-1 uppercase tracking-wider">Start Date</label>
                           <DatePicker 
                             className="w-full text-xs" 
                             value={googleOfferStartDate ? dayjs(googleOfferStartDate, 'YYYY-MM-DD') : null}
                             onChange={(date, dateString) => setGoogleOfferStartDate(Array.isArray(dateString) ? dateString[0] : dateString)}
                             format="YYYY-MM-DD"
                           />
                         </div>
                         <div>
                           <label className="block text-[10px] text-gray-400 font-bold mb-1 uppercase tracking-wider">Start Time</label>
                           <TimePicker 
                             className="w-full text-xs" 
                             value={googleOfferStartTime ? dayjs(googleOfferStartTime, 'HH:mm') : null}
                             onChange={(time, timeString) => setGoogleOfferStartTime(Array.isArray(timeString) ? timeString[0] : timeString)}
                             format="HH:mm"
                           />
                         </div>
                       </div>
                       <div className="grid grid-cols-2 gap-2">
                         <div>
                           <label className="block text-[10px] text-gray-400 font-bold mb-1 uppercase tracking-wider">End Date</label>
                           <DatePicker 
                             className="w-full text-xs" 
                             value={googleOfferEndDate ? dayjs(googleOfferEndDate, 'YYYY-MM-DD') : null}
                             onChange={(date, dateString) => setGoogleOfferEndDate(Array.isArray(dateString) ? dateString[0] : dateString)}
                             format="YYYY-MM-DD"
                           />
                         </div>
                         <div>
                           <label className="block text-[10px] text-gray-400 font-bold mb-1 uppercase tracking-wider">End Time</label>
                           <TimePicker 
                             className="w-full text-xs" 
                             value={googleOfferEndTime ? dayjs(googleOfferEndTime, 'HH:mm') : null}
                             onChange={(time, timeString) => setGoogleOfferEndTime(Array.isArray(timeString) ? timeString[0] : timeString)}
                             format="HH:mm"
                           />
                         </div>
                       </div>
                     </div>
                   } 
                   trigger="click" 
                   title="Offer Settings"
                 >
                   <Tooltip title="Offer Settings">
                     <TagOutlined className={`text-lg cursor-pointer transition-colors ${googleOfferCoupon || googleOfferTerms || googleOfferStartDate ? 'text-blue-500' : 'text-gray-400 hover:text-gray-700'}`} />
                   </Tooltip>
                 </Popover>
               )}

               {googlePostType === 'EVENT' && (
                 <Popover 
                   content={
                     <div className="p-2 w-72">
                       <div className="mb-2">
                         <label className="block text-[10px] text-gray-400 font-bold mb-1 uppercase tracking-wider">Event Title</label>
                         <Input 
                           placeholder="e.g. Grand Opening Event" 
                           value={googleEventTitle}
                           onChange={(e) => setGoogleEventTitle(e.target.value)}
                           className="rounded-lg text-xs"
                         />
                       </div>
                       <div className="grid grid-cols-2 gap-2 mb-2">
                         <div>
                           <label className="block text-[10px] text-gray-400 font-bold mb-1 uppercase tracking-wider">Start Date</label>
                           <DatePicker 
                             className="w-full text-xs" 
                             value={googleEventStartDate ? dayjs(googleEventStartDate, 'YYYY-MM-DD') : null}
                             onChange={(date, dateString) => setGoogleEventStartDate(Array.isArray(dateString) ? dateString[0] : dateString)}
                             format="YYYY-MM-DD"
                           />
                         </div>
                         <div>
                           <label className="block text-[10px] text-gray-400 font-bold mb-1 uppercase tracking-wider">Start Time</label>
                           <TimePicker 
                             className="w-full text-xs" 
                             value={googleEventStartTime ? dayjs(googleEventStartTime, 'HH:mm') : null}
                             onChange={(time, timeString) => setGoogleEventStartTime(Array.isArray(timeString) ? timeString[0] : timeString)}
                             format="HH:mm"
                           />
                         </div>
                       </div>
                       <div className="grid grid-cols-2 gap-2">
                         <div>
                           <label className="block text-[10px] text-gray-400 font-bold mb-1 uppercase tracking-wider">End Date</label>
                           <DatePicker 
                             className="w-full text-xs" 
                             value={googleEventEndDate ? dayjs(googleEventEndDate, 'YYYY-MM-DD') : null}
                             onChange={(date, dateString) => setGoogleEventEndDate(Array.isArray(dateString) ? dateString[0] : dateString)}
                             format="YYYY-MM-DD"
                           />
                         </div>
                         <div>
                           <label className="block text-[10px] text-gray-400 font-bold mb-1 uppercase tracking-wider">End Time</label>
                           <TimePicker 
                             className="w-full text-xs" 
                             value={googleEventEndTime ? dayjs(googleEventEndTime, 'HH:mm') : null}
                             onChange={(time, timeString) => setGoogleEventEndTime(Array.isArray(timeString) ? timeString[0] : timeString)}
                             format="HH:mm"
                           />
                         </div>
                       </div>
                     </div>
                   } 
                   trigger="click" 
                   title="Event Settings"
                 >
                   <Tooltip title="Event Settings">
                     <CalendarOutlined className={`text-lg cursor-pointer transition-colors ${googleEventTitle || googleEventStartDate ? 'text-blue-500' : 'text-gray-400 hover:text-gray-700'}`} />
                   </Tooltip>
                 </Popover>
               )}

               {/* CTA Settings popover always shown for GBP posts */}
               <Popover 
                 content={
                   <div className="p-2 w-64">
                     <div className="mb-2">
                        <label className="block text-[10px] text-gray-400 font-bold mb-1 uppercase tracking-wider">Button Type</label>
                        <Select 
                          value={googleCtaType}
                          onChange={(val) => setGoogleCtaType(val)}
                          className="w-full text-xs"
                          options={[
                            { value: 'ACTION_TYPE_UNSPECIFIED', label: 'No Button' },
                            { value: 'BOOK', label: 'Book' },
                            { value: 'ORDER', label: 'Order Online' },
                            { value: 'SHOP', label: 'Shop' },
                            { value: 'LEARN_MORE', label: 'Learn More' },
                            { value: 'SIGN_UP', label: 'Sign Up' },
                            { value: 'BUY', label: 'Buy' },
                          ]}
                        />
                      </div>
                     <div>
                       <label className="block text-[10px] text-gray-400 font-bold mb-1 uppercase tracking-wider">Button Link URL</label>
                       <Input 
                         placeholder="e.g. https://example.com/shop" 
                         value={googleCtaUrl}
                         onChange={(e) => setGoogleCtaUrl(e.target.value)}
                         className="rounded-lg text-xs"
                       />
                     </div>
                   </div>
                 } 
                 trigger="click" 
                 title="Call to Action Button"
               >
                 <Tooltip title="CTA Button Options">
                   <LinkOutlined className={`text-lg cursor-pointer transition-colors ${googleCtaUrl && googleCtaType !== 'ACTION_TYPE_UNSPECIFIED' ? 'text-blue-500' : 'text-gray-400 hover:text-gray-700'}`} />
                 </Tooltip>
               </Popover>
            </div>
          )}

          {/* YouTube Settings */}
          {(platform === 'youtube' || (!platform && selectedChannels.some(id => channels.find(c => c.id === id)?.platform === 'youtube'))) && (
            <div className="flex items-center gap-3 border-l border-gray-200 pl-4 ml-2">
               <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Visibility:</span>
                  <Dropdown menu={{ 
                    items: [
                      { key: 'public', label: 'Public', onClick: () => setYoutubeVisibility('public') },
                      { key: 'private', label: 'Private', onClick: () => setYoutubeVisibility('private') },
                      { key: 'unlisted', label: 'Unlisted', onClick: () => setYoutubeVisibility('unlisted') }
                    ] 
                  }} trigger={['click']}>
                    <Button size="small" className="text-[10px] h-6 px-2 rounded-md bg-red-50 border-red-100 text-red-600 font-bold uppercase tracking-wider flex items-center gap-1 hover:bg-red-100">
                      {youtubeVisibility} <DownOutlined className="text-[8px]" />
                    </Button>
                  </Dropdown>
               </div>
               
               <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">License:</span>
                  <Dropdown menu={{ 
                    items: [
                      { key: 'standard', label: 'Standard YouTube License', onClick: () => setYoutubeLicense('standard') },
                      { key: 'creative_commons', label: 'Creative Commons - Attribution', onClick: () => setYoutubeLicense('creative_commons') }
                    ] 
                  }} trigger={['click']}>
                    <Button size="small" className="text-[10px] h-6 px-2 rounded-md bg-gray-100 border-none text-gray-600 font-bold uppercase tracking-wider flex items-center gap-1">
                      {youtubeLicense === 'standard' ? 'Standard' : 'Creative Commons'} <DownOutlined className="text-[8px]" />
                    </Button>
                  </Dropdown>
               </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderUploadBox = (channelId?: string) => {
    const targetId = channelId || activePreview;
    const activePlatform = targetId ? channels.find(c => c.id === targetId)?.platform : null;
    const isVideoOnly = activePlatform === 'youtube' || (activePlatform === 'instagram' && instagramType === 'reel');
    const currentMedia = isCustomizing ? (mediaUrls[targetId] || []) : unifiedMediaUrls;

    return (
      <div className="p-4 pt-0">
          <input 
            type="file" 
            id={`file-input-${targetId}`}
            onChange={(e) => handleFileChange(e, targetId)} 
            className="hidden" 
            accept={isVideoOnly ? "video/*" : "image/*,video/*"} 
            multiple={!isVideoOnly}
          />
          <div className="flex flex-wrap gap-4">
            {currentMedia.map((url, idx) => (
              <div key={idx} className="relative w-32 h-32 rounded-xl overflow-hidden group border border-gray-200 shadow-sm bg-black">
                {url.includes('video') || url.startsWith('blob:') ? (
                  <div className="w-full h-full flex items-center justify-center">
                    <PlayCircleFilled className="text-white text-3xl absolute z-10 opacity-50" />
                    <img src={url} className="w-full h-full object-cover opacity-80" alt="media thumbnail" />
                  </div>
                ) : (
                  <img src={url} className="w-full h-full object-cover" alt="Uploaded media" />
                )}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-2 transition-all duration-300 z-20 backdrop-blur-[2px]">
                   <div className="flex gap-2">
                      <Tooltip title="Edit Image">
                        <div className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/40 flex items-center justify-center text-white cursor-pointer transition-colors border border-white/30">
                          <EditOutlined className="text-sm" />
                        </div>
                      </Tooltip>
                      <Tooltip title="Remove">
                        <div 
                          className="w-8 h-8 rounded-full bg-red-500/80 hover:bg-red-600 flex items-center justify-center text-white cursor-pointer transition-colors border border-white/30"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isCustomizing) {
                              const updated = [...currentMedia];
                              updated.splice(idx, 1);
                              setMediaUrls({ ...mediaUrls, [targetId]: updated });
                            } else {
                              const updated = [...unifiedMediaUrls];
                              updated.splice(idx, 1);
                              setUnifiedMediaUrls(updated);
                            }
                          }}
                        >
                          <CloseOutlined className="text-sm" />
                        </div>
                      </Tooltip>
                   </div>
                   <span className="text-[10px] text-white/80 font-bold uppercase tracking-wider">Actions</span>
                </div>
              </div>
            ))}

            {!pdfFile && (
              <div 
                onClick={() => document.getElementById(`file-input-${targetId}`)?.click()}
                className="w-32 h-32 border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors group"
              >
                 {isVideoOnly ? <VideoCameraOutlined className="text-xl text-gray-400 mb-2 group-hover:scale-110 transition-transform" /> : <PictureOutlined className="text-xl text-gray-400 mb-2 group-hover:scale-110 transition-transform" />}
                 <span className="text-xs text-gray-500 text-center px-2">
                   {isVideoOnly ? 'Add Video' : 'Add Media'}
                 </span>
                 {isVideoOnly && <span className="text-[9px] text-gray-400 mt-1 uppercase font-bold tracking-tighter">Video Required</span>}
              </div>
            )}

            {pdfFile && (
              <div className="relative w-64 h-32 rounded-xl bg-gray-50 border border-red-100 p-4 flex flex-col justify-center gap-1 group">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                    <FilePdfOutlined className="text-red-500 text-xl" />
                  </div>
                  <div className="overflow-hidden flex-1">
                    <div className="text-sm font-bold text-gray-800 truncate">{pdfFile.name}</div>
                    <div className="text-[10px] text-gray-400 uppercase font-bold">{pdfFile.size} • PDF Document</div>
                  </div>
                </div>
                <div 
                  className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center cursor-pointer shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => setPdfFile(null)}
                >
                  <CloseOutlined className="text-xs" />
                </div>
              </div>
            )}
          </div>
      </div>
    );
  };

  const renderPlatformPreview = (overrideId?: string) => {
    const targetId = overrideId || activePreview;
    const activeChannelObj = channels.find(c => c.id === targetId);
    const textContent = isCustomizing ? channelTexts[targetId] : unifiedText;
    const currentMedia = isCustomizing ? (mediaUrls[targetId] || []) : unifiedMediaUrls;
    const hasText = !!textContent;
    const displayHtml = hasText ? textContent : <span className="text-gray-400">See your post's preview here</span>;

    if (activeChannelObj?.platform === 'linkedin' || activeChannelObj?.platform === 'facebook') {
      const isFb = activeChannelObj?.platform === 'facebook';

      // Facebook Story Preview
      if (isFb && instagramType === 'story') {
        const mediaToDisplay = currentMedia[activeMediaIndexes[targetId] || 0];
        return (
          <div className="w-[300px] aspect-[9/16] bg-gray-200 rounded-xl shadow-sm border border-gray-200 relative overflow-hidden flex flex-col mx-auto mb-8">
            {mediaToDisplay ? (
              <img src={mediaToDisplay} className="absolute inset-0 w-full h-full object-cover" alt="story media" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-gray-400">Facebook Story Preview</div>
            )}
            <div className="absolute top-0 left-0 right-0 p-4 flex items-center gap-2 z-10">
              <div className="flex-1 h-0.5 bg-white/40 rounded-full overflow-hidden"><div className="w-1/3 h-full bg-white"></div></div>
            </div>
            <div className="absolute top-6 left-4 flex items-center gap-2 z-10">
              <Avatar size={32} src={activeChannelObj?.profilePic || undefined} icon={<UserOutlined />} className="border border-white/20" />
              <span className="text-white font-bold text-xs shadow-sm">{activeChannelObj?.name || 'Facebook Page'}</span>
              <span className="text-white/60 text-[10px]">Just now</span>
            </div>
            <div className="absolute bottom-4 left-4 right-4 flex items-center gap-4 z-10">
              <div className="flex-1 h-10 rounded-full border border-white/40 bg-black/20 flex items-center px-4 text-white text-xs">Send message...</div>
              <HeartOutlined className="text-white text-2xl" />
              <SendOutlined className="text-white text-2xl" />
            </div>

            {/* Story Text Overlay */}
            {storyOverlayText && (
               <div className="absolute top-[40%] left-1/2 -translate-x-1/2 z-20 w-[80%] text-center">
                  <div className="text-white font-bold text-2xl drop-shadow-lg leading-tight">
                    {storyOverlayText}
                  </div>
               </div>
            )}

            {/* Story Link Sticker */}
            {storyLink && (
               <div className="absolute top-[60%] left-1/2 -translate-x-1/2 z-20">
                  <div className="bg-white/95 backdrop-blur-sm px-5 py-2.5 rounded-2xl flex items-center gap-2 shadow-xl border border-white animate-bounce-subtle">
                     <div className="w-6 h-6 rounded-full bg-blue-50 flex items-center justify-center">
                        <LinkOutlined className="text-blue-500 text-[10px]" />
                     </div>
                     <span className="text-blue-600 font-black text-sm tracking-wider uppercase">LINK</span>
                  </div>
               </div>
            )}
          </div>
        );
      }

      // Facebook Reel Preview
      if (isFb && instagramType === 'reel') {
        return (
          <div className="w-[300px] aspect-[9/16] bg-gray-900 rounded-xl shadow-sm border border-gray-200 relative overflow-hidden flex flex-col mx-auto mb-8">
             {/* Header */}
             <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-10 bg-gradient-to-b from-black/50 to-transparent">
               <Text className="text-white font-bold text-lg">Facebook Reels</Text>
               <CameraOutlined className="text-white text-xl" />
             </div>
             
             {/* Media Placeholder */}
             <div className="flex-1 bg-gray-800 flex items-center justify-center text-gray-500 relative">
               {currentMedia[activeMediaIndexes[targetId] || 0] ? (
                 <img src={currentMedia[activeMediaIndexes[targetId] || 0]} className="absolute inset-0 w-full h-full object-cover" alt="reel media" />
               ) : (
                 <span>No media attached</span>
               )}
               
               {/* Reel Text Overlay */}
               {reelOverlayText && (
                 <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-[80%]">
                   <div className="text-white text-center font-bold text-xl drop-shadow-md">
                     {reelOverlayText}
                   </div>
                 </div>
               )}
             </div>

             {/* Overlays */}
             <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-end">
                <div className="flex-1 mr-12 text-white">
                   <div className="flex items-center gap-2 mb-2">
                      <Avatar size={32} src={activeChannelObj?.profilePic || undefined} icon={<UserOutlined />} />
                      <span className="font-semibold text-sm">{activeChannelObj?.name || 'Facebook Page'}</span>
                      <Button size="small" className="bg-transparent border-white text-white text-[10px] h-6 rounded-md">Follow</Button>
                   </div>
                   <div className="text-sm line-clamp-2">
                     {displayHtml}
                   </div>
                </div>
             </div>
             
             {/* Right Column Icons */}
             <div className="absolute bottom-4 right-4 flex flex-col items-center gap-4 text-white">
                <div className="flex flex-col items-center gap-1"><LikeOutlined className="text-2xl" /> <span className="text-xs">0</span></div>
                <div className="flex flex-col items-center gap-1"><MessageOutlined className="text-2xl" /> <span className="text-xs">0</span></div>
                <div className="flex flex-col items-center gap-1"><SendOutlined className="text-xl" /></div>
                <div className="flex flex-col items-center gap-1"><EllipsisOutlined className="text-2xl" /></div>
             </div>
          </div>
        );
      }

      return (
        <div className="w-full bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-4">
           <div className="flex items-center gap-3 mb-3">
              <Avatar size={48} src={activeChannelObj?.profilePic || undefined} className="bg-gray-100 text-gray-400 border border-gray-100" icon={<UserOutlined />} />
              <div>
                <div className="font-bold text-[15px] leading-tight text-gray-900">{activeChannelObj?.name || (isFb ? 'Facebook Page' : 'LinkedIn User')}</div>
                <div className="text-xs text-gray-500">{isFb ? 'Facebook Page' : 'LinkedIn Member • 1st'}</div>
                <div className="text-xs text-gray-400 flex items-center gap-1">{isFb ? 'Just now' : '1h'} • <GlobalOutlined className="text-[10px]" /></div>
              </div>
              <div className="ml-auto"><EllipsisOutlined className="text-xl text-gray-500" /></div>
           </div>
           <div className="text-sm text-gray-800 whitespace-pre-wrap mb-3">
              {displayHtml}
           </div>
           {currentMedia.length > 0 ? (
             <div className="relative w-full bg-black flex items-center justify-center border border-gray-100 group">
               <img 
                 src={currentMedia[activeMediaIndexes[targetId] || 0]} 
                 className="max-h-[400px] w-full object-contain" 
                 alt="post media" 
               />
               
               {currentMedia.length > 1 && (
                 <>
                   <div className="absolute top-4 right-4 bg-black/60 text-white px-2 py-1 rounded text-[10px] font-bold z-10">
                     { (activeMediaIndexes[targetId] || 0) + 1 } / { currentMedia.length }
                   </div>
                   <div 
                     className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 flex items-center justify-center cursor-pointer shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                     onClick={() => {
                       const cur = activeMediaIndexes[targetId] || 0;
                       const next = cur > 0 ? cur - 1 : currentMedia.length - 1;
                       setActiveMediaIndexes({...activeMediaIndexes, [targetId]: next});
                     }}
                   >
                     <ArrowRightOutlined className="rotate-180 text-gray-800" />
                   </div>
                   <div 
                     className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 flex items-center justify-center cursor-pointer shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                     onClick={() => {
                       const cur = activeMediaIndexes[targetId] || 0;
                       const next = cur < currentMedia.length - 1 ? cur + 1 : 0;
                       setActiveMediaIndexes({...activeMediaIndexes, [targetId]: next});
                     }}
                   >
                     <ArrowRightOutlined className="text-gray-800" />
                   </div>
                 </>
               )}
             </div>
           ) : (
             <div className="w-full aspect-[4/5] bg-[#F3F4F6] flex items-center justify-center text-gray-400 border border-gray-100">
               No media attached
             </div>
           )}
           <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-100 text-gray-500 font-medium text-xs">
              <div className="flex items-center gap-1 cursor-pointer"><LikeOutlined className="text-lg" /> Like</div>
              <div className="flex items-center gap-1 cursor-pointer"><MessageOutlined className="text-lg" /> Comment</div>
              <div className="flex items-center gap-1 cursor-pointer"><RetweetOutlined className="text-lg" /> Repost</div>
              <div className="flex items-center gap-1 cursor-pointer"><SendOutlined className="text-lg" /> Send</div>
           </div>

           {/* LinkedIn First Comment (Bottom) */}
           {linkedinFirstComment && (
              <div className="mt-3 p-3 bg-gray-50 rounded-lg flex gap-2 animate-in fade-in slide-in-from-top-1 duration-300">
                <Avatar size={24} icon={<UserOutlined />} className="bg-gray-200" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="text-[11px] font-bold text-gray-900">Alex Rivera</span>
                    <span className="text-[10px] text-gray-400 font-medium">Author</span>
                  </div>
                  <div className="text-[11px] text-gray-700 leading-normal line-clamp-3">
                    {linkedinFirstComment}
                  </div>
                </div>
              </div>
            )}
        </div>
      );
    }

    if (activeChannelObj?.platform === 'instagram') {
      if (instagramType === 'post') {
        return (
          <div className="w-full bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-8">
             <div className="p-3 flex items-center gap-2 border-b border-gray-50">
               <Avatar size="small" icon={<UserOutlined />} className="bg-gray-100 text-gray-400" />
               <span className="font-bold text-sm">alex_creative</span>
               <EllipsisOutlined className="ml-auto text-lg" />
             </div>
             {currentMedia.length > 0 ? (
               <div className="w-full aspect-square bg-black flex items-center justify-center relative group">
                 <img 
                   src={currentMedia[activeMediaIndexes[targetId] || 0]} 
                   className="w-full h-full object-cover" 
                   alt="instagram post" 
                 />
                 
                 {currentMedia.length > 1 && (
                   <>
                     <div className="absolute top-3 right-3 bg-black/60 text-white px-2 py-1 rounded-full text-[10px] font-bold z-10">
                        { (activeMediaIndexes[targetId] || 0) + 1 } / { currentMedia.length }
                     </div>
                     <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-1.5 z-10">
                        {currentMedia.map((_, i) => (
                          <div 
                            key={i} 
                            className={`w-1.5 h-1.5 rounded-full transition-all ${ (activeMediaIndexes[targetId] || 0) === i ? 'bg-blue-500 scale-125' : 'bg-white/60'}`} 
                          />
                        ))}
                     </div>
                     <div 
                        className="absolute left-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white/60 flex items-center justify-center cursor-pointer shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => {
                          const cur = activeMediaIndexes[targetId] || 0;
                          const next = cur > 0 ? cur - 1 : currentMedia.length - 1;
                          setActiveMediaIndexes({...activeMediaIndexes, [targetId]: next});
                        }}
                      >
                        <ArrowRightOutlined className="rotate-180 text-[10px] text-gray-800" />
                      </div>
                      <div 
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white/60 flex items-center justify-center cursor-pointer shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => {
                          const cur = activeMediaIndexes[targetId] || 0;
                          const next = cur < currentMedia.length - 1 ? cur + 1 : 0;
                          setActiveMediaIndexes({...activeMediaIndexes, [targetId]: next});
                        }}
                      >
                        <ArrowRightOutlined className="text-[10px] text-gray-800" />
                      </div>
                   </>
                 )}
               </div>
             ) : (
               <div className="w-full aspect-square bg-gray-50 flex flex-col items-center justify-center text-gray-300">
                 <PictureOutlined className="text-4xl mb-2" />
                 <span className="text-xs">No media attached</span>
               </div>
             )}
            <div className="p-3 flex gap-4 text-2xl">
              <HeartOutlined /> <MessageOutlined /> <SendOutlined /> <PushpinOutlined className="ml-auto" />
            </div>
            <div className="px-3 pb-4">
              <div className="font-bold text-sm mb-1">0 likes</div>
              <div className="text-sm">
                <span className="font-bold mr-2">alex_creative</span>
                {displayHtml}
              </div>
              {instagramFirstComment && (
                <div className="mt-2 text-sm flex gap-2">
                  <span className="font-bold">alex_creative</span>
                  <span>{instagramFirstComment}</span>
                </div>
              )}
            </div>
          </div>
        );
      }

      if (instagramType === 'story') {
        const mediaToDisplay = currentMedia[activeMediaIndexes[targetId] || 0];
        return (
          <div className="w-[300px] aspect-[9/16] bg-gray-200 rounded-xl shadow-sm border border-gray-200 relative overflow-hidden flex flex-col mx-auto mb-8">
            {mediaToDisplay ? (
              <img src={mediaToDisplay} className="absolute inset-0 w-full h-full object-cover" alt="story media" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-gray-400">Story Preview</div>
            )}
            <div className="absolute top-0 left-0 right-0 p-4 flex items-center gap-2 z-10">
              <div className="flex-1 h-0.5 bg-white/40 rounded-full overflow-hidden"><div className="w-1/3 h-full bg-white"></div></div>
            </div>
            <div className="absolute top-6 left-4 flex items-center gap-2 z-10">
              <Avatar size={32} icon={<UserOutlined />} className="border border-white/20" />
              <span className="text-white font-bold text-xs shadow-sm">alex_creative</span>
              <span className="text-white/60 text-[10px]">1h</span>
            </div>
            <div className="absolute bottom-4 left-4 right-4 flex items-center gap-4 z-10">
              <div className="flex-1 h-10 rounded-full border border-white/40 bg-black/20 flex items-center px-4 text-white text-xs">Send message...</div>
              <HeartOutlined className="text-white text-2xl" />
              <SendOutlined className="text-white text-2xl" />
            </div>

            {/* Story Text Overlay */}
            {storyOverlayText && (
               <div className="absolute top-[40%] left-1/2 -translate-x-1/2 z-20 w-[80%] text-center">
                  <div className="text-white font-bold text-2xl drop-shadow-lg leading-tight">
                    {storyOverlayText}
                  </div>
               </div>
            )}

            {/* Story Link Sticker */}
            {storyLink && (
               <div className="absolute top-[60%] left-1/2 -translate-x-1/2 z-20">
                  <div className="bg-white/95 backdrop-blur-sm px-5 py-2.5 rounded-2xl flex items-center gap-2 shadow-xl border border-white animate-bounce-subtle">
                     <div className="w-6 h-6 rounded-full bg-blue-50 flex items-center justify-center">
                        <LinkOutlined className="text-blue-500 text-[10px]" />
                     </div>
                     <span className="text-blue-600 font-black text-sm tracking-wider uppercase">LINK</span>
                  </div>
               </div>
            )}
          </div>
        );
      }

      return (
        <div className="w-[300px] aspect-[9/16] bg-gray-900 rounded-xl shadow-sm border border-gray-200 relative overflow-hidden flex flex-col mx-auto mb-8">
           {/* Header */}
           <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-10 bg-gradient-to-b from-black/50 to-transparent">
             <Text className="text-white font-bold text-lg">Reels</Text>
             <CameraOutlined className="text-white text-xl" />
           </div>
           
           {/* Media Placeholder */}
           <div className="flex-1 bg-gray-800 flex items-center justify-center text-gray-500 relative">
             {currentMedia[activeMediaIndexes[targetId] || 0] ? (
               <img src={currentMedia[activeMediaIndexes[targetId] || 0]} className="absolute inset-0 w-full h-full object-cover" alt="reel media" />
             ) : (
               <span>No media attached</span>
             )}
             
             {/* Reel Text Overlay (Simplified) */}
             {reelOverlayText && (
               <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-[80%]">
                 <div className="text-white text-center font-bold text-xl drop-shadow-md">
                   {reelOverlayText}
                 </div>
               </div>
             )}
           </div>

           {/* Overlays */}
           <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-end">
              <div className="flex-1 mr-12 text-white">
                 <div className="flex items-center gap-2 mb-2">
                    <Avatar size={32} icon={<UserOutlined />} />
                    <span className="font-semibold text-sm">alex_creative</span>
                    <Button size="small" className="bg-transparent border-white text-white text-[10px] h-6 rounded-md">Follow</Button>
                 </div>
                 <div className="text-sm line-clamp-2">
                   {displayHtml}
                 </div>
              </div>
           </div>
           
           {/* Right Column Icons */}
           <div className="absolute bottom-4 right-4 flex flex-col items-center gap-4 text-white">
              <div className="flex flex-col items-center gap-1"><HeartOutlined className="text-2xl" /> <span className="text-xs">0</span></div>
              <div className="flex flex-col items-center gap-1"><MessageOutlined className="text-2xl" /> <span className="text-xs">0</span></div>
              <div className="flex flex-col items-center gap-1"><SendOutlined className="text-xl" /></div>
              <div className="flex flex-col items-center gap-1"><EllipsisOutlined className="text-2xl" /></div>
              <div className="w-8 h-8 rounded-md border border-white mt-2 flex items-center justify-center overflow-hidden">
                 <img src="/Logo.png" alt="audio" className="w-full h-full object-cover" />
              </div>
           </div>
        </div>
      );
    }

    if (activeChannelObj?.platform === 'youtube') {
      return (
        <div className="w-[300px] aspect-[9/16] bg-gray-900 rounded-xl shadow-sm border border-gray-200 relative overflow-hidden flex flex-col mx-auto mb-4">
           {/* Header */}
           <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-10 bg-gradient-to-b from-black/50 to-transparent">
             <Text className="text-white font-bold text-lg">Shorts</Text>
             <SearchOutlined className="text-white text-xl" />
           </div>

           {/* Media Placeholder */}
           <div className="flex-1 bg-gray-800 flex items-center justify-center text-gray-500 relative">
             {currentMedia[activeMediaIndexes[targetId] || 0] ? (
               <img src={currentMedia[activeMediaIndexes[targetId] || 0]} className="absolute inset-0 w-full h-full object-cover" alt="shorts media" />
             ) : (
               <span>No media attached</span>
             )}
           </div>

           {/* Overlays */}
           <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-end">
              <div className="flex-1 mr-12 text-white">
                 <div className="flex items-center gap-2 mb-2">
                    <Avatar size={32} icon={<UserOutlined />} />
                    <span className="font-semibold text-sm">@AlexRivera</span>
                 </div>
                 <div className="text-sm line-clamp-2 mb-2">
                   {displayHtml}
                 </div>
                 <div className="flex items-center gap-2 bg-white/20 rounded-full px-3 py-1 w-max">
                   <YoutubeIcon className="text-white w-[1.2em] h-[1.2em]" /> <span className="text-xs font-medium">Subscribe</span>
                 </div>
              </div>
           </div>

           {/* Right Column Icons */}
           <div className="absolute bottom-4 right-4 flex flex-col items-center gap-5 text-white">
              <div className="flex flex-col items-center gap-1"><LikeOutlined className="text-2xl" /> <span className="text-xs">Like</span></div>
              <div className="flex flex-col items-center gap-1"><DislikeOutlined className="text-2xl" /> <span className="text-xs">Dislike</span></div>
              <div className="flex flex-col items-center gap-1"><MessageOutlined className="text-2xl" /> <span className="text-xs">0</span></div>
              <div className="flex flex-col items-center gap-1"><ShareAltOutlined className="text-2xl" /> <span className="text-xs">Share</span></div>
              <div className="w-8 h-8 rounded-md bg-gray-700 mt-2 flex items-center justify-center overflow-hidden">
              </div>
           </div>
        </div>
      );
    }

    if (activeChannelObj?.platform === 'google') {
      return (
        <div className="w-full bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-4 font-sans">
           <div className="flex items-center gap-3 mb-3">
              <Avatar size={40} src={activeChannelObj?.profilePic || undefined} className="bg-blue-100 text-blue-600 border border-blue-50" icon={<UserOutlined />} />
              <div>
                <div className="font-bold text-[14px] leading-tight text-gray-900">{activeChannelObj?.name || 'Google Business User'}</div>
                <div className="text-xs text-gray-500">{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>
              </div>
              <div className="ml-auto"><GoogleIcon className="w-5 h-5 text-gray-800" /></div>
           </div>
           
           {googlePostType === 'EVENT' && (
              <div className="bg-blue-50 border border-blue-100 text-blue-800 px-3 py-2.5 rounded-xl mb-3 text-sm font-semibold">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xl">📅</span> {googleEventTitle || 'Event Title'}
                </div>
                {(googleEventStartDate || googleEventEndDate) && (
                  <div className="text-[11px] text-gray-500 font-normal mt-1 bg-white/70 px-2 py-1 rounded-lg border border-blue-50/50 flex flex-wrap gap-x-2">
                    {googleEventStartDate && (
                      <span><strong>Starts:</strong> {googleEventStartDate} {googleEventStartTime}</span>
                    )}
                    {googleEventEndDate && (
                      <span><strong>Ends:</strong> {googleEventEndDate} {googleEventEndTime}</span>
                    )}
                  </div>
                )}
              </div>
            )}
            {googlePostType === 'OFFER' && (
              <div className="bg-green-50 border border-green-200 px-3 py-2.5 rounded-xl mb-3">
                 <div className="text-green-800 text-sm font-bold flex items-center gap-2"><span className="text-xl">🏷️</span> Special Offer</div>
                 {googleOfferCoupon && <div className="mt-1.5 text-xs text-gray-700"><span className="font-semibold text-gray-500">Code:</span> <span className="bg-white px-2 py-0.5 rounded border border-gray-200 font-mono text-[11px]">{googleOfferCoupon}</span></div>}
                 {(googleOfferStartDate || googleOfferEndDate) && (
                   <div className="text-[10px] text-gray-500 font-normal mt-1.5 bg-white/70 px-2 py-1 rounded-lg border border-green-50/50 flex flex-wrap gap-x-2">
                     {googleOfferStartDate && (
                       <span><strong>Valid From:</strong> {googleOfferStartDate} {googleOfferStartTime}</span>
                     )}
                     {googleOfferEndDate && (
                       <span><strong>Until:</strong> {googleOfferEndDate} {googleOfferEndTime}</span>
                     )}
                   </div>
                 )}
              </div>
            )}

            {/* Media */}
            {currentMedia.length > 0 && (
              <div className="relative w-full aspect-video bg-gray-100 mb-3 rounded-lg overflow-hidden border border-gray-100 group">
                <img 
                  src={currentMedia[activeMediaIndexes[targetId] || 0]} 
                  className="w-full h-full object-cover" 
                  alt="post media" 
                />
                {currentMedia.length > 1 && (
                  <div className="absolute bottom-2 right-2 bg-black/60 text-white px-2 py-1 rounded text-[10px] font-bold z-10">
                    { (activeMediaIndexes[targetId] || 0) + 1 } / { currentMedia.length }
                  </div>
                )}
              </div>
            )}

            {/* Text */}
            <div className="text-sm text-gray-800 whitespace-pre-wrap mb-3 leading-relaxed">
               {displayHtml}
            </div>

            {/* Offer Terms */}
            {googlePostType === 'OFFER' && googleOfferTerms && (
              <div className="text-[10px] text-gray-500 mt-2 pt-2 border-t border-gray-100">
                <span className="font-bold">Terms:</span> {googleOfferTerms}
              </div>
            )}

            {googleCtaType !== 'ACTION_TYPE_UNSPECIFIED' && (
              <div className="flex justify-between items-center mt-4 pt-3 border-t border-gray-100">
                 <Button type="primary" ghost className="rounded-full px-6 font-medium text-blue-600 border-blue-600">
                   {googleCtaType === 'BOOK' ? 'Book' :
                    googleCtaType === 'ORDER' ? 'Order Online' :
                    googleCtaType === 'SHOP' ? 'Shop' :
                    googleCtaType === 'SIGN_UP' ? 'Sign Up' :
                    googleCtaType === 'BUY' ? 'Buy' :
                    googleCtaType === 'LEARN_MORE' ? 'Learn More' :
                    googlePostType === 'OFFER' ? 'Redeem Offer' : 'Learn More'}
                 </Button>
              </div>
            )}
        </div>
      );
    }

    return null;
  };

  return (
    <div className={`fixed inset-0 z-50 bg-gray-900/60 flex items-center justify-center backdrop-blur-sm transition-all duration-300 ${isFullScreen ? 'p-0' : 'p-4'}`}>
      <div className={`w-full bg-white shadow-2xl flex flex-col overflow-hidden transition-all duration-300 ${
        isFullScreen 
          ? 'max-w-none h-screen rounded-none' 
          : 'max-w-7xl h-[88vh] rounded-2xl'
      }`}>
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-4">
             <Title level={5} className="!mb-0 !font-semibold">Create Post</Title>
             <Popover
               placement="bottomLeft"
               trigger="click"
               content={renderTagSelector()}
             >
               <Button 
                 icon={<TagOutlined />} 
                 size="small" 
                 className={`rounded-md border-gray-200 transition-all ${selectedTags.length > 0 ? 'bg-[#E6F4EA] text-[#1E8E3E] border-[#A3E6A1]' : 'text-gray-600'}`}
               >
                 {selectedTags.length > 0 ? `${selectedTags.length} Tags` : 'Tags'} <DownOutlined className="text-[10px]" />
               </Button>
             </Popover>
          </div>
          <div className="flex items-center gap-4">
             <Button 
                type="text" 
                icon={<FileTextOutlined />} 
                className={`font-medium transition-colors ${isTemplatesOpen ? 'text-[#1E8E3E] bg-[#E6F4EA]' : 'text-gray-600'}`}
                onClick={() => {
                  const newState = !isTemplatesOpen;
                  setIsTemplatesOpen(newState);
                  if (newState) {
                    setIsAIOpen(false);
                    setShowPreview(true);
                  }
                }}
              >
                Templates
              </Button>
              <Button 
                type="text" 
                icon={<FormatPainterOutlined />} 
                className={`font-medium transition-colors ${isAIOpen ? 'text-[#1E8E3E] bg-[#E6F4EA]' : 'text-gray-600'}`}
                onClick={() => {
                  const newState = !isAIOpen;
                  setIsAIOpen(newState);
                  if (newState) {
                    setIsTemplatesOpen(false);
                    setShowPreview(true);
                  }
                }}
              >
                AI Assistant
              </Button>
              <Button 
                className={`border-none font-medium rounded-md px-4 flex items-center gap-2 ${showPreview && !isTemplatesOpen && !isAIOpen ? 'bg-[#E6F4EA] text-[#1E8E3E] hover:bg-[#D4EED9]' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`} 
                icon={<EyeOutlined />}
                onClick={() => {
                  setShowPreview(!showPreview);
                  setIsTemplatesOpen(false);
                  setIsAIOpen(false);
                }}
              >
                Preview
              </Button>
              <div className="w-px h-6 bg-gray-200 mx-2"></div>
              <Button 
                type="text" 
                icon={<ExpandAltOutlined />} 
                className={`transition-colors ${isFullScreen ? 'text-[#1E8E3E]' : 'text-gray-500'}`} 
                onClick={() => setIsFullScreen(!isFullScreen)}
              />
              <Button type="text" icon={<CloseOutlined />} className="text-gray-500 hover:text-gray-900 hover:bg-gray-100" onClick={handleClose} />
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 overflow-hidden relative">
          {/* Left Column (Composer) */}
          <div className="flex-1 flex flex-col bg-white overflow-hidden border-r border-gray-100">
            {/* Avatars Header - Fixed - Hide if single channel mode */}
            {!isSingleChannelMode && (
              <div className="flex gap-3 px-6 py-4 border-b border-gray-100 bg-white shadow-sm z-10 items-center justify-between">
                {channels.length > 0 ? (
                  channels.map(channel => {
                    const isSelected = selectedChannels.includes(channel.id);
                    return (
                      <div key={channel.id} onClick={() => toggleChannel(channel.id)} className="relative cursor-pointer transition-transform hover:scale-105">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center border-2 ${isSelected ? '' : 'opacity-40 grayscale border-gray-200'}`} style={{ borderColor: isSelected ? channel.avatarBorder : '' }}>
                            <Avatar size={40} icon={<UserOutlined />} className="bg-gray-200 text-gray-500" />
                        </div>
                        <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center text-[10px] transition-colors ${isSelected ? 'text-white' : 'text-gray-400'}`} style={{ backgroundColor: isSelected ? channel.color : '#E5E7EB' }}>
                          {channel.icon}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <span className="text-sm text-gray-400 font-medium">
                    No active channels found. Please connect a social channel from your dashboard first.
                  </span>
                )}
              </div>
            )}
 
            {/* Scrollable Editors Area */}
            <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-[#F9FAFB]/30">

            {/* Editors Area */}

              {isCustomizing ? (
                <div className="flex flex-col gap-6">
                {selectedChannels.map(id => {
                  const channel = channels.find(c => c.id === id);
                  const isFocused = activePreview === id;
                  return (
                    <div 
                      key={id} 
                      onFocus={() => setActivePreview(id)}
                      onClick={() => setActivePreview(id)}
                      className={`border rounded-xl flex flex-col bg-white overflow-hidden transition-all ${isFocused ? 'border-[#282828] shadow-[0_0_0_2px_rgba(40,40,40,0.05)]' : 'border-gray-200 hover:border-gray-300'}`}
                    >
                       <div className="bg-gray-50 px-4 py-2 border-b border-gray-100 flex items-center gap-2">
                         <div style={{ color: channel?.color }}>{channel?.icon}</div>
                         <Text className="font-medium text-sm text-gray-700">{channel?.name}</Text>
                       </div>
                       <TextArea 
                         value={channelTexts[id] || ''}
                         onChange={e => setChannelTexts({...channelTexts, [id]: e.target.value})}
                         placeholder="Start writing or get inspired with Templates"
                         bordered={false}
                         className="text-base resize-none flex-1 !shadow-none p-4"
                         style={{ minHeight: '120px' }}
                       />
                       {renderUploadBox(id)}
                       {renderEditorToolbar(channel?.platform)}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="border border-gray-200 rounded-xl flex-1 flex flex-col bg-white overflow-hidden group focus-within:border-[#282828] transition-colors">
                 <TextArea 
                   value={unifiedText}
                   onChange={e => setUnifiedText(e.target.value)}
                   placeholder="Start writing or get inspired with Templates"
                   bordered={false}
                   className="text-base resize-none flex-1 !shadow-none p-4"
                 />
                 {renderUploadBox()}
                 {renderEditorToolbar()}
              </div>
            )}
            </div>
          </div>

          {/* Right Column (Preview OR Templates OR AI) */}
          {showPreview && (
            <div className="w-[450px] bg-[#F9FAFB] border-l border-gray-100 flex flex-col transition-all duration-300">
              {isTemplatesOpen ? (
                // Templates View (Existing logic)
                <div className="flex flex-col h-full bg-white">
                  <div className="p-6 border-b border-gray-50 flex flex-col gap-4">
                    <div className="flex justify-between items-center">
                      <Title level={5} className="!mb-0">Content Templates</Title>
                      <Button type="text" size="small" icon={<CloseOutlined />} onClick={() => setIsTemplatesOpen(false)} />
                    </div>
                    <Input 
                      placeholder="Search templates..." 
                      prefix={<SearchOutlined className="text-gray-400" />}
                      className="rounded-xl border-gray-200 h-10 shadow-sm"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                    />
                    <div className="flex flex-wrap gap-2">
                      {TEMPLATE_CATEGORIES.map(cat => (
                        <div
                          key={cat}
                          onClick={() => setActiveCategory(cat)}
                          className={`px-4 py-1.5 rounded-full border cursor-pointer text-xs font-semibold transition-all ${
                            activeCategory === cat 
                              ? 'bg-[#282828] text-white border-[#282828] shadow-sm' 
                              : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400'
                          }`}
                        >
                          {cat}
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-[#F9FAFB] flex flex-col gap-4">
                    {MOCK_TEMPLATES.filter(t => {
                      const matchesCat = activeCategory === 'All' || t.tags.some(tag => tag.toLowerCase().includes(activeCategory.toLowerCase()));
                      const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) || t.text.toLowerCase().includes(searchQuery.toLowerCase());
                      return matchesCat && matchesSearch;
                    }).map(template => (
                      <div 
                        key={template.id}
                        onClick={() => {
                          if (isCustomizing) {
                            setChannelTexts({ ...channelTexts, [activePreview]: template.text });
                          } else {
                            setUnifiedText(template.text);
                          }
                        }}
                        className="group bg-white border border-gray-100 rounded-2xl p-5 cursor-pointer hover:border-[#A3E6A1] hover:shadow-md transition-all animate-in fade-in"
                      >
                        <Text strong className="text-[15px] block mb-2 group-hover:text-[#282828]">{template.title}</Text>
                        <Text className="text-sm text-gray-500 leading-relaxed italic line-clamp-4">{template.text}</Text>
                        <div className="flex gap-3 mt-4">
                          {template.tags.map(tag => (
                            <span key={tag} className="text-[11px] font-bold text-gray-300 uppercase tracking-wider">{tag}</span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : isAIOpen ? (
                // AI Assistant View
                <div className="flex flex-col h-full bg-white">
                  <div className="p-6 border-b border-gray-50 flex flex-col gap-4">
                    <div className="flex justify-between items-center">
                      <Title level={5} className="!mb-0 flex items-center gap-2">
                        AI Creative Suite 🪄
                      </Title>
                      <Button type="text" size="small" icon={<CloseOutlined />} onClick={() => setIsAIOpen(false)} />
                    </div>
                    <div className="bg-purple-50 p-4 rounded-xl border border-purple-100 mb-2">
                      <Text className="text-purple-700 text-sm">
                        Describe the image you want to create. We can also write your post copy and hashtags matching it!
                      </Text>
                    </div>
                    <TextArea 
                      placeholder="e.g. A futuristic office space with digital screens and neon lights, highly detailed, 3d render..."
                      className="rounded-xl border-gray-200 min-h-[100px] focus:border-purple-400"
                      value={aiPrompt}
                      onChange={e => setAiPrompt(e.target.value)}
                    />
                    <div className="flex items-center gap-2">
                      <Checkbox 
                        checked={generateTextOption} 
                        onChange={e => setGenerateTextOption(e.target.checked)}
                      >
                        Write matching post caption & hashtags
                      </Checkbox>
                    </div>
                    <Button 
                      className="ai-button-sparkle w-full h-10 rounded-xl font-bold text-gray-800 shadow-sm border-gray-200"
                      loading={isGenerating}
                      onClick={handleGenerateAI}
                    >
                      Generate Assets with AI
                    </Button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-6 bg-[#F9FAFB] custom-scrollbar">
                    {isGenerating ? (
                      <div className="flex flex-col items-center justify-center h-full text-center py-10">
                        <div className="text-3xl animate-bounce mb-4">🪄</div>
                        <Text strong className="text-purple-700 block">AI is working its magic...</Text>
                        <Text className="text-gray-400 text-xs mt-1">Generating your custom image & writing content (may take 5-10s)</Text>
                      </div>
                    ) : (aiGeneratedImage || aiGeneratedCaption) ? (
                      <div className="flex flex-col gap-6 animate-in zoom-in-95 duration-300">
                        
                        {/* Generated Image Card */}
                        {aiGeneratedImage && (
                          <div className="bg-white border border-gray-150 rounded-2xl overflow-hidden shadow-sm">
                            <div className="p-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
                              <Text strong className="text-gray-700 text-[13px]">AI-GENERATED IMAGE</Text>
                            </div>
                            <div className="p-4 flex flex-col gap-4">
                              <div className="relative aspect-video w-full rounded-lg overflow-hidden border border-gray-100 bg-gray-50 flex items-center justify-center">
                                <img 
                                  src={aiGeneratedImage} 
                                  alt="AI Generated" 
                                  className="object-cover w-full h-full"
                                  onError={(e) => {
                                    (e.target as any).src = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1024&auto=format&fit=crop';
                                  }}
                                />
                              </div>
                              <Button 
                                type="primary"
                                icon={<PlusOutlined />}
                                className="w-full bg-[#282828] hover:bg-[#404040] border-none rounded-xl h-10 font-bold"
                                onClick={handleUseAIImage}
                              >
                                Insert Image Into Post
                              </Button>
                            </div>
                          </div>
                        )}

                        {/* Generated Copy Card */}
                        {aiGeneratedCaption && (
                          <div className="bg-white border border-gray-150 rounded-2xl overflow-hidden shadow-sm">
                            <div className="p-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
                              <Text strong className="text-gray-700 text-[13px]">AI-WRITTEN CAPTION</Text>
                            </div>
                            <div className="p-4 flex flex-col gap-4">
                              <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-100">
                                <Text className="text-[14px] leading-relaxed text-gray-800 whitespace-pre-wrap">
                                  {aiGeneratedCaption}
                                </Text>
                                {aiGeneratedHashtags.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-gray-100">
                                    {aiGeneratedHashtags.map(tag => (
                                      <Tag key={tag} color="purple" className="m-0 rounded-md font-medium">
                                        {tag.startsWith('#') ? tag : `#${tag}`}
                                      </Tag>
                                    ))}
                                  </div>
                                )}
                              </div>
                              <Button 
                                type="primary"
                                icon={<FileTextOutlined />}
                                className="w-full bg-[#282828] hover:bg-[#404040] border-none rounded-xl h-10 font-bold"
                                onClick={handleUseAICaption}
                              >
                                Insert Copy Into Post
                              </Button>
                            </div>
                          </div>
                        )}

                        {/* Clear Options */}
                        <Button 
                          danger
                          className="rounded-xl h-10 font-medium"
                          onClick={() => {
                            setAiGeneratedImage('');
                            setAiGeneratedCaption('');
                            setAiGeneratedHashtags([]);
                            setAiPrompt('');
                          }}
                        >
                          Clear AI Creative Suite
                        </Button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-center opacity-40 py-20">
                         <div className="text-4xl mb-4">🪄</div>
                         <Text className="text-gray-500 font-medium">Describe your visual idea above to generate custom images and copies!</Text>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                // Post Preview (Existing logic)
                <>
                  <div className="p-6 pb-2 flex items-center gap-2 text-gray-700 font-medium">
                    Post Previews <InfoCircleOutlined className="text-gray-400" />
                  </div>
                  
                  <div className="flex-1 flex flex-col items-center p-6 overflow-y-auto no-scrollbar">
                    {(unifiedText.trim() || Object.values(channelTexts).some(t => t?.trim()) || unifiedMediaUrls.length > 0 || Object.values(mediaUrls).some(m => m?.length > 0)) ? (
                      isCustomizing ? (
                        renderPlatformPreview()
                      ) : (
                        // Render ALL selected channels in Unified mode
                        <div className="w-full flex flex-col gap-10">
                          {selectedChannels.map(id => {
                            const chan = channels.find(c => c.id === id);
                            return (
                              <div key={id} className="w-full">
                                <div className="text-[10px] font-bold text-gray-400 uppercase tracking-[2px] mb-4 text-center border-b border-gray-100 pb-2">
                                  {chan?.name} PREVIEW
                                </div>
                                {renderPlatformPreview(id)}
                              </div>
                            );
                          })}
                        </div>
                      )
                    ) : (
                      <div className="relative w-64 h-64 flex flex-col items-center justify-center mt-10">
                        <div className="absolute top-4 right-8 text-gray-300 text-2xl">✨</div>
                        <div className="absolute bottom-12 left-8 text-gray-300 text-xl">✨</div>
                        <div className="w-48 bg-gray-200 rounded-xl h-56 shadow-sm flex flex-col overflow-hidden opacity-50">
                           <div className="bg-gray-100 p-3 flex gap-2 items-center border-b border-gray-300/30">
                              <div className="w-6 h-6 rounded-full bg-gray-300"></div>
                              <div className="flex flex-col gap-1 flex-1">
                                 <div className="h-2 bg-gray-300 rounded w-20"></div>
                                 <div className="h-2 bg-gray-300 rounded w-12"></div>
                              </div>
                           </div>
                           <div className="flex-1 bg-gray-200"></div>
                        </div>
                        <Text className="mt-8 text-gray-500 font-medium">See your post's preview here</Text>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-100 p-4 px-6 flex justify-end items-center bg-white z-10 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.02)]">
           
           <div className="flex items-center gap-3">
              {scheduleMode === 'Schedule for specific date' && (
                <DatePicker 
                  showTime 
                  format="MMM D, YYYY h:mm A" 
                  className="rounded-md border-gray-200 shadow-sm"
                  placeholder="Select Date & Time"
                  value={scheduledDate}
                  onChange={(date) => setScheduledDate(date)}
                />
              )}
              <Dropdown menu={{ 
                items: [
                  { key: 'queue', label: 'Add Post to Queue', onClick: () => setScheduleMode('Add to Queue') },
                  { key: 'publish', label: 'Publish Now', onClick: () => setScheduleMode('Publish Now') },
                  { key: 'schedule', label: 'Schedule for specific date', onClick: () => setScheduleMode('Schedule for specific date') }
                ] 
              }} trigger={['click']} placement="topRight">
                <Button type="text" className="text-gray-700 font-medium flex items-center gap-2 hover:bg-gray-50">
                   <PushpinOutlined /> {scheduleMode} <DownOutlined className="text-[10px]" />
                </Button>
              </Dropdown>
              {(!isCustomizing && !isSingleChannelMode) ? (
                <Button 
                   type="primary" 
                   onClick={handleCustomizeClick}
                   className="bg-[#A3E6A1] hover:bg-[#8BD889] border-none text-gray-800 font-medium px-6 flex items-center gap-2 h-10 shadow-sm"
                >
                   Customize for each network <ArrowRightOutlined />
                </Button>
              ) : (
                <Button 
                   type="primary" 
                   className="bg-[#282828] hover:bg-[#404040] border-none text-white font-medium px-6 flex items-center gap-2 h-10 shadow-sm"
                   icon={<SendOutlined />}
                   onClick={() => {
                     const status = scheduleMode === 'Publish Now' ? 'sent' : 'queue';
                     handleSavePost(status);
                   }}
                >
                   {(() => {
                      if (scheduleMode === 'Publish Now') return 'Publish Now';
                      const action = (scheduleMode === 'Schedule for specific date' || scheduledAtParam) ? 'Schedule' : 'Add to Queue';
                      
                      if (isSingleChannelMode && selectedChannels.length > 0) {
                        const platform = channels.find(c => c.id === selectedChannels[0])?.platform;
                        if (platform === 'instagram') return `${action} ${instagramType.charAt(0).toUpperCase() + instagramType.slice(1)}`;
                        if (platform === 'youtube') return `${action} Short`;
                        return `${action} Post`;
                      }
                      
                      return scheduleMode === 'Set Date and Time' ? 'Add to Queue' : scheduleMode;
                    })()}
                </Button>
              )}
           </div>
        </div>
      </div>

      {/* Create Tag Modal */}
      <Modal
        title={<div className="text-lg font-bold">Create New Tag</div>}
        open={isTagModalOpen}
        onCancel={() => setIsTagModalOpen(false)}
        onOk={handleCreateTag}
        okText="Create Tag"
        okButtonProps={{ className: 'bg-[#282828] border-none' }}
        cancelButtonProps={{ className: 'rounded-lg' }}
        centered
        width={400}
      >
        <div className="py-4 flex flex-col gap-6">
          <div>
            <div className="text-sm font-medium text-gray-700 mb-2">Tag Name</div>
            <Input 
              placeholder="e.g. Promotion, Product, Launch" 
              value={newTagName}
              onChange={e => setNewTagName(e.target.value)}
              className="h-11 rounded-xl border-gray-200 focus:border-[#282828] shadow-sm"
              onPressEnter={handleCreateTag}
            />
          </div>
          <div>
            <div className="text-sm font-medium text-gray-700 mb-3">Select Color</div>
            <div className="flex flex-wrap gap-3">
              {['#5CBB7A', '#0A66C2', '#E1306C', '#FF0000', '#F9BF00', '#282828', '#7C3AED', '#EC4899'].map(color => (
                <div 
                  key={color}
                  onClick={() => setNewTagColor(color)}
                  className={`w-10 h-10 rounded-full cursor-pointer transition-all border-4 ${newTagColor === color ? 'border-gray-200 scale-110 shadow-md' : 'border-transparent hover:scale-105'}`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
          <div className="bg-gray-50 p-4 rounded-2xl flex items-center justify-between">
            <span className="text-xs text-gray-500">Preview:</span>
            <Tag color={newTagColor} className="px-4 py-1.5 rounded-full border-none font-medium">
              {newTagName || 'Tag Preview'}
            </Tag>
          </div>
        </div>
      </Modal>
      <MediaPickerModal
        isOpen={isMediaPickerOpen}
        onClose={() => setIsMediaPickerOpen(false)}
        onMediaSelected={handleMediaSelected}
        defaultTab={mediaPickerTab}
      />
    </div>
  );
}

export default function ComposePage() {
  return (
    <Suspense fallback={
      <div className="flex-1 flex items-center justify-center text-gray-400 flex-col gap-4 h-full">
        <span className="font-medium text-base">Loading Composer...</span>
      </div>
    }>
      <ComposeContent />
    </Suspense>
  );
}

// Add global styles to hide scrollbars but keep functionality
const globalStyles = `
  .no-scrollbar::-webkit-scrollbar {
    display: none;
  }
  .no-scrollbar {
    -ms-overflow-style: none;
    scrollbar-width: none;
  }
  *::-webkit-scrollbar {
    display: none;
  }
  * {
    -ms-overflow-style: none;
    scrollbar-width: none;
  }
`;

if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = globalStyles;
  document.head.appendChild(style);
}
