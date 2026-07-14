"use client";

export const dynamic = 'force-dynamic';

import { useState, useEffect, Suspense } from 'react';
import { Button, Typography, Space, Tabs, Select, Badge, Radio, Card, Empty, Tag, Dropdown, Modal, DatePicker, Checkbox, Popover, Calendar, Avatar, Pagination, message } from 'antd';
import { 
  AppstoreOutlined, 
  UnorderedListOutlined, 
  CalendarOutlined,
  GlobalOutlined,
  TagOutlined,
  SettingOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  MoreOutlined,
  ClockCircleOutlined,
  LikeOutlined,
  MessageOutlined,
  RiseOutlined,
  EyeOutlined,
  TeamOutlined,
  VideoCameraOutlined,
  CameraOutlined,
  PictureOutlined,
  PushpinOutlined,
  SendOutlined,
  ArrowRightOutlined,
  UserOutlined,
  DownOutlined,
  LoadingOutlined,
  ExclamationCircleOutlined
} from '@ant-design/icons';
import Link from 'next/link';
import { usePostStore, Post } from '@/store/postStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useRouter, useSearchParams } from 'next/navigation';
import { LinkedinIcon, InstagramIcon, YoutubeIcon } from '@/components/SocialIcons';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(relativeTime);
dayjs.extend(customParseFormat);

const { Title, Text } = Typography;

// Generate consistent mock analytics from post ID
const generateMockAnalytics = (postId: string, channelId: string) => {
  let hash = 0;
  const seed = postId + channelId;
  for (let i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash) + seed.charCodeAt(i);
    hash |= 0;
  }
  const r = (min: number, max: number) => {
    hash = (hash * 9301 + 49297) % 233280;
    return min + Math.floor((Math.abs(hash) / 233280) * (max - min));
  };
  const impressions = r(200, 5000);
  const reach = r(100, impressions);
  const reactions = r(5, Math.floor(impressions * 0.15));
  const comments = r(0, Math.floor(reactions * 0.5));
  const views = r(500, 15000);
  const engRate = ((reactions + comments) / impressions * 100).toFixed(1);
  return { reactions, comments, engRate, impressions, reach, views };
};



const tagMap: Record<string, { name: string; color: string }> = {
  'tag-1': { name: 'Promotion', color: '#5CBB7A' },
  'tag-2': { name: 'Educational', color: '#0A66C2' },
  'tag-3': { name: 'Hiring', color: '#E1306C' },
};

const QueueSlotsView = ({ channelId }: { channelId: string }) => {
  const [daysToShow, setDaysToShow] = useState(7);
  const { posts } = usePostStore();
  const { getSettings } = useSettingsStore();
  const router = useRouter();

  const channelSettings = getSettings(channelId);
  const postingSlots = channelSettings.slots;

  const slots = Array.from({ length: daysToShow }).map((_, i) => {
    const date = dayjs().add(i, 'day');
    const dayOfWeek = date.day().toString(); // '0' to '6'
    const timesForDay = postingSlots[dayOfWeek] || [];

    return {
      date: date.format('dddd, MMMM D'),
      rawDate: date,
      times: timesForDay.map((time, idx) => ({ time, id: `${i}-${idx}` }))
    };
  });

  return (
    <div className="max-w-4xl mx-auto p-8 bg-white no-scrollbar overflow-y-auto h-full">
      {slots.map((day, idx) => (
        <div key={idx} className="mb-12">
          <Title level={5} className="!text-gray-900 !mb-6 font-semibold">{day.date}</Title>
          <div className="space-y-4">
            {day.times.map((slot) => {
              // Construct slot date more robustly
              const [timeStr, period] = slot.time.split(' ');
              const timeParts = timeStr.split(':').map(Number);
              let hour = timeParts[0];
              const minute = timeParts[1];
              if (period === 'PM' && hour !== 12) hour += 12;
              if (period === 'AM' && hour === 12) hour = 0;
              
              const sDate = day.rawDate.hour(hour).minute(minute).second(0).millisecond(0);

              // Find if there's a post for this specific slot
              const postAtSlot = posts.find(p => {
                if (p.status !== 'queue' || !p.channels.includes(channelId) || !p.scheduledDate) return false;
                const pDate = dayjs(p.scheduledDate);
                return pDate.isSame(sDate, 'minute');
              });

              return (
                <div key={slot.id} className="flex items-center gap-8 group">
                  <Text className="text-gray-500 font-medium min-w-[80px]">{slot.time}</Text>
                  
                  {postAtSlot ? (
                    <div 
                      onClick={() => router.push(`/compose?postId=${postAtSlot.id}`)}
                      className="flex-1 min-h-[64px] bg-white rounded-xl border border-gray-200 flex items-center px-4 py-3 gap-4 cursor-pointer hover:border-gray-400 hover:shadow-sm transition-all"
                    >
                      {postAtSlot.mediaUrls && postAtSlot.mediaUrls.length > 0 ? (
                        <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
                          <img src={postAtSlot.mediaUrls[0]} alt="" className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-gray-50 flex items-center justify-center flex-shrink-0 text-gray-400">
                          <PictureOutlined />
                        </div>
                      )}
                      <div className="flex-1 min-w-0 flex flex-col gap-1">
                        <Text className="text-sm font-semibold text-gray-800 line-clamp-1">
                          {Object.values(postAtSlot.channelTexts).find(t => t?.trim()) || postAtSlot.unifiedText || "No content"}
                        </Text>
                        <div className="flex flex-wrap items-center gap-2">
                           <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Scheduled Post</span>
                           <div className="flex gap-1.5">
                             {postAtSlot.tags.map(tagId => {
                               const tagInfo = tagMap[tagId];
                               if (!tagInfo) return null;
                               return (
                                 <div key={tagId} className="flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded-full">
                                   <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: tagInfo.color }}></div>
                                   <span className="text-[9px] text-gray-600 font-bold uppercase">{tagInfo.name}</span>
                                 </div>
                               );
                             })}
                           </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <EditOutlined className="text-gray-300 group-hover:text-gray-500 transition-colors" />
                      </div>
                    </div>
                  ) : (
                    <div 
                      onClick={() => router.push(`/compose?channelId=${channelId}&scheduledAt=${sDate.toISOString()}`)}
                      className="flex-1 h-12 bg-gray-50 rounded-xl border border-dashed border-gray-200 flex items-center px-4 cursor-pointer hover:bg-gray-100 hover:border-gray-300 transition-all"
                    >
                      <Space className="text-gray-400 group-hover:text-gray-600 font-medium">
                        <PlusOutlined />
                        <span>New</span>
                      </Space>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <div className="py-10 text-center">
        <Button 
          type="text" 
          className="text-gray-400 hover:text-gray-600 font-medium"
          onClick={() => setDaysToShow(prev => prev + 7)}
        >
          Load More Slots...
        </Button>
      </div>
    </div>
  );
};

function DashboardContent() {
  const { posts, deletePost, updatePost } = usePostStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const channelId = searchParams.get('channelId');
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [schedulingPostId, setSchedulingPostId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<any>(null);
  const [filterTags, setFilterTags] = useState<string[]>([]);
  const [filterChannels, setFilterChannels] = useState<string[]>([]);
  const [previewPost, setPreviewPost] = useState<Post | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [calendarMode, setCalendarMode] = useState<any>('month');
  const [activeTab, setActiveTab] = useState('queue');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');

  const [dbPosts, setDbPosts] = useState<any[]>([]);
  const [workspaceChannels, setWorkspaceChannels] = useState<any[]>([]);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [postsLoading, setPostsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPosts, setTotalPosts] = useState(0);
  const pageSize = 10;
  const [isPollingActive, setIsPollingActive] = useState(false);
  const [postsCache, setPostsCache] = useState<Record<string, { posts: any[]; total: number; timestamp: number }>>({});

  const handleTabChange = (key: string) => {
    setActiveTab(key);
    setCurrentPage(1);
  };

  const handleViewModeChange = (mode: 'list' | 'calendar') => {
    setViewMode(mode);
    setCurrentPage(1);
  };

  const handleDeletePost = (postId: string) => {
    Modal.confirm({
      title: 'Delete Post',
      icon: <ExclamationCircleOutlined className="text-red-500" />,
      content: 'Are you sure you want to delete this post? This action cannot be undone and will delete it from all scheduled channels.',
      okText: 'Yes, Delete',
      okType: 'danger',
      cancelText: 'Cancel',
      centered: true,
      onOk: async () => {
        try {
          const res = await fetch(`/api/workspaces/${workspaceId}/posts?postId=${postId}`, {
            method: 'DELETE',
          });
          const data = await res.json();
          if (res.ok && data.success) {
            message.success('Post deleted successfully');
            deletePost(postId);
            setDbPosts(prev => prev.filter(p => p.id !== postId));
            setPostsCache({});
            setTotalPosts(prev => Math.max(0, prev - 1));
          } else {
            throw new Error(data.error || 'Failed to delete post');
          }
        } catch (err: any) {
          message.error(err.message || 'Failed to delete post');
        }
      }
    });
  };

  const fetchWorkspaceAndChannels = async (force = false) => {
    try {
      if (workspaceId && workspaceChannels.length > 0 && !force) {
        return workspaceId;
      }
      const syncRes = await fetch('/api/user/sync', { method: 'POST' });
      if (!syncRes.ok) return null;
      const syncData = await syncRes.json();
      
      const workspace = syncData.user?.workspaces?.[0];
      if (workspace) {
        setWorkspaceId(workspace.id);
        const channelsRes = await fetch(`/api/workspaces/${workspace.id}/channels`);
        if (channelsRes.ok) {
          const channelsData = await channelsRes.json();
          const channels = channelsData.channels || [];
          setWorkspaceChannels(channels);
          return workspace.id;
        }
      }
    } catch (err) {
      console.error('Failed to load workspace and channels:', err);
    }
    return null;
  };

  const fetchPostsOnly = async (wsId: string, page: number, tab: string, cacheKey: string, silent = false) => {
    try {
      const isCalendar = viewMode === 'calendar';
      const url = isCalendar 
        ? `/api/workspaces/${wsId}/posts` 
        : `/api/workspaces/${wsId}/posts?status=${tab}&page=${page}&limit=${pageSize}`;
      const postsRes = await fetch(url);
      if (postsRes.ok) {
        const postsData = await postsRes.json();
        let total = 0;
        if (!isCalendar) {
          total = postsData.pagination?.total || 0;
        }
        const rawPosts = postsData.posts || [];
        
        let currentChannels = workspaceChannels;
        if (currentChannels.length === 0) {
          const channelsRes = await fetch(`/api/workspaces/${wsId}/channels`);
          if (channelsRes.ok) {
            const channelsData = await channelsRes.json();
            currentChannels = channelsData.channels || [];
            setWorkspaceChannels(currentChannels);
          }
        }

        const mapped = rawPosts.map((p: any) => {
          let uiStatus: 'queue' | 'draft' | 'sent' = 'draft';
          if (p.status === 'PUBLISHED' || p.status === 'FAILED' || p.status === 'PENDING') {
            uiStatus = 'sent';
          } else if (p.status === 'SCHEDULED') {
            uiStatus = 'queue';
          }

          const channelsList: string[] = [];
          const channelTexts: Record<string, string> = {};

          if (p.channelIds && Array.isArray(p.channelIds) && p.channelIds.length > 0) {
            p.channelIds.forEach((cId: string) => {
              channelsList.push(cId);
              channelTexts[cId] = p.text;
            });
          } else {
            let platformKeys: string[] = [];
            try {
              if (p.externalPostId) {
                if (p.externalPostId.startsWith('{')) {
                  const parsed = JSON.parse(p.externalPostId);
                  platformKeys = Object.keys(parsed);
                } else {
                  platformKeys = ['linkedin'];
                }
              }
            } catch (e) {
              platformKeys = ['linkedin'];
            }

            if (platformKeys.length > 0) {
              platformKeys.forEach((platform) => {
                const chan = currentChannels.find((c: any) => c.platform === platform);
                if (chan) {
                  channelsList.push(chan.id);
                  channelTexts[chan.id] = p.text;
                }
              });
            }
          }

          if (channelsList.length === 0) {
            const defaultChan = currentChannels.find((c: any) => c.platform === 'linkedin') || currentChannels[0];
            if (defaultChan) {
              channelsList.push(defaultChan.id);
              channelTexts[defaultChan.id] = p.text;
            } else {
              channelsList.push('3');
              channelTexts['3'] = p.text;
            }
          }

          return {
            id: p.id,
            status: uiStatus,
            channels: channelsList,
            unifiedText: p.text,
            channelTexts,
            mediaUrls: p.mediaUrls || [],
            scheduledDate: p.scheduledFor || p.publishedAt || null,
            createdAt: p.createdAt,
            tags: [],
            errorLog: p.errorLog,
            dbStatus: p.status,
            reactionsCount: p.reactionsCount,
            commentsCount: p.commentsCount,
            impressionsCount: p.impressionsCount,
            reachCount: p.reachCount,
            engRate: p.engRate
          };
        });

        setDbPosts(mapped);
        if (!isCalendar) {
          setTotalPosts(total);
        }
        
        setPostsCache(prev => ({
          ...prev,
          [cacheKey]: { posts: mapped, total: isCalendar ? mapped.length : total, timestamp: Date.now() }
        }));
      }
    } catch (err) {
      console.error('Failed to load posts:', err);
    } finally {
      if (!silent) {
        setPostsLoading(false);
      }
    }
  };

  const fetchPostsAndChannels = async (page = currentPage, tab = activeTab, forceReload = false) => {
    let activeWsId = workspaceId;
    if (!activeWsId) {
      activeWsId = await fetchWorkspaceAndChannels();
    }
    if (!activeWsId) {
      setPostsLoading(false);
      return;
    }

    const cacheKey = `${tab}-${page}-${viewMode}`;
    const cachedData = postsCache[cacheKey];
    
    if (cachedData && !forceReload) {
      setDbPosts(cachedData.posts);
      setTotalPosts(cachedData.total);
      setPostsLoading(false);
      
      // Silent background refresh
      fetchPostsOnly(activeWsId, page, tab, cacheKey, true);
      return;
    }

    if (!forceReload) {
      setPostsLoading(true);
    }
    await fetchPostsOnly(activeWsId, page, tab, cacheKey, false);
  };

  // Initial mount load of workspace & channels
  useEffect(() => {
    fetchWorkspaceAndChannels();
  }, []);

  // Main posts fetching Effect
  useEffect(() => {
    fetchPostsAndChannels(currentPage, activeTab);
  }, [channelId, currentPage, activeTab, viewMode]);

  useEffect(() => {
    const hasImminentOrPendingPosts = dbPosts.some(p => {
      if (p.dbStatus === 'PENDING') return true;
      if (p.dbStatus === 'SCHEDULED' && p.scheduledDate) {
        const scheduledTime = new Date(p.scheduledDate).getTime();
        const diffMs = scheduledTime - Date.now();
        // Start polling if scheduled time is in the past (waiting for worker) or within next 2 minutes
        return diffMs <= 120000;
      }
      return false;
    });
    
    if (hasImminentOrPendingPosts !== isPollingActive) {
      setIsPollingActive(hasImminentOrPendingPosts);
    }
  }, [dbPosts, isPollingActive]);

  useEffect(() => {
    if (!isPollingActive) return;

    let intervalId: any = null;

    const startPolling = () => {
      if (!intervalId) {
        fetchPostsAndChannels(currentPage, activeTab, true);
        intervalId = setInterval(() => fetchPostsAndChannels(currentPage, activeTab, true), 30000);
      }
    };

    const stopPolling = () => {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
    };

    if (document.visibilityState === 'visible') {
      intervalId = setInterval(() => fetchPostsAndChannels(currentPage, activeTab, true), 30000);
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        startPolling();
      } else {
        stopPolling();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      stopPolling();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPollingActive, currentPage, activeTab]);


  const resolveChannelPlatform = (id: string) => {
    const found = workspaceChannels.find(c => c.id === id);
    if (found) return found.platform;
    if (id === '1') return 'instagram';
    if (id === '2') return 'youtube';
    return 'linkedin';
  };

  const getChannelColor = (id: string) => {
    const platform = resolveChannelPlatform(id);
    if (platform === 'instagram') return { bg: '#FFFFFF', border: '#E5E7EB', text: '#E1306C' };
    if (platform === 'youtube') return { bg: '#FFFFFF', border: '#E5E7EB', text: '#FF0000' };
    return { bg: '#FFFFFF', border: '#E5E7EB', text: '#0A66C2' };
  };

  const resolveChannelName = (id: string) => {
    const found = workspaceChannels.find(c => c.id === id);
    if (found) return found.username;
    if (id === '1') return 'alex_creative';
    if (id === '2') return 'Alex Rivera (YouTube)';
    return 'Alex Rivera (LinkedIn)';
  };

  const resolveChannelAvatar = (id: string) => {
    const found = workspaceChannels.find(c => c.id === id);
    if (found) return found.profilePic;
    return null;
  };

  const handleScheduleConfirm = () => {
    if (schedulingPostId && selectedDate) {
      updatePost(schedulingPostId, {
        status: 'queue',
        scheduledDate: selectedDate.toISOString()
      });
      setIsScheduleModalOpen(false);
      setSchedulingPostId(null);
      setSelectedDate(null);
    }
  };

  const filterPostsByContext = (allPosts: Post[]) => {
    return allPosts.filter(p => {
      // 1. Channel Filter
      let matchesChannel = true;
      if (channelId) {
        // Strict channel matching for single channel view
        matchesChannel = p.channels && p.channels.includes(channelId);
      } else if (filterChannels.length > 0) {
        // Multi-channel filter matching
        matchesChannel = p.channels && p.channels.some(ch => filterChannels.includes(ch));
      }

      // 2. Tag Filter
      const matchesTags = filterTags.length === 0 || (p.tags && filterTags.some(tag => p.tags.includes(tag)));
      
      return matchesChannel && matchesTags;
    });
  };

  const allMergedPosts = [...dbPosts];
  posts.forEach(localPost => {
    if (!allMergedPosts.some(p => p.id === localPost.id)) {
      allMergedPosts.push(localPost);
    }
  });

  const queuePosts = filterPostsByContext(allMergedPosts.filter(p => p.status === 'queue'));
  const draftPosts = filterPostsByContext(allMergedPosts.filter(p => p.status === 'draft'));
  const sentPosts = filterPostsByContext(allMergedPosts.filter(p => p.status === 'sent'));


  const getTagName = (id: string) => tagMap[id]?.name || id;
  const getTagColor = (id: string) => tagMap[id]?.color || '#6B7280';

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'linkedin': return <LinkedinIcon className="w-[1em] h-[1em] text-[#0A66C2]" />;
      case 'instagram': return <InstagramIcon className="w-[1em] h-[1em] text-[#E1306C]" />;
      case 'youtube': return <YoutubeIcon className="w-[1em] h-[1em] text-[#FF0000]" />;
      default: return null;
    }
  };

  const PostList = ({ data, emptyTitle }: { data: Post[], emptyTitle: string }) => {
    if (data.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-20">
          <Empty description={false} />
          <Title level={5} className="!mt-4 !mb-2 text-gray-700">{emptyTitle}</Title>
          <Text type="secondary" className="mb-6">Create a new post to get started</Text>
          <Link href="/compose">
            <Button type="primary" icon={<PlusOutlined />} className="bg-[#282828] border-none">New Post</Button>
          </Link>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 gap-4 max-w-5xl mx-auto">
        {data.map(post => (
          <Card 
            key={post.id} 
            className="hover:shadow-md transition-all border-gray-100 rounded-xl overflow-hidden shadow-sm cursor-pointer active:scale-[0.99]"
            onClick={() => {
              setPreviewPost(post);
              setIsPreviewOpen(true);
            }}
          >
            <div className="p-1">
              <div className="flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="flex -space-x-2">
                      {post.channels.map(ch => (
                        <div key={ch} className="w-7 h-7 rounded-full border-2 border-white bg-gray-50 flex items-center justify-center overflow-hidden">
                           {getPlatformIcon(resolveChannelPlatform(ch))}
                        </div>
                      ))}
                    </div>
                    <div className="w-px h-4 bg-gray-200"></div>
                    <Text type="secondary" className="text-xs">
                      {post.status === 'queue' && post.scheduledDate ? (
                        <span className="flex items-center gap-1"><ClockCircleOutlined /> Scheduled for {new Date(post.scheduledDate).toLocaleString()}</span>
                      ) : (
                        <span>Created {new Date(post.createdAt).toLocaleDateString()}</span>
                      )}
                    </Text>
                    {(post as any).dbStatus === 'PENDING' && (
                      <Tag color="blue" icon={<LoadingOutlined spin />} className="rounded-full text-[10px] ml-2 border-none animate-pulse">Publishing...</Tag>
                    )}
                    {(post as any).dbStatus === 'FAILED' && (
                      <Tag color="red" className="rounded-full text-[10px] ml-2 border-none">Failed to Publish</Tag>
                    )}
                  </div>
                  <Text className="text-sm text-gray-800 line-clamp-2 block">
                    {Object.values(post.channelTexts).find(t => t?.trim()) || post.unifiedText || "No text content"}
                  </Text>
                </div>
                {post.mediaUrls && post.mediaUrls.length > 0 && (
                  <div className="w-16 h-16 rounded-lg overflow-hidden border border-gray-100 bg-gray-50 flex-shrink-0 relative">
                    <img src={post.mediaUrls[0]} alt="Post media" className="w-full h-full object-cover" />
                    {post.mediaUrls.length > 1 && (
                      <div className="absolute bottom-0.5 right-0.5 bg-black/60 text-white text-[9px] font-bold px-1 py-0.5 rounded">
                        +{post.mediaUrls.length - 1}
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-50">
                <div className="flex flex-wrap gap-1.5">
                  {post.tags.map(tagId => (
                    <Tag key={tagId} style={{ backgroundColor: getTagColor(tagId) + '15', color: getTagColor(tagId) }} className="rounded-full border-none text-[10px] px-2 py-0 leading-5">
                      {getTagName(tagId)}
                    </Tag>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <Button 
                    size="small" 
                    className="rounded-lg font-medium border-gray-200 hover:text-[#1E8E3E] hover:border-[#1E8E3E] text-xs"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPreviewPost(post);
                      setIsPreviewOpen(true);
                    }}
                  >
                    View Details
                  </Button>
                  <Dropdown 
                    disabled={(post as any).dbStatus === 'PENDING'}
                    menu={{ 
                      items: [
                        { key: 'edit', label: 'Edit', icon: <EditOutlined />, disabled: (post as any).dbStatus === 'PENDING', onClick: (e: any) => { e.domEvent.stopPropagation(); router.push(`/compose?postId=${post.id}`); } },
                        { key: 'queue', label: 'Add Post to Queue', icon: <PushpinOutlined />, disabled: (post as any).dbStatus === 'PENDING', onClick: (e: any) => { e.domEvent.stopPropagation(); updatePost(post.id, { status: 'queue' }); } },
                        { key: 'schedule', label: 'Schedule Post', icon: <CalendarOutlined />, disabled: (post as any).dbStatus === 'PENDING', onClick: (e: any) => {
                          e.domEvent.stopPropagation();
                          setSchedulingPostId(post.id);
                          setIsScheduleModalOpen(true);
                        }},
                        { key: 'publish', label: 'Publish Now', icon: <SendOutlined />, disabled: (post as any).dbStatus === 'PENDING', onClick: (e: any) => { e.domEvent.stopPropagation(); updatePost(post.id, { status: 'sent' }); } },
                        { key: 'delete', label: 'Delete', icon: <DeleteOutlined />, danger: true, disabled: (post as any).dbStatus === 'PENDING', onClick: (e: any) => { e.domEvent.stopPropagation(); handleDeletePost(post.id); } }
                      ] 
                    }} 
                    trigger={['click']}
                  >
                    <Button 
                      type="text" 
                      icon={<MoreOutlined />} 
                      className="text-gray-400" 
                      disabled={(post as any).dbStatus === 'PENDING'}
                      onClick={(e) => e.stopPropagation()} 
                    />
                  </Dropdown>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    );
  };

  // Sent posts with channel-wise analytics
  const SentPostList = ({ data }: { data: Post[] }) => {
    if (data.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-20">
          <Empty description={false} />
          <Title level={5} className="!mt-4 !mb-2 text-gray-700">No posts sent yet</Title>
          <Text type="secondary" className="mb-6">Publish a post to see analytics here</Text>
          <Link href="/compose">
            <Button type="primary" icon={<PlusOutlined />} className="bg-[#282828] border-none">New Post</Button>
          </Link>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 gap-5 max-w-5xl mx-auto">
        {data.map(post => (
          <Card key={post.id} className="hover:shadow-md transition-shadow border-gray-100 rounded-xl overflow-hidden shadow-sm">
            <div className="p-1">
              {/* Post header */}
              <div className="flex items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="flex -space-x-2">
                      {post.channels.map(ch => (
                        <div key={ch} className="w-7 h-7 rounded-full border-2 border-white bg-gray-50 flex items-center justify-center overflow-hidden">
                           {getPlatformIcon(resolveChannelPlatform(ch))}
                        </div>
                      ))}
                    </div>
                    <div className="w-px h-4 bg-gray-200"></div>
                    <Text type="secondary" className="text-xs">
                      Sent {new Date(post.scheduledDate || post.createdAt).toLocaleDateString()} at {new Date(post.scheduledDate || post.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                    {(post as any).dbStatus === 'PENDING' ? (
                      <Tag color="blue" icon={<LoadingOutlined spin />} className="rounded-full text-[10px] ml-1 border-none">Publishing...</Tag>
                    ) : (post as any).dbStatus === 'FAILED' ? (
                      <Tag color="red" className="rounded-full text-[10px] ml-2 border-none">Failed</Tag>
                    ) : (
                      <Tag color="green" className="rounded-full text-[10px] ml-1 border-none">Published</Tag>
                    )}
                  </div>
                  <Text className="text-sm text-gray-800 line-clamp-2 block">
                    {Object.values(post.channelTexts).find(t => t?.trim()) || post.unifiedText || "No text content"}
                  </Text>
                </div>
                {post.mediaUrls && post.mediaUrls.length > 0 && (
                  <div className="w-14 h-14 rounded-lg overflow-hidden border border-gray-100 bg-gray-50 flex-shrink-0">
                    <img src={post.mediaUrls[0]} alt="Post media" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              {/* Channel-wise Analytics */}
              <div className="mt-4 space-y-2">
                {post.channels
                  .filter(ch => !channelId || ch === channelId)
                  .map(ch => {
                  const colors = getChannelColor(ch);
                  const platform = resolveChannelPlatform(ch);
                  const name = resolveChannelName(ch);
                  const isLinkedin = platform === 'linkedin';
                  const analytics = {
                    reactions: post.reactionsCount ?? 0,
                    comments: post.commentsCount ?? 0,
                    engRate: post.engRate ?? '0.0',
                    impressions: post.impressionsCount ?? 0,
                    reach: post.reachCount ?? 0,
                    views: post.viewsCount ?? 0
                  };

                  return (
                    <div
                      key={ch}
                      className="rounded-xl border px-4 py-3"
                      style={{ backgroundColor: colors.bg, borderColor: colors.border }}
                    >
                      <div className="flex items-center justify-between mb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="text-base">{getPlatformIcon(platform)}</span>
                          <span className="text-xs font-bold" style={{ color: colors.text }}>{name}</span>
                        </div>
                        {platform === 'instagram' && post.instagramType && (
                          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-pink-50 border border-pink-100">
                            <span className="text-[#E1306C] text-[10px]">
                              {post.instagramType === 'reel' ? <VideoCameraOutlined /> : post.instagramType === 'story' ? <CameraOutlined /> : <PictureOutlined />}
                            </span>
                            <span className="text-[#E1306C] text-[9px] font-bold uppercase tracking-wider">{post.instagramType}</span>
                          </div>
                        )}
                      </div>
                      <div className={`grid gap-3 ${platform !== 'linkedin' ? 'grid-cols-6' : 'grid-cols-5'}`}>
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1 text-gray-400 mb-0.5">
                            <LikeOutlined className="text-[10px]" />
                            <span className="text-[10px] font-medium uppercase tracking-wider">Reactions</span>
                          </div>
                          <span className="text-lg font-bold text-gray-800">{analytics.reactions.toLocaleString()}</span>
                        </div>
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1 text-gray-400 mb-0.5">
                            <MessageOutlined className="text-[10px]" />
                            <span className="text-[10px] font-medium uppercase tracking-wider">Comments</span>
                          </div>
                          <span className="text-lg font-bold text-gray-800">{analytics.comments.toLocaleString()}</span>
                        </div>
                        {platform !== 'linkedin' && (
                          <div className="flex flex-col">
                            <div className="flex items-center gap-1 text-gray-400 mb-0.5">
                              <EyeOutlined className="text-[10px]" />
                              <span className="text-[10px] font-medium uppercase tracking-wider">Views</span>
                            </div>
                            <span className="text-lg font-bold text-gray-800">{analytics.views.toLocaleString()}</span>
                          </div>
                        )}
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1 text-gray-400 mb-0.5">
                            <RiseOutlined className="text-[10px]" />
                            <span className="text-[10px] font-medium uppercase tracking-wider">Eng. Rate</span>
                          </div>
                          <span className="text-lg font-bold" style={{ color: colors.text }}>{analytics.engRate}%</span>
                        </div>
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1 text-gray-400 mb-0.5">
                            <EyeOutlined className="text-[10px]" />
                            <span className="text-[10px] font-medium uppercase tracking-wider">Impressions</span>
                          </div>
                          <span className="text-lg font-bold text-gray-800">{analytics.impressions.toLocaleString()}</span>
                        </div>
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1 text-gray-400 mb-0.5">
                            <TeamOutlined className="text-[10px]" />
                            <span className="text-[10px] font-medium uppercase tracking-wider">Reach</span>
                          </div>
                          <span className="text-lg font-bold text-gray-800">{analytics.reach.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {(post as any).dbStatus === 'FAILED' && (post as any).errorLog && (
                <div className="mt-3 p-3 bg-red-50 rounded-xl border border-red-100 text-xs text-red-600 font-medium">
                  <strong>Error details:</strong> {(post as any).errorLog}
                </div>
              )}

              {/* Bottom row: tags + actions */}
              <div className="flex items-center justify-between mt-3 pt-2 border-t border-gray-50">
                <div className="flex flex-wrap gap-1.5">
                  {post.tags.map(tagId => (
                    <Tag key={tagId} style={{ backgroundColor: getTagColor(tagId) + '15', color: getTagColor(tagId) }} className="rounded-full border-none text-[10px] px-2 py-0 leading-5">
                      {getTagName(tagId)}
                    </Tag>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <Dropdown 
                    disabled={(post as any).dbStatus === 'PENDING'}
                    menu={{ 
                      items: [
                        { key: 'delete', label: 'Delete', icon: <DeleteOutlined />, danger: true, disabled: (post as any).dbStatus === 'PENDING', onClick: () => handleDeletePost(post.id) }
                      ] 
                    }} 
                    trigger={['click']}
                  >
                    <Button 
                      type="text" 
                      icon={<MoreOutlined />} 
                      className="text-gray-400" 
                      disabled={(post as any).dbStatus === 'PENDING'}
                    />
                  </Dropdown>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    );
  };



  const CalendarView = () => {
    const dateCellRender = (value: any) => {
      let activePostsList: any[] = [];
      if (activeTab === 'queue') {
        activePostsList = queuePosts;
      } else if (activeTab === 'drafts') {
        activePostsList = draftPosts;
      } else if (activeTab === 'sent') {
        activePostsList = sentPosts;
      }

      const listData = activePostsList
        .filter(p => {
          // Use scheduledDate if available, otherwise fallback to createdAt for ALL posts so they sync with list view
          const dateStr = p.scheduledDate || p.createdAt;
          if (!dateStr) return false;
          
          const d = new Date(dateStr);
          const matchesDate = d.getDate() === value.date() && 
                            d.getMonth() === value.month() && 
                            d.getFullYear() === value.year();
          
          return matchesDate;
        })
        .sort((a, b) => {
          const timeA = new Date(a.scheduledDate || a.createdAt).getTime();
          const timeB = new Date(b.scheduledDate || b.createdAt).getTime();
          return timeA - timeB;
        });

      return (
        <div className="flex flex-col gap-1.5 mt-1 overflow-y-auto custom-scrollbar-slim" style={{ maxHeight: calendarMode === 'week' ? '380px' : '110px', position: 'relative', zIndex: 10 }}>
          {listData.map(item => (
            <div 
              key={item.id} 
              className="group relative cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                setPreviewPost(item);
                setIsPreviewOpen(true);
              }}
            >
              <div className="flex items-center justify-between gap-2 p-1.5 rounded-lg border border-gray-100 hover:border-gray-200 hover:bg-gray-50/50 transition-all shadow-sm bg-white">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="flex -space-x-1">
                    {item.channels.map((ch: any) => (
                      <div key={ch} className="w-5 h-5 rounded-md flex items-center justify-center bg-gray-50 border border-gray-100 scale-90">
                         {getPlatformIcon(resolveChannelPlatform(ch))}
                      </div>
                    ))}
                  </div>
                  <span className="text-[10px] font-bold text-gray-700 whitespace-nowrap">
                    {(() => {
                      const date = new Date(item.scheduledDate || item.createdAt);
                      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
                    })()}
                  </span>
                </div>
                
                {item.mediaUrls && item.mediaUrls.length > 0 && (
                  <div className="w-7 h-7 rounded-md border border-gray-100 overflow-hidden flex-shrink-0 bg-gray-50">
                    <img src={item.mediaUrls[0]} alt="" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      );
    };

    return (
      <div className={`bg-white p-6 rounded-2xl border border-gray-100 shadow-sm overflow-hidden calendar-no-select ${calendarMode === 'week' ? 'calendar-week-mode' : ''}`}>
        <Calendar 
          fullCellRender={(value, info) => {
            if (info.type === 'date') {
              // In Week view, we increase the cell height significantly using CSS
              return (
                  <div 
                    className="ant-picker-cell-inner ant-picker-calendar-date" 
                    style={{ 
                      height: 'auto', 
                      minHeight: calendarMode === 'week' ? '400px' : '120px', 
                      cursor: (channelId && !value.isBefore(dayjs(), 'day')) ? 'pointer' : 'default',
                      opacity: value.isBefore(dayjs(), 'day') ? 0.6 : 1
                    }}
                    onClick={() => {
                      if (channelId && !value.isBefore(dayjs(), 'day')) {
                        router.push(`/compose?channelId=${channelId}&scheduledAt=${value.format('dddd, MMMM D h:mm A')}`);
                      }
                    }}
                  >
                    <div className="ant-picker-calendar-date-value">{value.date()}</div>
                    <div className="ant-picker-calendar-date-content" style={{ height: 'auto', minHeight: calendarMode === 'week' ? '380px' : '110px' }}>
                      {dateCellRender(value)}
                    </div>
                  </div>
              );
            }
            return info.originNode;
          }}
          headerRender={({ value, type, onChange, onTypeChange }) => {
            return (
              <div className="flex items-center justify-between p-4 bg-gray-50/50 rounded-t-xl border-b border-gray-100 mb-4">
                <div className="flex items-center gap-2">
                  <CalendarOutlined className="text-gray-400" />
                  <span className="font-bold text-gray-800 text-lg">
                    {calendarMode === 'week' ? `Week of ${value.startOf('week').format('MMM D, YYYY')}` : value.format('MMMM YYYY')}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                   <div className="flex items-center gap-1.5">
                      <Select
                        size="small"
                        value={calendarMode}
                        onChange={(newMode) => setCalendarMode(newMode)}
                        className="w-24 font-medium"
                        suffixIcon={<DownOutlined className="text-[10px]" />}
                      >
                        <Select.Option value="month">Month</Select.Option>
                        <Select.Option value="week">Week</Select.Option>
                      </Select>
                   </div>
                   <div className="w-px h-4 bg-gray-200 mx-1"></div>
                   <div className="flex gap-1.5">
                      <Button 
                        size="small" 
                        className="flex items-center justify-center px-2" 
                        onClick={() => onChange(calendarMode === 'week' ? value.clone().subtract(1, 'week') : value.clone().subtract(1, 'month'))}
                      >
                        Prev
                      </Button>
                      <Button 
                        size="small" 
                        className="flex items-center justify-center px-2" 
                        onClick={() => onChange(calendarMode === 'week' ? value.clone().add(1, 'week') : value.clone().add(1, 'month'))}
                      >
                        Next
                      </Button>
                   </div>
                </div>
              </div>
            );
          }}
        />
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Sticky Header */}
      <div className="dashboard-sticky-header">
        {/* Top Header */}
        <div className="flex justify-between items-center px-8 pt-6 pb-3">
          <div className="flex items-center gap-4">
            {channelId ? (
              <div className="relative">
                <Avatar size={40} icon={<UserOutlined />} className="bg-gray-100 text-gray-400 border-2 border-white shadow-sm" />
                <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center bg-white shadow-sm overflow-hidden">
                  {channelId === '1' ? <InstagramIcon className="text-[#E1306C] text-[10px]" /> :
                   channelId === '2' ? <YoutubeIcon className="text-[#FF0000] text-[10px]" /> :
                   <LinkedinIcon className="text-[#0A66C2] text-[10px]" />}
                </div>
              </div>
            ) : (
              <div className="w-10 h-10 flex items-center justify-center border border-gray-100 rounded-xl bg-gray-50 text-gray-400">
                <AppstoreOutlined className="text-lg" />
              </div>
            )}
            <div>
              <Title level={4} className="!mb-0 !font-semibold text-gray-800">
                {channelId ? resolveChannelName(channelId) : 'All Channels Content'}
              </Title>
              {channelId && <Text className="text-[11px] text-gray-500 font-medium uppercase tracking-wider">{resolveChannelPlatform(channelId)} Queue</Text>}
            </div>
          </div>
          
          <div className="flex items-center gap-4">
             <Radio.Group value={viewMode} onChange={(e) => handleViewModeChange(e.target.value as any)} buttonStyle="solid" size="middle">
               <Radio.Button value="list" className="flex items-center gap-2">
                  <UnorderedListOutlined /> List
               </Radio.Button>
               <Radio.Button value="calendar" className="flex items-center gap-2">
                  <CalendarOutlined /> Calendar
               </Radio.Button>
             </Radio.Group>
             {!channelId && (
               <Link href="/compose">
                 <Button className="font-medium text-gray-700 border-gray-300" icon={<PlusOutlined />}>New Post</Button>
               </Link>
             )}
           </div>
        </div>

        {/* Tab Bar - Always visible */}
        <div className="px-8 flex items-center justify-between">
          <div className="flex">
            {[
              { key: 'queue', label: 'Queue', count: queuePosts.length },
              { key: 'drafts', label: 'Drafts', count: draftPosts.length },
              { key: 'sent', label: 'Sent', count: sentPosts.length },
            ].map(tab => (
              <div
                key={tab.key}
                onClick={() => handleTabChange(tab.key)}
                className={`px-1 pb-3 mr-8 cursor-pointer text-base font-medium border-b-[3px] transition-colors ${
                  activeTab === tab.key
                    ? 'border-[#282828] text-gray-900 font-semibold'
                    : 'border-transparent text-gray-400 hover:text-gray-700'
                }`}
              >
                {tab.label}
                <Badge count={tab.count} showZero color="#E5E7EB" style={{ color: '#4B5563', boxShadow: 'none', fontSize: '10px', marginLeft: 8 }} />
              </div>
            ))}
          </div>
          <div className="hidden md:flex items-center gap-6 pb-2">
            {!channelId && (
              <Popover 
                placement="bottomRight"
                trigger="click"
                content={
                  <div className="p-2 min-w-[180px]">
                    <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 px-2">Select Channels</div>
                    <Checkbox.Group 
                      className="flex flex-col gap-3" 
                      value={filterChannels}
                      onChange={(values) => setFilterChannels(values as string[])}
                    >
                      <Checkbox value="1" className="flex items-center gap-2">
                        <div className="flex items-center gap-2">
                          <InstagramIcon className="text-[#E1306C]" /> <span className="text-sm font-medium">Instagram</span>
                        </div>
                      </Checkbox>
                      <Checkbox value="2" className="flex items-center gap-2">
                        <div className="flex items-center gap-2">
                          <YoutubeIcon className="text-[#FF0000]" /> <span className="text-sm font-medium">YouTube</span>
                        </div>
                      </Checkbox>
                      <Checkbox value="3" className="flex items-center gap-2">
                        <div className="flex items-center gap-2">
                          <LinkedinIcon className="text-[#0A66C2]" /> <span className="text-sm font-medium">LinkedIn</span>
                        </div>
                      </Checkbox>
                    </Checkbox.Group>
                  </div>
                }
              >
                <div className="flex items-center gap-1 text-gray-500 cursor-pointer hover:text-gray-900 transition-colors">
                  <GlobalOutlined className="text-sm" /> <span className="font-medium text-xs">Channels</span>
                  <DownOutlined className="text-[10px]" />
                </div>
              </Popover>
            )}
            
            <Popover 
              placement="bottomRight"
              trigger="click"
              content={
                <div className="p-2 min-w-[180px]">
                  <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 px-2">Filter by Tags</div>
                  <Checkbox.Group 
                    className="flex flex-col gap-3" 
                    value={filterTags}
                    onChange={(values) => setFilterTags(values as string[])}
                  >
                    {Object.entries(tagMap).map(([id, info]) => (
                      <Checkbox key={id} value={id} className="flex items-center gap-2">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: info.color }}></div>
                          <span className="text-sm font-medium">{info.name}</span>
                        </div>
                      </Checkbox>
                    ))}
                  </Checkbox.Group>
                </div>
              }
            >
              <div className="flex items-center gap-1 text-gray-500 cursor-pointer hover:text-gray-900 transition-colors">
                <TagOutlined className="text-sm" /> <span className="font-medium text-xs">Tags</span>
                <DownOutlined className="text-[10px]" />
              </div>
            </Popover>

            <Dropdown
              menu={{
                items: [
                  { 
                    key: 'manage', 
                    label: 'Manage the Posting time',
                    onClick: () => router.push(`/settings/posting-time?channelId=${channelId}`)
                  },
                ]
              }}
              trigger={['click']}
              placement="bottomRight"
            >
              <Button type="text" icon={<MoreOutlined />} className="text-gray-400 hover:text-gray-600 flex items-center justify-center" />
            </Dropdown>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1">
        {viewMode === 'calendar' ? (
          <div className="py-8 px-8 h-[calc(100vh-160px)] overflow-y-auto">
            <CalendarView />
          </div>
        ) : (
          channelId && activeTab === 'queue' ? (
            <div className="h-[calc(100vh-160px)] overflow-y-auto no-scrollbar">
              <QueueSlotsView channelId={channelId} />
            </div>
          ) : (
            <div className="py-8 px-8 h-[calc(100vh-160px)] overflow-y-auto">
              <>
                {activeTab === 'queue' && <PostList data={queuePosts} emptyTitle="No posts scheduled" />}
                {activeTab === 'drafts' && <PostList data={draftPosts} emptyTitle="No drafts found" />}
                {activeTab === 'sent' && <SentPostList data={sentPosts} />}
                
                {totalPosts > pageSize && (
                  <div className="flex justify-center mt-8 mb-4">
                    <Pagination
                      current={currentPage}
                      total={totalPosts}
                      pageSize={pageSize}
                      onChange={(page) => setCurrentPage(page)}
                      showSizeChanger={false}
                    />
                  </div>
                )}
              </>
            </div>
          )
        )}
      </div>

      <div className="fixed bottom-6 right-6">
         <div className="w-10 h-10 bg-white border border-gray-200 rounded-full shadow-sm flex items-center justify-center text-blue-500 cursor-pointer hover:bg-gray-50">
            <span className="font-bold">?</span>
         </div>
      </div>

      <Modal
        title="Schedule Post"
        open={isScheduleModalOpen}
        onOk={handleScheduleConfirm}
        onCancel={() => {
          setIsScheduleModalOpen(false);
          setSchedulingPostId(null);
          setSelectedDate(null);
        }}
        okText="Schedule"
        okButtonProps={{ className: 'bg-[#282828] border-none' }}
      >
        <div className="py-4">
          <div className="text-sm font-medium text-gray-700 mb-2">Select Date & Time</div>
          <DatePicker 
            showTime 
            format="MMM D, YYYY h:mm A" 
            className="w-full h-11 rounded-xl border-gray-200"
            onChange={(date) => setSelectedDate(date)}
          />
        </div>
      </Modal>

      {/* Post Preview Modal */}
      <Modal
        open={isPreviewOpen}
        onCancel={() => setIsPreviewOpen(false)}
        footer={null}
        width={500}
        centered
        className="preview-modal-custom"
        bodyStyle={{ padding: 0, overflow: 'hidden', borderRadius: '16px' }}
      >
        {previewPost && (
          <div className="flex flex-col bg-gray-50 min-h-[400px]">
             {/* Header */}
             <div className="p-4 bg-white border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                   <div className="flex -space-x-2">
                      {previewPost.channels.map(ch => (
                        <div key={ch} className="w-8 h-8 rounded-full border-2 border-white bg-gray-50 flex items-center justify-center overflow-hidden">
                           {getPlatformIcon(resolveChannelPlatform(ch))}
                        </div>
                      ))}
                   </div>
                   <div>
                      <div className="text-sm font-bold text-gray-800">Post Preview</div>
                      <div className="text-[10px] text-gray-400 font-medium tracking-wide uppercase">
                         Scheduled for {previewPost.scheduledDate ? new Date(previewPost.scheduledDate).toLocaleDateString() : 'Draft'}
                      </div>
                   </div>
                </div>
                <Button 
                  icon={<EditOutlined />} 
                  className="rounded-lg font-bold text-gray-700"
                  disabled={(previewPost as any).dbStatus === 'PENDING'}
                  onClick={() => router.push(`/compose?postId=${previewPost.id}`)}
                >
                  Edit Post
                </Button>
             </div>

             {/* Content Area */}
             <div className="flex-1 p-6 overflow-y-auto max-h-[70vh]">
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                   {/* Platform Badge */}
                   <div className="px-4 py-2 bg-gray-50/50 border-b border-gray-50 flex items-center justify-between">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Mockup Preview</span>
                      <div className="flex gap-1">
                         {previewPost.channels.map(ch => (
                           <span key={ch} className="opacity-40">{getPlatformIcon(resolveChannelPlatform(ch))}</span>
                         ))}
                      </div>
                   </div>

                   {/* Media Section */}
                   {previewPost.mediaUrls && previewPost.mediaUrls.length > 0 && (
                      <div className="w-full bg-black flex items-center justify-center">
                         <img 
                           src={previewPost.mediaUrls[0]} 
                           alt="Preview" 
                           className="max-w-full h-auto max-h-[400px] object-contain" 
                         />
                      </div>
                   )}

                   {/* Text Section */}
                   <div className="p-4">
                      <div className="flex items-center gap-2 mb-3">
                         <Avatar size="small" src={resolveChannelAvatar(previewPost.channels[0]) || undefined} icon={<UserOutlined />} />
                         <span className="text-sm font-bold text-gray-900">{resolveChannelName(previewPost.channels[0])}</span>
                      </div>
                      <div className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
                         {Object.values(previewPost.channelTexts).find(t => t?.trim()) || previewPost.unifiedText || "No content"}
                      </div>
                      <div className="mt-4 flex flex-wrap gap-1.5">
                         {previewPost.tags.map(tagId => (
                           <Tag key={tagId} style={{ backgroundColor: getTagColor(tagId) + '15', color: getTagColor(tagId) }} className="rounded-full border-none text-[10px] px-2 py-0">
                             {getTagName(tagId)}
                           </Tag>
                         ))}
                      </div>
                   </div>
                </div>
             </div>
          </div>
        )}
      </Modal>

      <style dangerouslySetInnerHTML={{ __html: `
        .preview-modal-custom .ant-modal-content {
          border-radius: 16px !important;
          overflow: hidden !important;
        }
        .preview-modal-custom .ant-modal-close {
          top: 16px !important;
          right: 16px !important;
          background: #f3f4f6 !important;
          border-radius: 50% !important;
        }
        .calendar-no-select .ant-picker-calendar-date-content {
          height: 80px !important;
          overflow-y: auto !important;
          padding: 4px !important;
        }
        .calendar-no-select .ant-picker-cell-selected .ant-picker-calendar-date {
          background: transparent !important;
        }
        .calendar-no-select .ant-picker-cell-selected .ant-picker-calendar-date-value {
          color: #282828 !important;
          font-weight: bold;
        }
        .calendar-no-select .ant-picker-calendar-date:hover {
          background: #F9FAFB !important;
        }
        .calendar-no-select .ant-picker-cell-today .ant-picker-calendar-date-value {
          color: #282828 !important;
          border: 1px solid #e5e7eb;
          background: #f9fafb;
          border-radius: 6px;
          padding: 0 6px;
        }
        /* Hide scrollbars but keep functionality */
        .calendar-no-select .custom-scrollbar-slim,
        .calendar-no-select .ant-picker-calendar-date-content {
          scrollbar-width: none !important; /* Firefox */
          -ms-overflow-style: none !important; /* IE/Edge */
        }
        .calendar-no-select .custom-scrollbar-slim::-webkit-scrollbar,
        .calendar-no-select .ant-picker-calendar-date-content::-webkit-scrollbar {
          display: none !important;
        }
        /* Custom Week View Styling */
        .calendar-week-mode .ant-picker-body table tbody tr {
          display: none;
        }
        .calendar-week-mode .ant-picker-body table tbody tr:has(.ant-picker-cell-selected) {
          display: table-row;
        }
        .calendar-week-mode .ant-picker-body {
          padding-bottom: 12px;
        }
      `}} />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={
      <div className="flex-1 flex items-center justify-center text-gray-400 flex-col gap-4 h-[50vh]">
        <span className="font-medium text-base text-gray-500">Loading Dashboard...</span>
      </div>
    }>
      <DashboardContent />
    </Suspense>
  );
}
