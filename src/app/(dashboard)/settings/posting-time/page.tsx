"use client";

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, Suspense } from 'react';
import { Typography, Button, Space, Select, Card, TimePicker, Divider, message, Switch, Tooltip, Spin } from 'antd';
import { 
  ArrowLeftOutlined, 
  PlusOutlined, 
  DeleteOutlined, 
  GlobalOutlined,
  SaveOutlined,
  ClockCircleOutlined,
  CalendarOutlined,
  ThunderboltOutlined
} from '@ant-design/icons';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSettingsStore } from '@/store/settingsStore';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const DAYS_OF_WEEK = [
  { label: 'Sunday', value: '0' },
  { label: 'Monday', value: '1' },
  { label: 'Tuesday', value: '2' },
  { label: 'Wednesday', value: '3' },
  { label: 'Thursday', value: '4' },
  { label: 'Friday', value: '5' },
  { label: 'Saturday', value: '6' },
];

const TIMEZONES = [
  { label: '(GMT+00:00) UTC', value: 'UTC' },
  { label: '(GMT+05:30) Mumbai, Kolkata, New Delhi', value: 'Asia/Kolkata' },
  { label: '(GMT-08:00) Pacific Time', value: 'America/Los_Angeles' },
  { label: '(GMT-05:00) Eastern Time', value: 'America/New_York' },
  { label: '(GMT+01:00) London', value: 'Europe/London' },
  { label: '(GMT+09:00) Tokyo', value: 'Asia/Tokyo' },
];

function PostingTimeContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const channelId = searchParams.get('channelId') || '1';
  const { getSettings, updateSettings } = useSettingsStore();

  const [timezone, setTimezone] = useState('UTC');
  const [slots, setSlots] = useState<Record<string, string[]>>({
    '0': [], '1': [], '2': [], '3': [], '4': [], '5': [], '6': []
  });
  const [bulkTime, setBulkTime] = useState<dayjs.Dayjs | null>(null);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchWorkspaceAndSettings = async () => {
    setLoading(true);
    try {
      const syncRes = await fetch('/api/user/sync', { method: 'POST' });
      if (!syncRes.ok) return;
      const syncData = await syncRes.json();
      const workspace = syncData.user?.workspaces?.[0];
      if (workspace) {
        setWorkspaceId(workspace.id);
        const res = await fetch(`/api/workspaces/${workspace.id}/posting-slots`);
        if (res.ok) {
          const data = await res.json();
          setTimezone(data.timezone || 'UTC');
          setSlots(data.slots || {
            '0': [], '1': [], '2': [], '3': [], '4': [], '5': [], '6': []
          });
        }
      }
    } catch (err) {
      console.error('Failed to load slots:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkspaceAndSettings();
  }, []);

  const handleSave = async () => {
    if (!workspaceId) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/posting-slots`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ timezone, slots }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        updateSettings(channelId, { timezone, slots });
        message.success('Posting times saved successfully');
      } else {
        throw new Error(data.error || 'Failed to save posting times');
      }
    } catch (err: any) {
      message.error(err.message || 'Failed to save posting times');
    } finally {
      setSaving(false);
    }
  };

  const addSlot = (dayKey: string, timeStr: string) => {
    const daySlots = [...(slots[dayKey] || [])];
    if (!daySlots.includes(timeStr)) {
      daySlots.push(timeStr);
      daySlots.sort((a, b) => dayjs(`2000-01-01 ${a}`).diff(dayjs(`2000-01-01 ${b}`)));
      setSlots({ ...slots, [dayKey]: daySlots });
    }
  };

  const removeSlot = (dayKey: string, index: number) => {
    const daySlots = [...(slots[dayKey] || [])];
    daySlots.splice(index, 1);
    setSlots({ ...slots, [dayKey]: daySlots });
  };

  const bulkAddSlot = () => {
    if (!bulkTime) return;
    const timeStr = bulkTime.format('hh:mm A');
    const newSlots = { ...slots };
    DAYS_OF_WEEK.forEach(day => {
      const dayKey = day.value;
      if (!newSlots[dayKey]) newSlots[dayKey] = [];
      if (!newSlots[dayKey].includes(timeStr)) {
        newSlots[dayKey] = [...newSlots[dayKey], timeStr].sort((a, b) => 
          dayjs(`2000-01-01 ${a}`).diff(dayjs(`2000-01-01 ${b}`))
        );
      }
    });
    setSlots(newSlots);
    setBulkTime(null);
    message.success(`Added ${timeStr} to all days`);
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9] pb-20">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-8 py-6 sticky top-0 z-10 shadow-sm">
        <div className="flex items-center justify-between max-w-5xl mx-auto">
          <div className="flex items-center gap-4">
            <Button 
              type="text" 
              icon={<ArrowLeftOutlined />} 
              onClick={() => router.back()}
              className="text-gray-400 hover:text-gray-900"
            />
            <div>
              <Title level={4} className="!mb-0 !font-semibold text-gray-800">Posting Times</Title>
              <Text className="text-[11px] text-gray-400 font-medium uppercase tracking-wider">Manage your automated schedule</Text>
            </div>
          </div>
          <Button 
            type="primary" 
            icon={<SaveOutlined />} 
            onClick={handleSave}
            loading={saving}
            disabled={loading}
            className="bg-[#282828] hover:bg-[#404040] border-none rounded-xl h-10 px-6 font-semibold"
          >
            Save Changes
          </Button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-8 mt-10 space-y-8">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-4">
            <Spin size="large" className="text-gray-500" />
            <Text className="text-gray-400 text-xs font-semibold uppercase tracking-wider block">Syncing posting slots...</Text>
          </div>
        ) : (
          <>
            {/* Timezone Section */}
            <Card className="rounded-3xl border-gray-100 shadow-sm overflow-hidden p-2">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-500">
                  <GlobalOutlined className="text-xl" />
                </div>
                <div className="flex-1">
                  <Text className="text-sm font-semibold text-gray-800 block">Account Timezone</Text>
                  <Text className="text-xs text-gray-400 block mb-4">All posts will be scheduled based on this timezone</Text>
                  <Select 
                    className="w-full max-w-md custom-select"
                    value={timezone}
                    onChange={setTimezone}
                    options={TIMEZONES}
                    size="large"
                  />
                </div>
              </div>
            </Card>

            {/* Bulk Action Section */}
            <Card className="rounded-3xl border-gray-100 shadow-sm overflow-hidden p-2 border-dashed border-2 bg-gray-50/50">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-500">
                  <ThunderboltOutlined className="text-xl" />
                </div>
                <div className="flex-1">
                  <Text className="text-sm font-semibold text-gray-800 block">Bulk Add Slots</Text>
                  <Text className="text-xs text-gray-400 block mb-4">Quickly add a time slot to all days of the week</Text>
                  <Space size="middle">
                    <TimePicker 
                      use12Hours 
                      format="hh:mm A" 
                      value={bulkTime}
                      onChange={setBulkTime}
                      size="large"
                      className="rounded-xl w-48"
                      placeholder="Select time"
                    />
                    <Button 
                      icon={<PlusOutlined />} 
                      onClick={bulkAddSlot}
                      disabled={!bulkTime}
                      className="rounded-xl h-10 px-6 font-semibold border-purple-200 text-purple-600 hover:text-purple-700 hover:border-purple-300"
                    >
                      Add to All Days
                    </Button>
                  </Space>
                </div>
              </div>
            </Card>

            {/* Weekly Slots Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <CalendarOutlined className="text-gray-400" />
                <Text className="text-sm font-bold text-gray-400 uppercase tracking-widest">Weekly Schedule</Text>
              </div>
              
              <div className="grid grid-cols-1 gap-4">
                {DAYS_OF_WEEK.map((day) => (
                  <Card 
                    key={day.value} 
                    className="rounded-2xl border-gray-100 shadow-sm hover:border-gray-200 transition-all p-0"
                    bodyStyle={{ padding: '16px 24px' }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-32">
                        <Text className="font-bold text-gray-800">{day.label}</Text>
                      </div>
                      
                      <div className="flex-1 flex flex-wrap gap-2 items-center">
                        {(slots[day.value] || []).map((time, idx) => (
                          <div 
                            key={`${day.value}-${idx}`}
                            className="group flex items-center gap-2 bg-gray-50 border border-gray-100 px-3 py-1.5 rounded-xl transition-all hover:border-gray-200"
                          >
                            <ClockCircleOutlined className="text-gray-400 text-xs" />
                            <Text className="text-xs font-semibold text-gray-700">{time}</Text>
                            <DeleteOutlined 
                              className="text-gray-300 hover:text-red-500 cursor-pointer ml-1 opacity-0 group-hover:opacity-100 transition-opacity" 
                              onClick={() => removeSlot(day.value, idx)}
                            />
                          </div>
                        ))}
                        
                        <TimePicker 
                          use12Hours 
                          format="hh:mm A" 
                          placeholder="+ Add time"
                          className="border-dashed border-gray-300 rounded-xl bg-transparent hover:border-gray-400 w-32 h-8"
                          suffixIcon={null}
                          allowClear={false}
                          onSelect={(value) => addSlot(day.value, value.format('hh:mm A'))}
                        />
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      <style jsx global>{`
        .custom-select .ant-select-selector {
          border-radius: 12px !important;
          border-color: #F3F4F6 !important;
        }
        .custom-select .ant-select-selection-item {
          font-weight: 500;
          color: #374151;
        }
      `}</style>
    </div>
  );
}

export default function PostingTimePage() {
  return (
    <Suspense fallback={
      <div className="flex-1 flex items-center justify-center text-gray-400 flex-col gap-4 h-[50vh]">
        <span className="font-medium text-base text-gray-500">Loading Posting Times...</span>
      </div>
    }>
      <PostingTimeContent />
    </Suspense>
  );
}
