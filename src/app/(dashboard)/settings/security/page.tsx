"use client";

import React, { useState } from 'react';
import { Typography, Button, Input, Card, message } from 'antd';
import { 
  ArrowLeftOutlined, 
  SaveOutlined, 
  LockOutlined
} from '@ant-design/icons';
import { useRouter } from 'next/navigation';

const { Title, Text } = Typography;

export default function SecurityPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const handleSave = () => {
    if (!passwords.currentPassword) {
      message.error('Please enter your current password');
      return;
    }
    if (!passwords.newPassword) {
      message.error('Please enter a new password');
      return;
    }
    if (passwords.newPassword.length < 6) {
      message.error('New password must be at least 6 characters long');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      message.error('New passwords do not match');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      message.success('Password updated successfully');
      setPasswords({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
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
              <Title level={4} className="!mb-0 !font-semibold text-gray-800">Security</Title>
              <Text className="text-[11px] text-gray-400 font-medium uppercase tracking-wider">Manage your account security and password</Text>
            </div>
          </div>
          <Button 
            type="primary" 
            icon={<SaveOutlined />} 
            onClick={handleSave}
            loading={loading}
            className="bg-[#282828] hover:bg-[#404040] border-none rounded-xl h-10 px-6 font-semibold shadow-sm"
          >
            Update Password
          </Button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-8 mt-10 space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
        <Card className="rounded-3xl border-gray-100 shadow-sm p-6">
          <div className="border-b border-gray-100 pb-4 mb-6">
            <Title level={5} className="!mb-1 text-gray-800 font-bold">Change Password</Title>
            <Text className="text-xs text-gray-400 leading-relaxed block">
              Ensure your account is using a long, random password to stay secure.
            </Text>
          </div>

          <div className="space-y-6 max-w-xl">
            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-2">Current Password</label>
              <Input.Password 
                prefix={<LockOutlined className="text-gray-400 mr-1" />}
                value={passwords.currentPassword}
                onChange={e => setPasswords({...passwords, currentPassword: e.target.value})}
                size="large"
                className="rounded-xl border-gray-200 focus:border-[#282828] h-11"
                placeholder="Enter current password"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-2">New Password</label>
              <Input.Password 
                prefix={<LockOutlined className="text-gray-400 mr-1" />}
                value={passwords.newPassword}
                onChange={e => setPasswords({...passwords, newPassword: e.target.value})}
                size="large"
                className="rounded-xl border-gray-200 focus:border-[#282828] h-11"
                placeholder="Enter new password"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-2">Confirm New Password</label>
              <Input.Password 
                prefix={<LockOutlined className="text-gray-400 mr-1" />}
                value={passwords.confirmPassword}
                onChange={e => setPasswords({...passwords, confirmPassword: e.target.value})}
                size="large"
                className="rounded-xl border-gray-200 focus:border-[#282828] h-11"
                placeholder="Confirm new password"
              />
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
