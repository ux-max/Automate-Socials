"use client";

export const dynamic = 'force-dynamic';

import { useState, useRef, useEffect, Suspense } from 'react';
import nextDynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { usePostStore, Post } from '@/store/postStore';
import { Typography, Button, Input, Checkbox, Avatar, Dropdown, DatePicker, Popover, Tooltip, message, Modal, Tag } from 'antd';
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
  EditOutlined
} from '@ant-design/icons';
import Link from 'next/link';
import { LinkedinIcon, InstagramIcon, YoutubeIcon } from '@/components/SocialIcons';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(customParseFormat);

const { Text, Title } = Typography;
const { TextArea } = Input;

const EmojiPicker = nextDynamic(() => import('emoji-picker-react'), { ssr: false });

const channels = [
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
  const isSingleChannelMode = !!channelIdParam;

  const [unifiedText, setUnifiedText] = useState('');
  const [channelTexts, setChannelTexts] = useState<Record<string, string>>({});
  const [selectedChannels, setSelectedChannels] = useState<string[]>(['1', '2', '3']);
  const [activePreview, setActivePreview] = useState('1');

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
  const [scheduledDate, setScheduledDate] = useState<any>(null);
  
  const router = useRouter();
  const postId = searchParams.get('postId');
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
        if (post.channels && post.channels.length > 0) {
          setActivePreview(post.channels[0]);
        }
      }
    }
  }, [postId, posts]);

  const handleSavePost = (status: 'queue' | 'draft' | 'sent') => {
    const hasText = unifiedText.trim() || Object.values(channelTexts).some(t => t?.trim());
    const hasMedia = unifiedMediaUrls.length > 0 || Object.values(mediaUrls).some(m => m?.length > 0);
    
    if (!hasText && !hasMedia) {
      message.warning('Please add some content or media first');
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

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (file.type.startsWith('video/')) {
        // For videos, just store a small placeholder - videos are too large
        resolve('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MDAiIGhlaWdodD0iMzAwIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjMwMCIgZmlsbD0iIzFhMWExYSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBkb21pbmFudC1iYXNlbGluZT0ibWlkZGxlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjZmZmIiBmb250LXNpemU9IjQwIj7ilrbvuI88L3RleHQ+PC9zdmc+');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX = 800;
          let w = img.width, h = img.height;
          if (w > MAX || h > MAX) {
            if (w > h) { h = Math.round(h * MAX / w); w = MAX; }
            else { w = Math.round(w * MAX / h); h = MAX; }
          }
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d')!;
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.6));
        };
        img.onerror = reject;
        img.src = reader.result as string;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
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

    // Compress images so they fit in localStorage
    const urls = await Promise.all(files.map(f => compressImage(f)));
    if (specificChannelId) {
      const currentUrls = mediaUrls[specificChannelId] || [];
      setMediaUrls({ ...mediaUrls, [specificChannelId]: [...currentUrls, ...urls] });
    } else {
      setUnifiedMediaUrls([...unifiedMediaUrls, ...urls]);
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
                onClick: () => message.info('Connecting to Canva...') 
              },
              { 
                key: 'unsplash', 
                label: 'Unsplash', 
                icon: <img src="https://unsplash.com/favicon.ico" className="w-4 h-4" alt="Unsplash" />, 
                onClick: () => message.info('Searching Unsplash...') 
              },
              { 
                key: 'gdrive', 
                label: 'Google Drive', 
                icon: <img src="https://ssl.gstatic.com/images/branding/product/1x/drive_2020q4_48dp.png" className="w-4 h-4" alt="Google Drive" />, 
                onClick: () => message.info('Opening Google Drive...') 
              },
              { 
                key: 'gphotos', 
                label: 'Google Photos', 
                icon: <img src="https://www.gstatic.com/images/branding/product/1x/photos_96dp.png" className="w-4 h-4" alt="Google Photos" />, 
                onClick: () => message.info('Opening Google Photos...') 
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

          {/* Instagram Format & Settings */}
          {(platform === 'instagram' || (!platform && isInstagramSelected)) && (
            <div className="flex items-center gap-3 border-l border-gray-200 pl-4 ml-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Instagram:</span>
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

    if (activeChannelObj?.platform === 'linkedin') {
      return (
        <div className="w-full bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-4">
           <div className="flex items-center gap-3 mb-3">
              <Avatar size={48} className="bg-gray-100 text-gray-400" icon={<UserOutlined />} />
              <div>
                <div className="font-bold text-[15px] leading-tight text-gray-900">Alex Rivera</div>
                <div className="text-xs text-gray-500">Business Coach • 1st</div>
                <div className="text-xs text-gray-400 flex items-center gap-1">1h • <GlobalOutlined className="text-[10px]" /></div>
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
              <div className="flex gap-3 px-6 py-4 border-b border-gray-100 bg-white shadow-sm z-10">
                {channels.map(channel => {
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
                })}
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
                        AI Assistant
                      </Title>
                      <Button type="text" size="small" icon={<CloseOutlined />} onClick={() => setIsAIOpen(false)} />
                    </div>
                    <div className="bg-purple-50 p-4 rounded-xl border border-purple-100 mb-2">
                      <Text className="text-purple-700 text-sm">
                        Tell me what you want to write about, and I'll help you craft the perfect post! ✨
                      </Text>
                    </div>
                    <TextArea 
                      placeholder="e.g. Write a professional post about our new AI features launch..."
                      className="rounded-xl border-gray-200 min-h-[120px] focus:border-purple-400"
                      value={aiPrompt}
                      onChange={e => setAiPrompt(e.target.value)}
                    />
                    <Button 
                      className="ai-button-sparkle w-full h-10 rounded-xl font-bold text-gray-800 shadow-sm border-gray-200"
                      loading={isGenerating}
                      onClick={() => {
                        setIsGenerating(true);
                        setTimeout(() => {
                          setAiResult(`🚀 Exciting times ahead! We've just integrated some powerful new AI features into our workflow.\n\nKey Highlights:\n✨ Seamless content generation\n✨ Smart templates library\n✨ Automated multi-channel publishing\n\nHow are you using AI in your business? Let's chat in the comments! #AI #Innovation #SocialMedia`);
                          setIsGenerating(false);
                        }, 1500);
                      }}
                    >
                      Generate Content
                    </Button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-6 bg-[#F9FAFB] custom-scrollbar">
                    {aiResult ? (
                      <div className="bg-white border-2 border-[#A3E6A1] rounded-2xl p-6 shadow-sm animate-in zoom-in-95 duration-300 relative">
                        <div className="absolute -top-3 -right-3 bg-[#A3E6A1] text-gray-800 text-[10px] font-bold px-2 py-1 rounded-md shadow-sm">AI SUGGESTION</div>
                        <Text className="text-[15px] leading-relaxed text-gray-800 whitespace-pre-wrap">
                          {aiResult}
                        </Text>
                        <div className="flex gap-3 mt-6">
                          <Button 
                            type="primary" 
                            className="flex-1 bg-[#282828] hover:bg-[#404040] border-none rounded-xl h-10 font-bold"
                            onClick={() => {
                              if (isCustomizing) {
                                setChannelTexts({ ...channelTexts, [activePreview]: aiResult });
                              } else {
                                setUnifiedText(aiResult);
                              }
                              setIsAIOpen(false);
                            }}
                          >
                            Use This Content
                          </Button>
                          <Button 
                            className="rounded-xl h-10 border-gray-200 text-gray-600 font-medium"
                            onClick={() => {
                              setAiResult('');
                              setAiPrompt('');
                            }}
                          >
                            Reset
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-center opacity-40">
                         <div className="text-4xl mb-4">🪄</div>
                         <Text className="text-gray-500 font-medium">Input your idea above and let the magic happen!</Text>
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
