"use client";

import React, { useState } from 'react';
import { Typography, Button, Card, Table, Switch, message, Badge } from 'antd';
import { 
  ArrowLeftOutlined, 
  SaveOutlined, 
  SafetyCertificateOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined
} from '@ant-design/icons';
import { useRouter } from 'next/navigation';

const { Title, Text } = Typography;

const ROLES = [
  { 
    name: 'Owner', 
    desc: 'Full account access including billing & org deletion', 
    bgColor: '#FEF3C7', 
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-amber-600">
        <path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7z"/>
        <path d="M5 20h14a1 1 0 0 0 1-1v-1H4v1a1 1 0 0 0 1 1z"/>
      </svg>
    )
  },
  { 
    name: 'Admin', 
    desc: 'Can manage channels, team members, and settings', 
    bgColor: '#F3F4F6', 
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-gray-800">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        <circle cx="12" cy="11" r="2"/>
        <path d="M12 13v3"/>
      </svg>
    )
  },
  { 
    name: 'Editor', 
    desc: 'Can compose, schedule, and delete posts', 
    bgColor: '#EEF2FF', 
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-indigo-600">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
        <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4z"/>
      </svg>
    )
  },
  { 
    name: 'Viewer', 
    desc: 'Can only view analytics and post queue', 
    bgColor: '#F9FAFB', 
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-slate-500">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
        <circle cx="12" cy="12" r="3"/>
      </svg>
    )
  },
];

export default function RolesPermissionPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [permissions, setPermissions] = useState([
    { key: '1', permission: 'Compose Content', admin: true, editor: true, viewer: false },
    { key: '2', permission: 'Publish & Queue Posts', admin: true, editor: true, viewer: false },
    { key: '3', permission: 'Connect Social Channels', admin: true, editor: false, viewer: false },
    { key: '4', permission: 'Invite Team Members', admin: true, editor: false, viewer: false },
    { key: '5', permission: 'Modify Org Settings', admin: true, editor: false, viewer: false },
    { key: '6', permission: 'Access Analytics', admin: true, editor: true, viewer: true },
  ]);

  const handleSave = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      message.success('Roles and permissions saved successfully');
    }, 1000);
  };

  const handleToggle = (key: string, role: 'admin' | 'editor' | 'viewer', checked: boolean) => {
    setPermissions(permissions.map(item => {
      if (item.key === key) {
        return { ...item, [role]: checked };
      }
      return item;
    }));
  };

  const columns = [
    {
      title: <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Permission Capability</span>,
      dataIndex: 'permission',
      key: 'permission',
      render: (text: string) => <Text className="font-semibold text-gray-700">{text}</Text>
    },
    {
      title: <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Admin</span>,
      dataIndex: 'admin',
      key: 'admin',
      align: 'center' as const,
      render: (val: boolean, record: any) => (
        <Switch 
          checked={val} 
          onChange={(checked) => handleToggle(record.key, 'admin', checked)}
          className="custom-switch"
        />
      )
    },
    {
      title: <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Editor</span>,
      dataIndex: 'editor',
      key: 'editor',
      align: 'center' as const,
      render: (val: boolean, record: any) => (
        <Switch 
          checked={val} 
          onChange={(checked) => handleToggle(record.key, 'editor', checked)}
          className="custom-switch"
        />
      )
    },
    {
      title: <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Viewer</span>,
      dataIndex: 'viewer',
      key: 'viewer',
      align: 'center' as const,
      render: (val: boolean, record: any) => (
        <Switch 
          checked={val} 
          onChange={(checked) => handleToggle(record.key, 'viewer', checked)}
          className="custom-switch"
        />
      )
    }
  ];

  return (
    <div className="min-h-screen bg-[#F9F9F9] pb-20">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-8 py-6 sticky top-0 z-10 shadow-sm">
        <div className="flex items-center justify-between max-w-4xl mx-auto">
          <div className="flex items-center gap-4">
            <Button 
              type="text" 
              icon={<ArrowLeftOutlined />} 
              onClick={() => router.back()}
              className="text-gray-400 hover:text-gray-900"
            />
            <div>
              <Title level={4} className="!mb-0 !font-semibold text-gray-800">Roles & Permissions</Title>
              <Text className="text-[11px] text-gray-400 font-medium uppercase tracking-wider">Manage access control scopes for your organization</Text>
            </div>
          </div>
          <Button 
            type="primary" 
            icon={<SaveOutlined />} 
            onClick={handleSave}
            loading={loading}
            className="bg-[#282828] hover:bg-[#404040] border-none rounded-xl h-10 px-6 font-semibold shadow-sm"
          >
            Save Permissions
          </Button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-8 mt-10 space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
        {/* Role Levels Card */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {ROLES.map((role) => (
            <Card key={role.name} className="rounded-2xl border-gray-100 shadow-sm hover:border-gray-200 transition-all p-0 overflow-hidden">
              <div className="p-5 flex flex-col h-full justify-between">
                <div>
                  <div className="w-10 h-10 rounded-xl mb-4 flex items-center justify-center" style={{ backgroundColor: role.bgColor }}>
                    {role.icon}
                  </div>
                  <Badge color="#282828" text={<span className="font-bold text-gray-800 text-sm">{role.name}</span>} />
                  <Text className="text-xs text-gray-400 block mt-2 leading-relaxed">{role.desc}</Text>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Matrix Card */}
        <Card className="rounded-3xl border-gray-100 shadow-sm overflow-hidden p-2">
          <div className="flex items-center gap-3 mb-6 p-4">
            <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
              <SafetyCertificateOutlined className="text-xl" />
            </div>
            <div>
              <Text className="text-sm font-semibold text-gray-800 block">Access Configuration Matrix</Text>
              <Text className="text-xs text-gray-400 block">Fine-tune exactly what each role level is allowed to do</Text>
            </div>
          </div>

          <Table 
            dataSource={permissions} 
            columns={columns} 
            pagination={false}
            className="custom-table"
          />
        </Card>
      </div>

      <style jsx global>{`
        .custom-switch.ant-switch-checked {
          background-color: #282828 !important;
        }
        .custom-table .ant-table {
          background: transparent !important;
        }
        .custom-table .ant-table-thead > tr > th {
          background: #F9FAFB !important;
          border-bottom: 1px solid #F3F4F6 !important;
        }
        .custom-table .ant-table-tbody > tr > td {
          border-bottom: 1px solid #F3F4F6 !important;
          padding: 16px 24px !important;
        }
      `}</style>
    </div>
  );
}
