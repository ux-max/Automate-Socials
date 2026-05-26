"use client";

import { useState } from 'react';
import { Steps, Button, Form, Input, Select, Typography, Checkbox, TimePicker, Card, Space, message } from 'antd';
import { 
  PlusOutlined,
  DeleteOutlined, 
  GlobalOutlined, 
  ClockCircleOutlined, 
  CalendarOutlined, 
  ThunderboltOutlined 
} from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import { useSettingsStore } from '@/store/settingsStore';
import dayjs from 'dayjs';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;

const platforms = [
  { 
    id: 'instagram', 
    name: 'Instagram', 
    iconUrl: '/Instagram.png', 
    bgConnected: 'bg-rose-50/50', 
    borderConnected: 'border-rose-400' 
  },
  { 
    id: 'twitter', 
    name: 'Twitter/X', 
    iconUrl: '/X.png', 
    bgConnected: 'bg-gray-50', 
    borderConnected: 'border-gray-900' 
  },
  { 
    id: 'linkedin', 
    name: 'LinkedIn', 
    iconUrl: '/LinkedIn.png', 
    bgConnected: 'bg-blue-50/50', 
    borderConnected: 'border-blue-500' 
  },
];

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

const DEFAULT_SLOTS = {
  '0': ['10:00 AM', '02:00 PM', '06:00 PM'],
  '1': ['10:00 AM', '02:00 PM', '06:00 PM'],
  '2': ['10:00 AM', '02:00 PM', '06:00 PM'],
  '3': ['10:00 AM', '02:00 PM', '06:00 PM'],
  '4': ['10:00 AM', '02:00 PM', '06:00 PM'],
  '5': ['10:00 AM', '02:00 PM', '06:00 PM'],
  '6': ['10:00 AM', '02:00 PM', '06:00 PM'],
};

export default function OnboardingPage() {
  const [current, setCurrent] = useState(0);
  const [connected, setConnected] = useState<string[]>([]);
  const { updateSettings } = useSettingsStore();

  const [timezone, setTimezone] = useState('UTC');
  const [slots, setSlots] = useState<Record<string, string[]>>(JSON.parse(JSON.stringify(DEFAULT_SLOTS)));
  const [bulkTime, setBulkTime] = useState<dayjs.Dayjs | null>(null);

  const router = useRouter();

  const next = () => setCurrent(current + 1);
  const prev = () => setCurrent(current - 1);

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

  const toggleConnect = (id: string) => {
    if (connected.includes(id)) {
      setConnected(connected.filter(p => p !== id));
    } else {
      setConnected([...connected, id]);
    }
  };

  const handleFinish = () => {
    ['1', '2', '3'].forEach(id => {
      updateSettings(id, { timezone, slots });
    });
    router.push('/dashboard');
  };

  const steps = [
    {
      title: 'Profile Setup',
      content: (
        <Form layout="vertical" size="large" className="mt-8 max-w-md mx-auto">
          <Form.Item label="Workspace Name" required>
            <Input placeholder="e.g. Acme Corp" />
          </Form.Item>
          <Form.Item label="Industry" required>
            <Select placeholder="Select your industry">
              <Option value="marketing">Marketing & Advertising</Option>
              <Option value="ecommerce">E-commerce</Option>
              <Option value="tech">Technology / SaaS</Option>
              <Option value="creator">Independent Creator</Option>
              <Option value="other">Other</Option>
            </Select>
          </Form.Item>
        </Form>
      ),
    },
    {
      title: 'Connect Channels',
      content: (
        <div className="mt-8">
          <Paragraph className="text-center text-gray-500 mb-8">
            Connect the social accounts you want to manage. You can always add more later.
          </Paragraph>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl mx-auto">
            {platforms.map(p => {
              const isConnected = connected.includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => toggleConnect(p.id)}
                  aria-label={`Connect ${p.name}`}
                  aria-pressed={isConnected}
                  className={`relative flex flex-col items-center justify-between p-6 rounded-2xl border-2 transition-all duration-300 text-center cursor-pointer group outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2
                    ${isConnected 
                      ? `${p.borderConnected} ${p.bgConnected} shadow-md` 
                      : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
                    }`}
                >
                  {/* Top connected indicator badge */}
                  <div className={`absolute top-3 right-3 w-6 h-6 rounded-full flex items-center justify-center transition-all duration-200
                    ${isConnected ? 'bg-green-500 scale-100' : 'bg-transparent scale-0'}`}
                  >
                    <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>

                  {/* Platform Icon */}
                  <div className="mt-2 mb-4 transition-transform duration-300 group-hover:scale-105 select-none pointer-events-none">
                    <img 
                      src={p.iconUrl} 
                      alt={p.name} 
                      className="w-16 h-16 object-contain"
                    />
                  </div>

                  {/* Name and Action */}
                  <div className="w-full">
                    <span className="block text-gray-900 font-extrabold text-lg tracking-tight mb-3">
                      {p.name}
                    </span>
                    
                    <div className={`w-full py-2 px-4 rounded-xl font-bold text-sm tracking-wide transition-all border
                      ${isConnected 
                        ? 'bg-green-500/10 border-green-500/20 text-green-700 hover:bg-green-500/20' 
                        : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100 hover:border-gray-300'
                      }`}
                    >
                      {isConnected ? 'Connected' : 'Connect'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ),
    },
    {
      title: 'Posting Schedule',
      content: (
        <div className="mt-8 max-w-2xl mx-auto space-y-6 text-left">
          <Paragraph className="text-center text-gray-500 mb-8">
            Set a default schedule for your posts. Automate Socials will automatically slot your content into these times.
          </Paragraph>
          
          {/* Timezone Section */}
          <Card className="rounded-3xl border-gray-100 shadow-sm overflow-hidden p-2">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-500 flex-shrink-0">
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
              <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-500 flex-shrink-0">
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
                    <div className="w-32 flex-shrink-0">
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

          <style dangerouslySetInnerHTML={{__html: `
            .custom-select .ant-select-selector {
              border-radius: 12px !important;
              border-color: #F3F4F6 !important;
            }
            .custom-select .ant-select-selection-item {
              font-weight: 500;
              color: #374151;
            }
          `}} />
        </div>
      ),
    }
  ];

  return (
    <div 
      className="min-h-screen bg-[#F8FAFC] py-12 px-4 sm:px-6 lg:px-8 flex flex-col relative overflow-hidden"
      style={{
        backgroundImage: 'radial-gradient(#E2E8F0 1.5px, transparent 1.5px)',
        backgroundSize: '24px 24px',
      }}
    >
       <div className="max-w-4xl mx-auto w-full flex-1 flex flex-col z-10">
          <div className="text-center mb-12">
            <Title level={2} className="!mb-2">Let's set up your workspace</Title>
            <Text type="secondary" className="text-lg">Just a few quick steps and you'll be ready to schedule.</Text>
          </div>

          <Steps current={current} items={steps.map(s => ({ title: s.title }))} className="mb-12" />

          <div className="flex-1 bg-white border border-gray-100 shadow-sm rounded-2xl p-8 mb-8 min-h-[400px]">
            {steps[current].content}
          </div>

          <div className="flex justify-between items-center pt-6 border-t border-gray-100">
            {current > 0 ? (
              <Button onClick={prev} size="large">Back</Button>
            ) : <div />}
            
            {current < steps.length - 1 && (
              <Button type="primary" onClick={next} size="large" className="bg-blue-600">
                Continue
              </Button>
            )}
            
            {current === steps.length - 1 && (
              <Button type="primary" onClick={handleFinish} size="large" className="bg-blue-600">
                Go to Dashboard
              </Button>
            )}
          </div>
       </div>
        <style dangerouslySetInnerHTML={{__html: `
          .ant-steps-item-finish .ant-steps-item-icon {
            background-color: #282828 !important;
            border-color: #282828 !important;
          }
          .ant-steps-item-finish .ant-steps-item-icon .ant-steps-icon,
          .ant-steps-item-finish .ant-steps-item-icon .anticon-check,
          .ant-steps-item-finish .ant-steps-item-icon svg {
            color: #ffffff !important;
          }
        `}} />
    </div>
  );
}
