"use client";

export const dynamic = 'force-dynamic';

import React, { useState, ReactNode, Suspense } from 'react';
import { Typography, Tabs, Avatar, List, Input, Button, Badge, Space, Tag, Popover, Checkbox } from 'antd';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { 
  SendOutlined, 
  MessageOutlined, 
  SmileOutlined, 
  MoreOutlined,
  HeartOutlined,
  ShareAltOutlined,
  AppstoreOutlined
} from '@ant-design/icons';
import { InstagramIcon, LinkedinIcon, YoutubeIcon } from '@/components/SocialIcons';

const { Title, Text } = Typography;

// Mock Data
const MOCK_POSTS = [
  {
    id: '1',
    platform: 'Instagram',
    channelId: '1',
    username: 'alex_creative',
    content: 'Our new scheduling feature is live! 🚀 Check out the link in bio to start automating your growth.',
    image: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800&auto=format&fit=crop',
    likes: 1240,
    commentsCount: 12,
    timestamp: '2h ago',
    comments: [
      { id: 'c1', user: 'digital_nomad', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=nomad', text: 'This is a game changer for my workflow!', timestamp: '1h ago' },
      { id: 'c2', user: 'marketing_pro', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=pro', text: 'Does it support Reels scheduling?', timestamp: '45m ago' },
      { id: 'c3', user: 'growth_expert', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=expert', text: 'I love the clean UI. Very intuitive.', timestamp: '30m ago' },
    ]
  },
  {
    id: '2',
    platform: 'LinkedIn',
    channelId: '3',
    username: 'Alex Rivera (LinkedIn)',
    content: 'Proud to announce that we\'ve reached 10,000 active users! Thank you to our amazing community for the trust and support. We are just getting started.',
    likes: 850,
    commentsCount: 24,
    timestamp: '5h ago',
    comments: [
      { id: 'c4', user: 'Sarah Johnson', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah', text: 'Congratulations on this milestone! Well deserved.', timestamp: '4h ago' },
      { id: 'c5', user: 'Michael Chen', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Michael', text: 'Excited to see what\'s coming next in the roadmap.', timestamp: '2h ago' },
    ]
  },
  {
    id: '3',
    platform: 'YouTube',
    channelId: '2',
    username: 'Alex Rivera (YouTube)',
    content: 'How to Scale Your Agency in 2024 | Full Masterclass is now available on our channel.',
    image: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&auto=format&fit=crop',
    likes: 3200,
    commentsCount: 156,
    timestamp: '1d ago',
    comments: [
      { id: 'c6', user: 'Agencies Only', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Agencies', text: 'The section on client retention was pure gold.', timestamp: '20h ago' },
      { id: 'c7', user: 'SaaS Builder', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=SaaS', text: 'Best video on the channel so far.', timestamp: '15h ago' },
    ]
  }
];

function CommunityContent() {
  const searchParams = useSearchParams();
  const channelId = searchParams.get('channelId');
  const [replyText, setReplyText] = useState('');
  const [filterChannels, setFilterChannels] = useState<string[]>([]);
  const [replyingToCommentId, setReplyingToCommentId] = useState<string | null>(null);

  const [selectedPostId, setSelectedPostId] = useState('');

  const filteredPosts = MOCK_POSTS.filter(p => {
    if (channelId) return p.channelId === channelId;
    return filterChannels.length === 0 || filterChannels.includes(p.platform.toLowerCase());
  });

  React.useEffect(() => {
    if (filteredPosts.length > 0) {
      setSelectedPostId(filteredPosts[0].id);
    } else {
      setSelectedPostId('');
    }
  }, [channelId, filterChannels]);

  const selectedPost = MOCK_POSTS.find(p => p.id === selectedPostId) || filteredPosts[0];

  const channels = [
    { id: 'instagram', name: 'Instagram', icon: <InstagramIcon className="w-4 h-4 text-[#E1306C]" /> },
    { id: 'linkedin', name: 'LinkedIn', icon: <LinkedinIcon className="w-4 h-4 text-[#0A66C2]" /> },
    { id: 'youtube', name: 'YouTube', icon: <YoutubeIcon className="w-4 h-4 text-[#FF0000]" /> },
  ];

  const getPlatformIcon = (platform: string, size = "w-4 h-4") => {
    switch (platform.toLowerCase()) {
      case 'instagram': return <InstagramIcon className={`${size} text-white`} />;
      case 'linkedin': return <LinkedinIcon className={`${size} text-white`} />;
      case 'youtube': return <YoutubeIcon className={`${size} text-white`} />;
      default: return null;
    }
  };

  const getPlatformColor = (platform: string) => {
    switch (platform.toLowerCase()) {
      case 'instagram': return 'linear-gradient(45deg, #f09433 0%,#e6683c 25%,#dc2743 50%,#cc2366 75%,#bc1888 100%)';
      case 'linkedin': return '#0A66C2';
      case 'youtube': return '#FF0000';
      default: return '#282828';
    }
  };



  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-8 border-b border-gray-100 bg-white">
        <div className="flex items-center justify-between">
          <div>
            <Title level={3} className="!mb-1">Community</Title>
            <Text className="text-gray-500 block">Manage and respond to all your social interactions</Text>
          </div>
                  {!channelId && (
            <div className="flex items-center gap-6">
              <Popover 
                placement="bottomRight"
                trigger="click"
                content={
                  <div className="p-2 min-w-[200px]">
                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-4 px-2">Select Channels</div>
                    <Checkbox.Group 
                      className="flex flex-col gap-3" 
                      value={filterChannels}
                      onChange={(values) => setFilterChannels(values as string[])}
                    >
                      {channels.map(ch => (
                        <Checkbox key={ch.id} value={ch.id} className="flex items-center gap-2 custom-checkbox">
                          <div className="flex items-center gap-2">
                            {ch.icon} <span className="text-sm font-medium text-gray-700">{ch.name}</span>
                          </div>
                        </Checkbox>
                      ))}
                    </Checkbox.Group>
                    {filterChannels.length > 0 && (
                      <div className="mt-4 pt-2 border-t border-gray-100">
                        <Button type="link" size="small" className="text-gray-400 p-0 h-auto text-xs font-bold uppercase tracking-wider" onClick={() => setFilterChannels([])}>
                          Clear Filters
                        </Button>
                      </div>
                    )}
                  </div>
                }
              >
                <div className={`flex items-center gap-1 cursor-pointer transition-colors ${filterChannels.length > 0 ? 'text-[#282828]' : 'text-gray-500 hover:text-gray-900'}`}>
                  <AppstoreOutlined className="text-sm" /> 
                  <span className="font-medium text-xs">Channels</span>
                  {filterChannels.length > 0 && (
                    <Badge count={filterChannels.length} style={{ backgroundColor: '#282828', fontSize: '10px', height: '16px', minWidth: '16px', lineHeight: '16px', boxShadow: 'none' }} />
                  )}
                </div>
              </Popover>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Side: Post List */}
        <div className="w-[400px] border-r border-gray-100 flex flex-col bg-white">
          <div className="flex-1 overflow-y-auto no-scrollbar">
            <List
              dataSource={filteredPosts}
              renderItem={(post) => (
                <div 
                  onClick={() => setSelectedPostId(post.id)}
                  className={`p-5 cursor-pointer transition-all border-b border-gray-50 hover:bg-[#F9F9F9] ${selectedPostId === post.id ? 'bg-[#F3F4F6] border-l-4 border-l-black shadow-inner' : ''}`}
                >
                  <div className="flex gap-4">
                    <div className="relative flex-shrink-0">
                      {post.image ? (
                        <div className="relative w-16 h-16 rounded-xl overflow-hidden shadow-sm">
                          <Image src={post.image} layout="fill" objectFit="cover" alt="Post" />
                        </div>
                      ) : (
                        <div className="w-16 h-16 rounded-xl bg-gray-100 flex items-center justify-center text-gray-400">
                          <MessageOutlined className="text-xl" />
                        </div>
                      )}
                      <div 
                        className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full border-2 border-white flex items-center justify-center shadow-md"
                        style={{ background: getPlatformColor(post.platform) }}
                      >
                        {getPlatformIcon(post.platform, "w-3 h-3")}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start mb-1">
                        <Text className="font-bold text-gray-800 truncate block">{post.username}</Text>
                        <Text className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{post.timestamp}</Text>
                      </div>
                      <Text className="text-xs text-gray-500 line-clamp-2 leading-relaxed mb-2">{post.content}</Text>
                      <div className="flex items-center gap-3">
                        <Badge count={post.commentsCount} color="#F3F4F6" style={{ color: '#6B7280', fontSize: '10px', boxShadow: 'none', border: '1px solid #E5E7EB' }} />
                        <Text className="text-[10px] font-medium text-gray-400 uppercase tracking-widest">Comments</Text>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            />
          </div>
        </div>

        {/* Right Side: Conversation View */}
        <div className="flex-1 flex flex-col bg-[#F9F9F9]">
          {selectedPost ? (
            <>
              {/* Detail Header */}
              <div className="px-8 py-4 bg-white border-b border-gray-100 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-10 h-10 rounded-xl flex items-center justify-center shadow-sm"
                    style={{ background: getPlatformColor(selectedPost.platform) }}
                  >
                    {getPlatformIcon(selectedPost.platform, "w-5 h-5")}
                  </div>
                  <div>
                    <Text className="font-semibold text-gray-800 block leading-tight">{selectedPost.username}</Text>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" />
                      <Text className="text-[10px] font-medium text-gray-500 uppercase tracking-widest">Active Thread</Text>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-8 no-scrollbar">
                {/* Original Post Card */}
                <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 mb-8 max-w-2xl mx-auto">
                  <div className="flex items-center gap-3 mb-4">
                    <Avatar size={40} src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedPost.username}`} />
                    <div>
                      <Text className="font-bold block">{selectedPost.username}</Text>
                      <Text className="text-xs text-gray-400">{selectedPost.timestamp} • {selectedPost.platform}</Text>
                    </div>
                  </div>
                  <Text className="text-gray-700 leading-relaxed block mb-4">{selectedPost.content}</Text>
                  {selectedPost.image && (
                    <div className="relative w-full h-80 rounded-2xl overflow-hidden mb-4 border border-gray-50">
                      <Image src={selectedPost.image} layout="fill" objectFit="cover" alt="Preview" />
                    </div>
                  )}
                  <div className="flex items-center gap-6 pt-4 border-t border-gray-50">
                    <div className="flex items-center gap-2">
                      <HeartOutlined className="text-gray-400 text-lg" />
                      <Text className="text-sm font-bold text-gray-500">{selectedPost.likes}</Text>
                    </div>
                    <div className="flex items-center gap-2">
                      <MessageOutlined className="text-gray-400 text-lg" />
                      <Text className="text-sm font-bold text-gray-500">{selectedPost.commentsCount}</Text>
                    </div>
                  </div>
                </div>

                {/* Comments Thread */}
                <div className="max-w-2xl mx-auto space-y-6 pb-20">
                  <div className="flex items-center justify-between mb-6">
                    <Text className="text-sm font-bold text-gray-400 uppercase tracking-widest">Responses ({selectedPost.comments.length})</Text>
                    <Button type="link" size="small" className="text-xs font-bold uppercase tracking-wider text-gray-500 hover:text-black">Newest First</Button>
                  </div>
                  <div className="space-y-4">
                    {selectedPost.comments.map(comment => (
                      <div key={comment.id} className="flex gap-4 group">
                        <Avatar size={36} src={comment.avatar} className="flex-shrink-0" />
                        <div className="flex-1 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm transition-all group-hover:border-gray-300">
                          <div className="flex justify-between mb-1">
                            <Text className="font-bold text-gray-800 text-sm">{comment.user}</Text>
                            <Text className="text-[10px] text-gray-400 font-bold uppercase">{comment.timestamp}</Text>
                          </div>
                          <Text className="text-sm text-gray-600 block mb-2 leading-relaxed">{comment.text}</Text>
                          <div className="flex items-center gap-4">
                            <Button 
                              type="text" 
                              size="small" 
                              className={`p-0 h-auto text-[11px] font-bold uppercase tracking-wider ${replyingToCommentId === comment.id ? 'text-black' : 'text-gray-400 hover:text-black'}`}
                              onClick={() => {
                                if (replyingToCommentId === comment.id) {
                                  setReplyingToCommentId(null);
                                  setReplyText('');
                                } else {
                                  setReplyingToCommentId(comment.id);
                                  setReplyText(`@${comment.user} `);
                                }
                              }}
                            >
                              {replyingToCommentId === comment.id ? 'Cancel' : 'Reply'}
                            </Button>
                          </div>

                          {replyingToCommentId === comment.id && (
                            <div className="mt-4 flex items-center gap-3 bg-[#F9F9F9] p-2 rounded-xl border border-gray-100 animate-in fade-in slide-in-from-top-1 duration-200">
                              <Input 
                                placeholder={`Reply to ${comment.user}...`} 
                                variant="borderless"
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                className="flex-1 text-sm"
                                autoFocus
                                onPressEnter={() => {
                                  if (replyText.trim()) {
                                    setReplyText('');
                                    setReplyingToCommentId(null);
                                  }
                                }}
                              />
                              <Button 
                                type="primary" 
                                icon={<SendOutlined />} 
                                size="small"
                                className="rounded-lg h-8 w-8 flex items-center justify-center bg-[#282828] hover:bg-[#404040] border-none shadow-sm"
                                onClick={() => {
                                  if (replyText.trim()) {
                                    setReplyText('');
                                    setReplyingToCommentId(null);
                                  }
                                }}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-400 flex-col gap-4">
              <MessageOutlined className="text-6xl opacity-20" />
              <Text className="text-gray-400 font-medium">Select a post to view conversation</Text>
            </div>
          )}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{
        __html: `
          .custom-search .ant-input-wrapper {
            background-color: #F9F9F9;
            border-radius: 12px;
            overflow: hidden;
            border: 1px solid #F3F4F6;
          }
          .custom-search .ant-input {
            background-color: transparent !important;
          }
          .custom-search .ant-input-search-button {
            background-color: transparent !important;
            border: none !important;
            color: #9CA3AF !important;
          }
          .custom-search .ant-input-search-button:hover {
            color: #111827 !important;
          }
        `
      }} />
    </div>
  );
}

export default function CommunityPage() {
  return (
    <Suspense fallback={
      <div className="flex-1 flex items-center justify-center text-gray-400 flex-col gap-4 h-full">
        <span className="font-medium text-base">Loading Community...</span>
      </div>
    }>
      <CommunityContent />
    </Suspense>
  );
}
