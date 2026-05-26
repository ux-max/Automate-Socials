"use client";

import { useState } from 'react';
import { Calendar, Badge, Card, Typography, Select, Button, Drawer, Tag } from 'antd';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { 
  InstagramOutlined, 
  FacebookOutlined, 
  TwitterOutlined, 
  LinkedinOutlined,
  PlusOutlined
} from '@ant-design/icons';
import Link from 'next/link';

const { Title } = Typography;

const platformColors: Record<string, string> = {
  instagram: '#E1306C',
  twitter: '#1DA1F2',
  linkedin: '#0A66C2',
  facebook: '#1877F2'
};

const getListData = (value: Dayjs) => {
  let listData;
  const date = value.date();
  const month = value.month();
  
  // Mock data for the current month
  if (month === dayjs().month()) {
    switch (date) {
      case 8:
        listData = [
          { type: 'success', content: 'Product Launch', platform: 'twitter' },
          { type: 'success', content: 'Product Launch', platform: 'linkedin' },
        ];
        break;
      case 10:
        listData = [
          { type: 'warning', content: 'Weekly Tips', platform: 'instagram' },
          { type: 'error', content: 'Failed: API Error', platform: 'facebook' },
        ];
        break;
      case 15:
        listData = [
          { type: 'processing', content: 'Team Photo', platform: 'instagram' },
        ];
        break;
      case dayjs().date() + 1: // Tomorrow
        listData = [
          { type: 'warning', content: 'Draft: Thoughts on AI', platform: 'twitter' },
        ];
        break;
      default:
    }
  }
  return listData || [];
};

export default function CalendarPage() {
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Dayjs | null>(null);
  const [selectedPosts, setSelectedPosts] = useState<any[]>([]);

  const dateCellRender = (value: Dayjs) => {
    const listData = getListData(value);
    return (
      <ul className="m-0 p-0 list-none">
        {listData.map((item, index) => (
           <li key={index} className="truncate text-xs mb-1 bg-white border border-gray-100 shadow-sm rounded px-1 py-0.5 flex items-center gap-1">
             <div className="w-2 h-2 rounded-full" style={{ backgroundColor: platformColors[item.platform] }}></div>
             <span className="truncate">{item.content}</span>
           </li>
        ))}
      </ul>
    );
  };

  const onSelect = (newValue: Dayjs) => {
    const posts = getListData(newValue);
    if (posts.length > 0) {
      setSelectedDate(newValue);
      setSelectedPosts(posts);
      setDrawerVisible(true);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center bg-white p-4 rounded-xl shadow-sm border border-gray-100">
        <Title level={3} className="!mb-0">Content Calendar</Title>
        <div className="flex gap-4 items-center">
          <Select defaultValue="all" style={{ width: 150 }}>
            <Select.Option value="all">All Platforms</Select.Option>
            <Select.Option value="instagram">Instagram</Select.Option>
            <Select.Option value="twitter">Twitter/X</Select.Option>
            <Select.Option value="linkedin">LinkedIn</Select.Option>
          </Select>
          <Select defaultValue="all" style={{ width: 150 }}>
            <Select.Option value="all">All Statuses</Select.Option>
            <Select.Option value="scheduled">Scheduled</Select.Option>
            <Select.Option value="published">Published</Select.Option>
            <Select.Option value="draft">Drafts</Select.Option>
          </Select>
          <Link href="/compose">
            <Button type="primary" icon={<PlusOutlined />} className="bg-blue-600">
              New Post
            </Button>
          </Link>
        </div>
      </div>

      <Card className="rounded-xl shadow-sm border-gray-100 overflow-hidden" bodyStyle={{ padding: 0 }}>
        <Calendar 
          cellRender={dateCellRender} 
          onSelect={onSelect}
          className="calendar-custom"
        />
      </Card>

      <Drawer
        title={`Posts for ${selectedDate?.format('MMMM D, YYYY')}`}
        placement="right"
        onClose={() => setDrawerVisible(false)}
        open={drawerVisible}
        width={400}
      >
        <div className="space-y-4">
          {selectedPosts.map((post, idx) => (
             <Card key={idx} size="small" className="border-gray-200">
                <div className="flex justify-between mb-2">
                   <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: platformColors[post.platform] }}></div>
                      <span className="font-bold capitalize">{post.platform}</span>
                   </div>
                   <Tag color={post.type}>{post.type === 'processing' ? 'Scheduled' : post.type === 'warning' ? 'Draft' : post.type === 'error' ? 'Failed' : 'Published'}</Tag>
                </div>
                <p className="text-gray-700">{post.content}</p>
                <div className="flex justify-end gap-2 mt-4">
                   <Button size="small">Edit</Button>
                   <Button size="small" danger>Delete</Button>
                </div>
             </Card>
          ))}
          <Link href="/compose">
            <Button type="dashed" block icon={<PlusOutlined />} className="mt-4">
              Add new post for this day
            </Button>
          </Link>
        </div>
      </Drawer>

      <style dangerouslySetInnerHTML={{__html: `
        .calendar-custom .ant-picker-calendar-date {
          min-height: 120px !important;
        }
      `}} />
    </div>
  );
}
