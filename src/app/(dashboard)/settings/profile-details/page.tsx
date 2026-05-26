"use client";

import React, { useState } from 'react';
import { Typography, Button, Input, Card, message, Avatar, Upload, Select } from 'antd';
import { 
  ArrowLeftOutlined, 
  SaveOutlined, 
  UserOutlined, 
  MailOutlined, 
  HomeOutlined, 
  GlobalOutlined,
  UploadOutlined
} from '@ant-design/icons';
import { useRouter } from 'next/navigation';

const { Title, Text } = Typography;

export default function ProfileDetailsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState({
    name: 'Alex Rivera',
    email: 'alex.rivera@creative.co',
    orgName: 'Automate Socials',
    industry: 'Marketing Agency',
    timezone: 'UTC'
  });

  const handleSave = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      message.success('Profile details updated successfully');
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9] pb-20">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-8 py-6 sticky top-0 z-10 shadow-sm">
        <div className="flex items-center justify-between max-w-3xl mx-auto">
          <div className="flex items-center gap-4">
            <Button 
              type="text" 
              icon={<ArrowLeftOutlined />} 
              onClick={() => router.back()}
              className="text-gray-400 hover:text-gray-900"
            />
            <div>
              <Title level={4} className="!mb-0 !font-semibold text-gray-800">Profile Details</Title>
              <Text className="text-[11px] text-gray-400 font-medium uppercase tracking-wider">Manage your personal and organizational profile</Text>
            </div>
          </div>
          <Button 
            type="primary" 
            icon={<SaveOutlined />} 
            onClick={handleSave}
            loading={loading}
            className="bg-[#282828] hover:bg-[#404040] border-none rounded-xl h-10 px-6 font-semibold shadow-sm"
          >
            Save Changes
          </Button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-8 mt-10 space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
        <Card className="rounded-3xl border-gray-100 shadow-sm p-6">
          <div className="flex flex-col items-center pb-8 border-b border-gray-100">
            <div className="relative group cursor-pointer mb-4">
              <Avatar 
                size={96} 
                src="https://api.dicebear.com/7.x/avataaars/svg?seed=Automate" 
                className="border border-gray-200 shadow-sm group-hover:opacity-85 transition-opacity"
              />
              <div className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                <UploadOutlined className="text-white text-xl" />
              </div>
            </div>
            <Title level={5} className="!mb-0 text-gray-800 font-bold">{profile.name}</Title>
            <Text type="secondary" className="text-xs">{profile.email}</Text>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-2">Full Name</label>
              <Input 
                prefix={<UserOutlined className="text-gray-400 mr-1" />}
                value={profile.name}
                onChange={e => setProfile({...profile, name: e.target.value})}
                size="large"
                className="rounded-xl border-gray-200 focus:border-[#282828] h-11"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-2">Email Address</label>
              <Input 
                prefix={<MailOutlined className="text-gray-400 mr-1" />}
                value={profile.email}
                onChange={e => setProfile({...profile, email: e.target.value})}
                size="large"
                className="rounded-xl border-gray-200 focus:border-[#282828] h-11"
                disabled
              />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-2">Organization Name</label>
              <Input 
                prefix={<HomeOutlined className="text-gray-400 mr-1" />}
                value={profile.orgName}
                onChange={e => setProfile({...profile, orgName: e.target.value})}
                size="large"
                className="rounded-xl border-gray-200 focus:border-[#282828] h-11"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-2">Industry</label>
              <Select
                value={profile.industry}
                onChange={val => setProfile({...profile, industry: val})}
                size="large"
                className="w-full custom-select"
                options={[
                  { label: 'Marketing Agency', value: 'Marketing Agency' },
                  { label: 'Software & Technology', value: 'Software & Technology' },
                  { label: 'E-commerce & Retail', value: 'E-commerce & Retail' },
                  { label: 'Education', value: 'Education' },
                  { label: 'Healthcare', value: 'Healthcare' },
                  { label: 'Financial Services', value: 'Financial Services' },
                  { label: 'Entertainment & Media', value: 'Entertainment & Media' },
                  { label: 'Real Estate', value: 'Real Estate' },
                  { label: 'Food & Beverage', value: 'Food & Beverage' },
                  { label: 'Other', value: 'Other' },
                ]}
              />
            </div>
          </div>
        </Card>
      </div>

      <style jsx global>{`
        .custom-select .ant-select-selector {
          border-radius: 12px !important;
          border-color: #E5E7EB !important;
          height: 44px !important;
          display: flex !important;
          align-items: center !important;
        }
        .custom-select .ant-select-selection-item {
          font-weight: 500;
          color: #374151;
        }
        .custom-select .ant-select-arrow {
          color: #9CA3AF !important;
        }
      `}</style>
    </div>
  );
}
