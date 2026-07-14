"use client";

import React, { useState, useEffect, ReactNode } from 'react';
import { Layout, Menu, Avatar, Button, Typography, Badge, Modal, Popover } from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  CalendarOutlined,
  MessageOutlined,
  LineChartOutlined,
  SettingOutlined,
  UserOutlined,
  SafetyCertificateOutlined,
  UserAddOutlined,
  LogoutOutlined,
  LockOutlined,
  ShoppingOutlined,
  GlobalOutlined
} from '@ant-design/icons';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Image from 'next/image';
import { LinkedinIcon, InstagramIcon, YoutubeIcon, GoogleIcon, FacebookIcon } from '@/components/SocialIcons';

const { Sider, Content } = Layout;
const { Text, Title } = Typography;

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [expandedChannelId, setExpandedChannelId] = useState<string | null>(null);
  const [isOrgExpanded, setIsOrgExpanded] = useState(false);
  const [channels, setChannels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const syncRes = await fetch('/api/user/sync', { method: 'POST' });
      if (!syncRes.ok) return;
      const syncData = await syncRes.json();

      const workspace = syncData.user?.workspaces?.[0];
      if (workspace) {
        const channelsRes = await fetch(`/api/workspaces/${workspace.id}/channels`);
        if (channelsRes.ok) {
          const channelsData = await channelsRes.json();
          setChannels(channelsData.channels || []);
        }
      }
    } catch (err) {
      console.error('Failed to load sidebar channels:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [isConnectModalOpen]);

  const isSettingsPage = pathname.startsWith('/settings');

  return (
    <Layout className="min-h-screen bg-[#F9F9F9]">
      {!isSettingsPage && (
        <Sider
          width={260}
          className="h-screen sticky top-0 border-r border-gray-200"
          style={{ backgroundColor: '#F9F9F9' }}
        >
          <div className="flex flex-col h-full p-4">
            {/* Logo */}
            <div className="flex items-center gap-3 mb-6 px-2">
              <Image src="/Logo.png" alt="Scheduler" width={32} height={32} className="object-contain" />
              <span className="text-xl font-bold text-gray-900 tracking-tight">Scheduler</span>
            </div>

            {/* New Button */}
            <Link href="/compose" className="w-full block mb-6">
              <Button
                type="primary"
                className="w-full h-10 font-medium text-white bg-[#282828] hover:bg-[#404040] border-none rounded-full shadow-sm"
                icon={<PlusOutlined />}
              >
                New
              </Button>
            </Link>

            {/* Main Navigation */}
            <div className="flex-1 overflow-y-auto">
              <Menu
                mode="inline"
                selectedKeys={[pathname]}
                style={{ backgroundColor: 'transparent', borderRight: 'none' }}
                className="custom-sidebar-menu"
                items={[
                  {
                    key: '/ideas',
                    icon: <EditOutlined />,
                    label: <Link href="/ideas">Ideas</Link>,
                  },
                  {
                    key: '/products',
                    icon: <ShoppingOutlined />,
                    label: <Link href="/products">Products</Link>,
                  },
                  {
                    key: '/pages',
                    icon: <GlobalOutlined />,
                    label: <Link href="/pages">Pages</Link>,
                  },
                  {
                    key: '/dashboard',
                    icon: <CalendarOutlined />,
                    label: (
                      <div className="flex justify-between items-center w-full pr-2">
                        <Link href="/dashboard">Publish</Link>
                        <Badge count={0} showZero color="#E5E7EB" style={{ color: '#4B5563', boxShadow: 'none' }} />
                      </div>
                    ),
                  },
                  {
                    key: '/community',
                    icon: <MessageOutlined />,
                    label: (
                      <div className="flex justify-between items-center w-full pr-2">
                        <Link href="/community">Community</Link>
                        <Badge count={59} color="#E5E7EB" style={{ color: '#4B5563', boxShadow: 'none' }} />
                      </div>
                    ),
                  },
                  {
                    key: '/analytics',
                    icon: <LineChartOutlined />,
                    label: <Link href="/analytics">Analytics</Link>,
                  },
                ]}
              />

              {/* Channels List */}
              <div className="mt-8 px-4">
                <div className="flex items-center justify-between mb-3">
                  <Text type="secondary" className="text-xs uppercase tracking-wider font-semibold block">Channels</Text>
                  <Button
                    type="text"
                    size="small"
                    icon={<PlusOutlined className="text-gray-400" />}
                    className="hover:bg-gray-200 flex items-center justify-center rounded-md"
                    onClick={() => setIsConnectModalOpen(true)}
                  />
                </div>
                <div className="space-y-1">
                  {loading ? (
                    <div className="py-2 px-2 text-center">
                      <Text className="text-xs text-gray-400 font-medium">Loading channels...</Text>
                    </div>
                  ) : channels.length === 0 ? (
                    <div className="py-4 px-2 text-center border border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                      <Text className="text-xs text-gray-400 font-medium block mb-2">No channels connected</Text>
                      <Button
                        type="link"
                        size="small"
                        onClick={() => setIsConnectModalOpen(true)}
                        className="text-xs font-bold uppercase tracking-wider text-gray-600 hover:text-black p-0 h-auto"
                      >
                        Connect Channel
                      </Button>
                    </div>
                  ) : (
                    channels.map((channel) => {
                      let platformIcon = null;
                      let platformColor = '#0A66C2';
                      if (channel.platform === 'linkedin') {
                        platformIcon = <LinkedinIcon className="text-white w-2.5 h-2.5" />;
                        platformColor = '#0A66C2';
                      } else if (channel.platform === 'instagram') {
                        platformIcon = <InstagramIcon className="text-white w-2.5 h-2.5" />;
                        platformColor = '#E1306C';
                      } else if (channel.platform === 'youtube') {
                        platformIcon = <YoutubeIcon className="text-white w-2.5 h-2.5" />;
                        platformColor = '#FF0000';
                      }

                      const channelAvatar = channel.profilePic || `https://api.dicebear.com/7.x/avataaars/svg?seed=${channel.id}`;

                      return (
                        <div key={channel.id} className="flex flex-col">
                          <div
                            onClick={() => setExpandedChannelId(expandedChannelId === channel.id ? null : channel.id)}
                            className={`flex items-center justify-between py-2 px-2 hover:bg-gray-100 rounded-lg cursor-pointer transition-all group ${expandedChannelId === channel.id ? 'bg-gray-50' : ''}`}
                          >
                            <div className="flex items-center gap-3">
                              <div className="relative">
                                <Avatar size={34} src={channelAvatar} className="border border-gray-100 shadow-sm group-hover:border-gray-200 transition-all" />
                                <div
                                  className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white flex items-center justify-center shadow-md transition-transform group-hover:scale-110"
                                  style={{
                                    background: channel.platform === 'instagram'
                                      ? 'linear-gradient(45deg, #f09433 0%,#e6683c 25%,#dc2743 50%,#cc2366 75%,#bc1888 100%)'
                                      : platformColor
                                  }}
                                >
                                  {platformIcon}
                                </div>
                              </div>
                              <Text className="text-sm font-medium text-gray-600 group-hover:text-gray-900 transition-colors truncate w-32" title={channel.username}>{channel.username}</Text>
                            </div>
                            <Text type="secondary" className={`text-[10px] font-bold transition-colors ${expandedChannelId === channel.id ? 'text-gray-900' : 'text-gray-400 group-hover:text-gray-600'}`}>0</Text>
                          </div>

                          {/* Sub-menu tree structure with animation */}
                          <div className={`overflow-hidden transition-all duration-300 ease-in-out ${expandedChannelId === channel.id ? 'max-h-32 opacity-100' : 'max-h-0 opacity-0'}`}>
                            <div className="ml-6 border-l border-gray-200 mt-0.5 space-y-0 pb-1">
                              <Link
                                href={`/dashboard?channelId=${channel.id}`}
                                className="relative flex items-center py-2 pl-4 group/sub hover:bg-gray-100 rounded-r-lg transition-colors"
                              >
                                <div className="absolute left-0 top-0 bottom-0 w-3 h-[50%] border-b border-gray-200 rounded-bl-lg"></div>
                                <div className="flex items-center gap-2">
                                  <CalendarOutlined style={{ color: '#4B5563' }} className="text-[14px] group-hover/sub:!text-gray-900 transition-colors" />
                                  <Text className="text-sm font-medium text-gray-600 group-hover/sub:text-gray-900 transition-colors">Publish</Text>
                                </div>
                              </Link>
                              <Link
                                href={`/community?channelId=${channel.id}`}
                                className="relative flex items-center py-2 pl-4 group/sub hover:bg-gray-100 rounded-r-lg transition-colors"
                              >
                                <div className="absolute left-0 top-[-10px] h-[20px] w-3 border-b border-gray-200 rounded-bl-lg"></div>
                                <div className="flex items-center gap-2">
                                  <MessageOutlined style={{ color: '#4B5563' }} className="text-[14px] group-hover/sub:!text-gray-900 transition-colors" />
                                  <Text className="text-sm font-medium text-gray-600 group-hover/sub:text-gray-900 transition-colors">Community</Text>
                                </div>
                              </Link>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Organization block */}
            <div className="mt-auto pt-4 border-t border-gray-200">
              <div
                onClick={() => setIsOrgExpanded(!isOrgExpanded)}
                className="flex items-center justify-between cursor-pointer hover:bg-gray-100 p-2 rounded-lg transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Avatar className="bg-blue-600" icon={<UserOutlined />} />
                  <div className="flex flex-col">
                    <Text strong className="text-sm leading-tight">My Organization</Text>
                    <Text type="secondary" className="text-xs">Team Plan</Text>
                  </div>
                </div>
                <SettingOutlined className={`text-gray-400 hover:text-gray-600 transition-transform duration-300 ${isOrgExpanded ? 'rotate-90' : ''}`} />
              </div>

              {/* Inline Sub-menu options */}
              <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isOrgExpanded ? 'max-h-60 mt-2 opacity-100' : 'max-h-0 opacity-0'}`}>
                <div className="space-y-1 pl-1">
                  {/* Profile Details */}
                  <Link
                    href="/settings/profile-details"
                    className="flex items-center py-2 px-3 group hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <UserOutlined style={{ color: '#4B5563' }} className="mr-2.5 text-[14px] group-hover:text-gray-900 transition-colors" />
                    <Text className="text-xs font-semibold text-gray-600 group-hover:text-gray-900 transition-colors">Profile Details</Text>
                  </Link>

                  {/* Roles and Permission */}
                  <Link
                    href="/settings/roles-permission"
                    className="flex items-center py-2 px-3 group hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <SafetyCertificateOutlined style={{ color: '#4B5563' }} className="mr-2.5 text-[14px] group-hover:text-gray-900 transition-colors" />
                    <Text className="text-xs font-semibold text-gray-600 group-hover:text-gray-900 transition-colors">Roles & Permissions</Text>
                  </Link>

                  {/* Invite Members */}
                  <Link
                    href="/settings/invite-members"
                    className="flex items-center py-2 px-3 group hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <UserAddOutlined style={{ color: '#4B5563' }} className="mr-2.5 text-[14px] group-hover:text-gray-900 transition-colors" />
                    <Text className="text-xs font-semibold text-gray-600 group-hover:text-gray-900 transition-colors">Invite Members</Text>
                  </Link>

                  {/* Security */}
                  <Link
                    href="/settings/security"
                    className="flex items-center py-2 px-3 group hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <LockOutlined style={{ color: '#4B5563' }} className="mr-2.5 text-[14px] group-hover:text-gray-900 transition-colors" />
                    <Text className="text-xs font-semibold text-gray-600 group-hover:text-gray-900 transition-colors">Security</Text>
                  </Link>

                  {/* Logout */}
                  <div
                    onClick={() => router.push('/login')}
                    className="flex items-center py-2 px-3 group hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <LogoutOutlined style={{ color: '#EF4444' }} className="mr-2.5 text-[14px] group-hover:text-red-600 transition-colors" />
                    <Text type="danger" style={{ color: '#EF4444' }} className="text-xs font-semibold group-hover:text-red-600 transition-colors">Logout</Text>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Sider>
      )}

      <Layout className="bg-transparent" style={{ padding: isSettingsPage ? 0 : '16px' }}>
        <Content
          className={`bg-white ${
            pathname === '/dashboard' || pathname === '/ideas' || pathname === '/community' || pathname === '/analytics'
              ? 'overflow-hidden'
              : 'overflow-y-auto'
          }`}
          style={{
            height: isSettingsPage ? '100vh' : 'calc(100vh - 32px)',
            borderRadius: isSettingsPage ? 0 : '16px',
            border: isSettingsPage ? 'none' : '1px solid #E5E7EB',
            boxShadow: isSettingsPage ? 'none' : '0 1px 2px 0 rgba(0, 0, 0, 0.05)'
          }}
        >
          {children}
        </Content>
      </Layout>

      <Modal
        title={null}
        open={isConnectModalOpen}
        onCancel={() => setIsConnectModalOpen(false)}
        footer={null}
        centered
        width={720}
        styles={{
          mask: { backdropFilter: 'blur(4px)' },
          body: { padding: 0 }
        }}
        closeIcon={<PlusOutlined className="text-gray-400 rotate-45 hover:text-gray-600 transition-colors text-lg" />}
      >
        <div className="p-12">
          <div className="text-center mb-10">
            <Title level={3} className="!text-gray-900 !m-0 font-bold tracking-tight">Connect a New Channel</Title>
            <Text className="text-gray-400 mt-2 block">Choose a platform to start automating your socials</Text>
          </div>

          <div className="grid grid-cols-3 gap-6">
            {[
              { name: 'Facebook', icon: <FacebookIcon className="w-8 h-8 text-white" />, color: '#1877F2', desc: 'Page' },
              { name: 'Instagram', icon: <InstagramIcon className="w-8 h-8 text-white" />, color: '#E1306C', desc: 'Business, Creator, or Personal' },
              { name: 'LinkedIn', icon: <LinkedinIcon className="w-8 h-8 text-white" />, color: '#0A66C2', desc: 'Page or Profile' },
              { name: 'Google Business', icon: <GoogleIcon className="w-8 h-8 text-white" />, color: '#FFFFFF', isWhiteBg: true, desc: 'Google Business Profile' },
              { name: 'YouTube', icon: <YoutubeIcon className="w-8 h-8 text-white" />, color: '#FF0000', desc: 'Channel' },
            ].map((platform) => (
              <div
                key={platform.name}
                onClick={() => {
                  if (platform.name === 'LinkedIn') {
                    window.location.href = '/api/auth/linkedin';
                  } else if (platform.name === 'Instagram') {
                    window.location.href = '/api/auth/instagram';
                  } else if (platform.name === 'Google Business') {
                    window.location.href = '/api/auth/google';
                  } else if (platform.name === 'Facebook') {
                    window.location.href = '/api/auth/facebook';
                  } else {
                    alert(`${platform.name} integration is coming soon!`);
                  }
                }}
                className="flex flex-col items-center justify-between p-6 bg-[#F9F9F9] border border-gray-100 rounded-3xl transition-all cursor-pointer text-center h-[280px] hover:border-gray-300 hover:shadow-sm"
              >
                <div className="flex flex-col items-center flex-1 justify-center">
                  <div
                    className={`w-16 h-16 rounded-2xl mb-4 flex items-center justify-center shadow-lg transition-transform ${platform.isWhiteBg ? 'border border-gray-100 shadow-md' : ''}`}
                    style={{
                      background: platform.name === 'Instagram'
                        ? 'linear-gradient(45deg, #f09433 0%,#e6683c 25%,#dc2743 50%,#cc2366 75%,#bc1888 100%)'
                        : platform.color
                    }}
                  >
                    {platform.icon}
                  </div>
                  <div className="font-bold text-gray-800 text-lg mb-1">{platform.name}</div>
                  <div className="text-[10px] text-gray-400 font-bold leading-tight px-1 uppercase tracking-wider h-[40px] flex items-center justify-center">{platform.desc}</div>
                </div>
                <Button
                  block
                  className="rounded-xl font-bold text-[11px] uppercase tracking-wider h-10 border-gray-200 hover:border-gray-800 hover:text-gray-800 transition-all mt-4"
                >
                  Connect
                </Button>
              </div>
            ))}
          </div>
        </div>
      </Modal>

    </Layout>
  );
}
