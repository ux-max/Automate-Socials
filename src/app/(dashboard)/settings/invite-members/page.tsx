"use client";

import React, { useState } from 'react';
import { Typography, Button, Input, Select, Card, Table, Tag, Avatar, message, Space } from 'antd';
import { 
  ArrowLeftOutlined, 
  UserAddOutlined, 
  MailOutlined,
  DeleteOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined
} from '@ant-design/icons';
import { useRouter } from 'next/navigation';

const { Title, Text } = Typography;

interface TeamMember {
  key: string;
  name: string;
  email: string;
  role: string;
  status: 'Active' | 'Pending';
  avatar: string;
}

export default function InviteMembersPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [roleSelect, setRoleSelect] = useState('Editor');

  const [team, setTeam] = useState<TeamMember[]>([
    { key: '1', name: 'Alex Rivera', email: 'alex.rivera@creative.co', role: 'Owner', status: 'Active', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex' },
    { key: '2', name: 'Jane Smith', email: 'jane.smith@creative.co', role: 'Admin', status: 'Active', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jane' },
    { key: '3', name: 'John Doe', email: 'john.doe@creative.co', role: 'Editor', status: 'Active', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=John' },
  ]);

  const handleSendInvite = () => {
    if (!emailInput.trim()) {
      message.warning('Please enter an email address');
      return;
    }
    
    // Quick simple validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailInput)) {
      message.error('Please enter a valid email address');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      const newMember: TeamMember = {
        key: Date.now().toString(),
        name: emailInput.split('@')[0],
        email: emailInput,
        role: roleSelect,
        status: 'Pending',
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${emailInput}`
      };
      setTeam([...team, newMember]);
      setEmailInput('');
      message.success(`Invitation successfully sent to ${emailInput}`);
    }, 1000);
  };

  const handleRemove = (key: string) => {
    setTeam(team.filter(item => item.key !== key));
    message.success('Member removed successfully');
  };

  const columns = [
    {
      title: <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Member</span>,
      key: 'member',
      render: (_: any, record: TeamMember) => (
        <div className="flex items-center gap-3">
          <Avatar src={record.avatar} className="border border-gray-100 shadow-sm" />
          <div>
            <Text className="font-semibold text-gray-800 block leading-tight">{record.name}</Text>
            <Text className="text-xs text-gray-400">{record.email}</Text>
          </div>
        </div>
      )
    },
    {
      title: <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Role</span>,
      dataIndex: 'role',
      key: 'role',
      render: (role: string) => {
        const color = role === 'Owner' ? 'purple' : role === 'Admin' ? 'blue' : role === 'Editor' ? 'green' : 'gray';
        return <Tag color={color} className="font-semibold px-2 py-0.5 rounded-full border-none">{role}</Tag>;
      }
    },
    {
      title: <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Status</span>,
      dataIndex: 'status',
      key: 'status',
      render: (status: 'Active' | 'Pending') => (
        <Tag 
          icon={status === 'Active' ? <CheckCircleOutlined /> : <ClockCircleOutlined />} 
          color={status === 'Active' ? 'success' : 'warning'}
          className="font-semibold px-2 py-0.5 rounded-full border-none"
        >
          {status}
        </Tag>
      )
    },
    {
      title: '',
      key: 'action',
      align: 'right' as const,
      render: (_: any, record: TeamMember) => (
        record.role !== 'Owner' && (
          <Button 
            type="text" 
            danger 
            icon={<DeleteOutlined />} 
            onClick={() => handleRemove(record.key)}
            className="hover:bg-red-50 rounded-xl"
          />
        )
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
              <Title level={4} className="!mb-0 !font-semibold text-gray-800">Invite Members</Title>
              <Text className="text-[11px] text-gray-400 font-medium uppercase tracking-wider">Expand your organization and collaborate with others</Text>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-8 mt-10 space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
        {/* Invitation Form Card */}
        <Card className="rounded-3xl border-gray-100 shadow-sm p-2 border-dashed border-2 bg-gray-50/50">
          <div className="flex items-start gap-4 p-4">
            <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center text-green-600">
              <UserAddOutlined className="text-xl" />
            </div>
            <div className="flex-1">
              <Text className="text-sm font-semibold text-gray-800 block">Invite Team Member</Text>
              <Text className="text-xs text-gray-400 block mb-4">Send an invitation email to collaborate on your workspace</Text>
              
              <div className="flex flex-col sm:flex-row gap-4 items-center">
                <Input 
                  placeholder="name@company.com" 
                  prefix={<MailOutlined className="text-gray-400 mr-1" />}
                  value={emailInput}
                  onChange={e => setEmailInput(e.target.value)}
                  size="large"
                  className="rounded-xl border-gray-200 focus:border-[#282828] h-11 flex-1"
                />
                <Select 
                  value={roleSelect}
                  onChange={setRoleSelect}
                  size="large"
                  className="rounded-xl w-36"
                  options={[
                    { label: 'Admin', value: 'Admin' },
                    { label: 'Editor', value: 'Editor' },
                    { label: 'Viewer', value: 'Viewer' },
                  ]}
                />
                <Button 
                  type="primary"
                  onClick={handleSendInvite}
                  loading={loading}
                  className="bg-[#282828] hover:bg-[#404040] border-none rounded-xl h-11 px-6 font-semibold shadow-sm w-full sm:w-auto"
                >
                  Send Invitation
                </Button>
              </div>
            </div>
          </div>
        </Card>

        {/* Directory Table */}
        <Card className="rounded-3xl border-gray-100 shadow-sm overflow-hidden p-2">
          <div className="p-4 border-b border-gray-50">
            <Text className="text-sm font-bold text-gray-400 uppercase tracking-wider">Workspace Members Directory</Text>
          </div>
          <Table 
            dataSource={team} 
            columns={columns} 
            pagination={false}
            className="custom-table"
          />
        </Card>
      </div>

      <style jsx global>{`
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
