"use client";

import React, { useState, useEffect } from 'react';
import { Typography, Button, Card, message, Avatar, Modal, Spin } from 'antd';
import { 
  ArrowLeftOutlined, 
  DisconnectOutlined, 
  LinkOutlined, 
  UserOutlined,
  CheckCircleFilled,
  ExclamationCircleOutlined,
  GlobalOutlined
} from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import { LinkedinIcon, InstagramIcon, YoutubeIcon, GoogleIcon, FacebookIcon } from '@/components/SocialIcons';

const { Title, Text } = Typography;

interface SocialPlatform {
  key: string;
  name: string;
  icon: React.ReactNode;
  color: string;
  desc: string;
  isWhiteBg?: boolean;
}

const SUPPORTED_PLATFORMS: SocialPlatform[] = [
  { key: 'facebook', name: 'Facebook', icon: <FacebookIcon className="w-6 h-6 text-white" />, color: '#1877F2', desc: 'Facebook Page connection' },
  { key: 'instagram', name: 'Instagram', icon: <InstagramIcon className="w-6 h-6 text-white" />, color: '#E1306C', desc: 'Instagram Business connection' },
  { key: 'linkedin', name: 'LinkedIn', icon: <LinkedinIcon className="w-6 h-6 text-white" />, color: '#0A66C2', desc: 'LinkedIn Profile or Page' },
  { key: 'google', name: 'Google Business', icon: <GoogleIcon className="w-6 h-6 text-white" />, color: '#FFFFFF', isWhiteBg: true, desc: 'Google Business Profile' },
  { key: 'youtube', name: 'YouTube', icon: <YoutubeIcon className="w-6 h-6 text-white" />, color: '#FF0000', desc: 'YouTube Channel connection' }
];

export default function ConnectedChannelsPage() {
  const router = useRouter();
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [connectedChannels, setConnectedChannels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [disconnectingId, setDisconnectingId] = useState<string | null>(null);

  const fetchWorkspaceAndChannels = async () => {
    setLoading(true);
    try {
      const syncRes = await fetch('/api/user/sync', { method: 'POST' });
      if (!syncRes.ok) {
        message.error('Failed to sync user session');
        setLoading(false);
        return;
      }
      const syncData = await syncRes.json();
      const workspace = syncData.user?.workspaces?.[0];
      if (workspace) {
        setWorkspaceId(workspace.id);
        const channelsRes = await fetch(`/api/workspaces/${workspace.id}/channels`);
        if (channelsRes.ok) {
          const channelsData = await channelsRes.json();
          setConnectedChannels(channelsData.channels || []);
        } else {
          message.error('Failed to load connected channels');
        }
      } else {
        message.error('No workspace found');
      }
    } catch (err: any) {
      message.error(err.message || 'An error occurred loading settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkspaceAndChannels();
  }, []);

  const handleConnect = (platformKey: string) => {
    if (platformKey === 'youtube') {
      Modal.info({
        title: 'YouTube Integration',
        content: 'YouTube Shorts scheduling integration is coming soon in the next update!',
        centered: true,
        okButtonProps: { className: 'bg-[#282828] hover:bg-[#404040] border-none rounded-xl' }
      });
      return;
    }
    
    // Redirect to backend trigger URL
    window.location.href = `/api/auth/${platformKey}`;
  };

  const handleDisconnect = (channelId: string, name: string) => {
    Modal.confirm({
      title: 'Disconnect Social Channel',
      icon: <ExclamationCircleOutlined className="text-red-500" />,
      content: `Are you sure you want to disconnect "${name}"? You will not be able to schedule new posts to this profile unless you reconnect it.`,
      okText: 'Yes, Disconnect',
      okType: 'danger',
      cancelText: 'Cancel',
      centered: true,
      onOk: async () => {
        setDisconnectingId(channelId);
        try {
          const res = await fetch(`/api/workspaces/${workspaceId}/channels?channelId=${channelId}`, {
            method: 'DELETE'
          });
          const data = await res.json();
          if (res.ok && data.success) {
            message.success('Social channel disconnected successfully');
            // Refresh list
            setConnectedChannels(prev => prev.filter(c => c.id !== channelId));
          } else {
            throw new Error(data.error || 'Failed to delete channel');
          }
        } catch (err: any) {
          message.error(err.message || 'Failed to disconnect channel');
        } finally {
          setDisconnectingId(null);
        }
      }
    });
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9] pb-20">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-8 py-6 sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-4 max-w-3xl mx-auto">
          <Button 
            type="text" 
            icon={<ArrowLeftOutlined />} 
            onClick={() => router.back()}
            className="text-gray-400 hover:text-gray-900"
          />
          <div>
            <Title level={4} className="!mb-0 !font-semibold text-gray-800">Connected Channels</Title>
            <Text className="text-[11px] text-gray-400 font-medium uppercase tracking-wider">Link and manage your social network connections</Text>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-8 mt-10 space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
        <Card className="rounded-3xl border-gray-100 shadow-sm p-2">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-4">
              <Spin indicator={<GlobalOutlined className="text-3xl text-gray-500 animate-spin" />} />
              <Text className="text-gray-400 text-xs font-semibold uppercase tracking-wider">Syncing channels...</Text>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {SUPPORTED_PLATFORMS.map((platform) => {
                // Find if there is a connected record for this platform key
                const match = connectedChannels.find(c => c.platform === (platform.key === 'google' ? 'google' : platform.key));
                const isConnected = !!match;

                return (
                  <div key={platform.key} className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 first:pt-4 last:pb-4">
                    {/* Platform Icon & Status Info */}
                    <div className="flex items-start gap-4">
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-md shrink-0 ${platform.isWhiteBg ? 'border border-gray-200 shadow-sm' : ''}`}
                        style={{
                          background: platform.key === 'instagram'
                            ? 'linear-gradient(45deg, #f09433 0%,#e6683c 25%,#dc2743 50%,#cc2366 75%,#bc1888 100%)'
                            : platform.color
                        }}
                      >
                        {platform.icon}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-800 text-[15px]">{platform.name}</span>
                          {isConnected ? (
                            <span className="flex items-center gap-1 text-xs text-green-600 font-bold bg-green-50 px-2 py-0.5 rounded-full border border-green-100">
                              <CheckCircleFilled className="text-[10px]" /> Connected
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400 font-bold bg-gray-50 px-2 py-0.5 rounded-full border border-gray-100">
                              Not Connected
                            </span>
                          )}
                        </div>
                        <Text type="secondary" className="text-xs mt-0.5 block">{platform.desc}</Text>
                        
                        {/* Connected Account details */}
                        {isConnected && (
                          <div className="mt-2.5 flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-xl py-1.5 px-3 w-max max-w-full">
                            <Avatar 
                              size={20} 
                              src={match.profilePic || undefined} 
                              icon={<UserOutlined />} 
                              className="bg-blue-100 text-blue-600"
                            />
                            <span className="text-xs font-semibold text-gray-700 truncate max-w-[200px]">{match.username}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action Button */}
                    <div className="flex items-center self-end sm:self-center shrink-0">
                      {isConnected ? (
                        <Button 
                          type="text" 
                          danger
                          icon={<DisconnectOutlined />} 
                          onClick={() => handleDisconnect(match.id, match.username)}
                          loading={disconnectingId === match.id}
                          className="hover:bg-red-50 font-semibold text-xs h-9 rounded-xl flex items-center gap-1.5 px-4"
                        >
                          Disconnect
                        </Button>
                      ) : (
                        <Button 
                          type="primary" 
                          ghost={platform.key !== 'youtube'}
                          disabled={platform.key === 'youtube'}
                          icon={<LinkOutlined />} 
                          onClick={() => handleConnect(platform.key)}
                          className={`font-semibold text-xs h-9 rounded-xl flex items-center gap-1.5 px-4 ${platform.key === 'youtube' ? 'bg-gray-100 border-none text-gray-400' : 'text-blue-600 border-blue-200 hover:border-blue-400 hover:bg-blue-50/30'}`}
                        >
                          Connect
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
