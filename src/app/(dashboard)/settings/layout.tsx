"use client";

import React from 'react';
import { Typography, Menu } from 'antd';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  UserOutlined,
  SafetyCertificateOutlined,
  UserAddOutlined,
  ClockCircleOutlined,
  ArrowLeftOutlined,
  LogoutOutlined,
  LockOutlined,
  GlobalOutlined
} from '@ant-design/icons';

const { Text } = Typography;

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const settingsMenu = [
    {
      label: 'Profile Details',
      path: '/settings/profile-details',
      icon: <UserOutlined />
    },
    {
      label: 'Connected Channels',
      path: '/settings/channels',
      icon: <GlobalOutlined />
    },
    {
      label: 'Roles & Permissions',
      path: '/settings/roles-permission',
      icon: <SafetyCertificateOutlined />
    },
    {
      label: 'Invite Members',
      path: '/settings/invite-members',
      icon: <UserAddOutlined />
    },
    {
      label: 'Security',
      path: '/settings/security',
      icon: <LockOutlined />
    }
  ];

  return (
    <div className="flex h-full min-h-[calc(100vh-32px)] bg-[#F9F9F9]">
      {/* Settings Sub-Sidebar */}
      <div className="w-[240px] border-r border-gray-200/80 p-6 flex flex-col gap-6 bg-white shrink-0 min-h-screen">
        <div>
          <Link 
            href="/dashboard" 
            className="flex items-center gap-2 text-gray-400 hover:text-gray-800 transition-colors font-semibold text-[11px] mb-4 block"
          >
            <ArrowLeftOutlined className="text-[10px]" />
            <span>Back to Dashboard</span>
          </Link>
          <Text className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block mb-1">Organization</Text>
          <Text className="text-xl font-bold text-gray-800 tracking-tight">Settings</Text>
        </div>

        <Menu
          mode="inline"
          selectedKeys={[pathname]}
          style={{ backgroundColor: 'transparent', borderRight: 'none' }}
          className="custom-sidebar-menu"
          items={settingsMenu.map(item => ({
            key: item.path,
            icon: item.icon,
            label: <Link href={item.path}>{item.label}</Link>
          }))}
        />

        {/* Logout at the bottom */}
        <div className="mt-auto pt-4 border-t border-gray-100">
          <div 
            onClick={() => router.push('/login')}
            className="flex items-center py-2 px-3 group/org hover:bg-red-50 rounded-lg transition-colors cursor-pointer block"
          >
            <LogoutOutlined style={{ color: '#EF4444' }} className="mr-2.5 text-[14px] group-hover/org:!text-red-600 transition-colors" />
            <Text type="danger" style={{ color: '#EF4444' }} className="text-xs font-semibold group-hover/org:!text-red-600 transition-colors">Logout</Text>
          </div>
        </div>
      </div>

      {/* Main Settings Content */}
      <div className="flex-1 overflow-y-auto">
        {children}
      </div>
    </div>
  );
}
