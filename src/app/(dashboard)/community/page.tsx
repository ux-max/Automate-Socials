"use client";

export const dynamic = 'force-dynamic';

import React, { useState, Suspense, useEffect } from 'react';
import { Typography, Checkbox, Badge, Popover, Button, Input, Avatar, List, Spin } from 'antd';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { 
  SendOutlined, 
  MessageOutlined, 
  AppstoreOutlined,
  HeartOutlined
} from '@ant-design/icons';
import { InstagramIcon, LinkedinIcon, YoutubeIcon, GoogleIcon, FacebookIcon } from '@/components/SocialIcons';

const { Title, Text } = Typography;

function CommunityContent() {
  const searchParams = useSearchParams();
  const channelId = searchParams.get('channelId');
  
  const [currentWorkspaceId, setCurrentWorkspaceId] = useState<string | null>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState('');
  const [filterChannels, setFilterChannels] = useState<string[]>([]);
  const [replyingToCommentId, setReplyingToCommentId] = useState<string | null>(null);
  const [selectedPostId, setSelectedPostId] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);

  useEffect(() => {
    async function fetchCommunityData() {
      setLoading(true);
      try {
        let wid = currentWorkspaceId;
        if (!wid) {
          const syncRes = await fetch('/api/user/sync', { method: 'POST' });
          if (syncRes.ok) {
            const syncData = await syncRes.json();
            wid = syncData.user?.workspaces?.[0]?.id;
            if (wid) setCurrentWorkspaceId(wid);
          }
        }
        
        if (!wid) return;

        const res = await fetch(`/api/workspaces/${wid}/community`);
        const data = await res.json();
        if (Array.isArray(data)) {
          setPosts(data);
          if (data.length > 0 && !selectedPostId) {
            setSelectedPostId(data[0].id);
          }
        }
      } catch (error) {
        console.error('Failed to fetch community data:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchCommunityData();
    // Poll every 30 seconds for new comments
    const intervalId = setInterval(fetchCommunityData, 30000);
    return () => clearInterval(intervalId);
  }, [currentWorkspaceId]);

  const filteredPosts = posts.filter(p => {
    if (channelId) return p.channelIds.includes(channelId);
    return filterChannels.length === 0 || filterChannels.includes(p.platform.toLowerCase());
  });

  React.useEffect(() => {
    if (filteredPosts.length > 0 && !filteredPosts.find(p => p.id === selectedPostId)) {
      setSelectedPostId(filteredPosts[0].id);
    }
  }, [filterChannels, filteredPosts, selectedPostId]);

  const selectedPost = posts.find(p => p.id === selectedPostId) || filteredPosts[0];

  const handleReply = async (commentId: string) => {
    if (!replyText.trim() || !currentWorkspaceId) return;
    setSubmittingReply(true);
    try {
      const res = await fetch(`/api/workspaces/${currentWorkspaceId}/comments/${commentId}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: replyText.trim() })
      });
      if (res.ok) {
        const { reply } = await res.json();
        // Update local state to show the reply immediately
        setPosts(prevPosts => prevPosts.map(p => {
          if (p.id === selectedPostId) {
            const newComments = p.comments.map((c: any) => {
              if (c.id === commentId) {
                return { ...c, replies: [...(c.replies || []), reply] };
              }
              return c;
            });
            return { ...p, comments: newComments };
          }
          return p;
        }));
        setReplyText('');
        setReplyingToCommentId(null);
      } else {
        const err = await res.json();
        alert(`Failed to reply: ${err.error}`);
      }
    } catch (e) {
      console.error(e);
      alert('An error occurred while posting reply');
    } finally {
      setSubmittingReply(false);
    }
  };

  const channels = [
    { id: 'facebook', name: 'Facebook', icon: <FacebookIcon className="w-4 h-4 text-[#1877F2]" /> },
    { id: 'instagram', name: 'Instagram', icon: <InstagramIcon className="w-4 h-4 text-[#E1306C]" /> },
    { id: 'linkedin', name: 'LinkedIn', icon: <LinkedinIcon className="w-4 h-4 text-[#0A66C2]" /> },
    { id: 'youtube', name: 'YouTube', icon: <YoutubeIcon className="w-4 h-4 text-[#FF0000]" /> },
    { id: 'google', name: 'Google Business', icon: <GoogleIcon className="w-4 h-4 text-gray-800" /> },
  ];

  const getPlatformIcon = (platform: string, size = "w-4 h-4") => {
    switch (platform?.toLowerCase()) {
      case 'facebook': return <FacebookIcon className={`${size} text-white`} />;
      case 'instagram': return <InstagramIcon className={`${size} text-white`} />;
      case 'linkedin': return <LinkedinIcon className={`${size} text-white`} />;
      case 'youtube': return <YoutubeIcon className={`${size} text-white`} />;
      case 'google': return <GoogleIcon className={`${size} text-white`} />;
      default: return null;
    }
  };

  const getPlatformColor = (platform: string) => {
    switch (platform?.toLowerCase()) {
      case 'facebook': return '#1877F2';
      case 'instagram': return 'linear-gradient(45deg, #f09433 0%,#e6683c 25%,#dc2743 50%,#cc2366 75%,#bc1888 100%)';
      case 'linkedin': return '#0A66C2';
      case 'youtube': return '#FF0000';
      case 'google': return '#1a73e8';
      default: return '#282828';
    }
  };

  if (loading && posts.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center h-full">
        <Spin size="large" />
      </div>
    );
  }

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
            {filteredPosts.length === 0 ? (
              <div className="p-8 text-center text-gray-400">No posts found</div>
            ) : (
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
                        <Text className="font-bold text-gray-800 truncate block">Post</Text>
                        <Text className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{new Date(post.timestamp).toLocaleDateString()}</Text>
                      </div>
                      <Text className="text-xs text-gray-500 line-clamp-2 leading-relaxed mb-2">{post.content}</Text>
                      <div className="flex items-center gap-3">
                        <Badge count={post.comments.length} color="#F3F4F6" style={{ color: '#6B7280', fontSize: '10px', boxShadow: 'none', border: '1px solid #E5E7EB' }} />
                        <Text className="text-[10px] font-medium text-gray-400 uppercase tracking-widest">Comments</Text>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            />
            )}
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
                    <Text className="font-semibold text-gray-800 block leading-tight capitalize">{selectedPost.platform} Post</Text>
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
                    <div>
                      <Text className="font-bold block capitalize">{selectedPost.platform}</Text>
                      <Text className="text-xs text-gray-400">{new Date(selectedPost.timestamp).toLocaleString()}</Text>
                    </div>
                  </div>
                  <Text className="text-gray-700 leading-relaxed block mb-4 whitespace-pre-wrap">{selectedPost.content}</Text>
                  {selectedPost.image && (
                    <div className="relative w-full h-80 rounded-2xl overflow-hidden mb-4 border border-gray-50">
                      <Image src={selectedPost.image} layout="fill" objectFit="cover" alt="Preview" />
                    </div>
                  )}
                  <div className="flex items-center gap-6 pt-4 border-t border-gray-50">
                    <div className="flex items-center gap-2">
                      <HeartOutlined className="text-gray-400 text-lg" />
                      <Text className="text-sm font-bold text-gray-500">{selectedPost.analytics[0]?.likes || 0}</Text>
                    </div>
                    <div className="flex items-center gap-2">
                      <MessageOutlined className="text-gray-400 text-lg" />
                      <Text className="text-sm font-bold text-gray-500">{selectedPost.comments.length}</Text>
                    </div>
                  </div>
                </div>

                {/* Comments Thread */}
                <div className="max-w-2xl mx-auto space-y-6 pb-20">
                  <div className="flex items-center justify-between mb-6">
                    <Text className="text-sm font-bold text-gray-400 uppercase tracking-widest">Responses ({selectedPost.comments.length})</Text>
                  </div>
                  <div className="space-y-4">
                    {selectedPost.comments.map((comment: any) => (
                      <div key={comment.id} className="flex gap-4 group">
                        <Avatar size={36} src={comment.authorAvatar} className="flex-shrink-0" />
                        <div className="flex-1 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm transition-all group-hover:border-gray-300">
                          <div className="flex justify-between mb-1">
                            <Text className="font-bold text-gray-800 text-sm">{comment.authorName}</Text>
                            <Text className="text-[10px] text-gray-400 font-bold uppercase">{new Date(comment.createdAt).toLocaleString()}</Text>
                          </div>
                          {comment.starRating && (
                            <div className="mb-2 text-yellow-400 text-[10px] flex gap-0.5">
                              {'★'.repeat(comment.starRating)}{'☆'.repeat(5 - comment.starRating)}
                            </div>
                          )}
                          <Text className="text-sm text-gray-600 block mb-2 leading-relaxed">{comment.text}</Text>
                          
                          {/* Render Replies */}
                          {comment.replies && comment.replies.length > 0 && (
                            <div className="mt-4 mb-2 pl-4 border-l-2 border-gray-100 space-y-3">
                              {comment.replies.map((reply: any) => (
                                <div key={reply.id}>
                                  <div className="flex justify-between items-center mb-1">
                                    <Text className="font-bold text-gray-800 text-xs">You (Automate Socials)</Text>
                                    <Text className="text-[10px] text-gray-400 uppercase">{new Date(reply.createdAt).toLocaleString()}</Text>
                                  </div>
                                  <Text className="text-xs text-gray-600 block">{reply.text}</Text>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="flex items-center gap-4 mt-2">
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
                                  setReplyText(`@${comment.authorName} `);
                                }
                              }}
                            >
                              {replyingToCommentId === comment.id ? 'Cancel' : 'Reply'}
                            </Button>
                          </div>

                          {replyingToCommentId === comment.id && (
                            <div className="mt-4 flex items-center gap-3 bg-[#F9F9F9] p-2 rounded-xl border border-gray-100">
                              <Input 
                                placeholder={`Reply to ${comment.authorName}...`} 
                                variant="borderless"
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                className="flex-1 text-sm"
                                autoFocus
                                disabled={submittingReply}
                                onPressEnter={() => handleReply(comment.id)}
                              />
                              <Button 
                                type="primary" 
                                icon={<SendOutlined />} 
                                size="small"
                                loading={submittingReply}
                                className="rounded-lg h-8 w-8 flex items-center justify-center bg-[#282828] hover:bg-[#404040] border-none shadow-sm"
                                onClick={() => handleReply(comment.id)}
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
