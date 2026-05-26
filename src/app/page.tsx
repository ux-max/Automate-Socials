"use client";

import { Button, Typography, Space } from 'antd';
import { ArrowRightOutlined, CheckCircleFilled } from '@ant-design/icons';
import Link from 'next/link';

const { Title, Paragraph } = Typography;

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Navbar */}
      <header className="flex items-center justify-between px-8 py-6 max-w-7xl w-full mx-auto">
        <div className="flex items-center gap-3">
          <img src="/Logo.png" alt="Scheduler" className="w-10 h-10 object-contain" />
          <span className="text-xl font-bold text-gray-900 tracking-tight">Scheduler</span>
        </div>
        <nav className="hidden md:flex gap-8 text-gray-600 font-medium text-sm">
          <Link href="#features" className="hover:text-blue-600 transition-colors">Features</Link>
          <Link href="#pricing" className="hover:text-blue-600 transition-colors">Pricing</Link>
          <Link href="#blog" className="hover:text-blue-600 transition-colors">Blog</Link>
        </nav>
        <div className="flex items-center gap-4">
          <Link href="/login" className="text-gray-600 font-medium hover:text-gray-900 transition-colors">
            Log in
          </Link>
          <Link href="/register">
            <Button type="primary" size="large" className="font-medium bg-blue-600">
              Start Free Trial
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-6 mt-16 md:mt-24 mb-32 max-w-5xl mx-auto">
        <Title level={1} className="!text-5xl md:!text-7xl !font-extrabold text-gray-900 tracking-tight leading-tight mb-6">
          Grow your audience <br className="hidden md:block" />
          <span className="text-blue-600">without the busywork.</span>
        </Title>
        <Paragraph className="text-xl md:text-2xl text-gray-500 max-w-3xl mb-10 leading-relaxed">
          The all-in-one social media toolkit for creators, marketers, and agencies to schedule posts, analyze performance, and engage with followers.
        </Paragraph>
        
        <Space size="middle" className="mb-12">
          <Link href="/register">
            <Button type="primary" size="large" className="bg-blue-600 h-14 px-8 text-lg font-medium rounded-full shadow-lg hover:shadow-xl transition-all flex items-center gap-2">
              Get Started for Free <ArrowRightOutlined />
            </Button>
          </Link>
        </Space>

        <div className="flex flex-col sm:flex-row gap-6 text-gray-500 font-medium">
          <div className="flex items-center gap-2">
            <CheckCircleFilled className="text-green-500" />
            <span>No credit card required</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircleFilled className="text-green-500" />
            <span>14-day free trial</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircleFilled className="text-green-500" />
            <span>Cancel anytime</span>
          </div>
        </div>

        {/* Mockup / Dashboard Preview */}
        <div className="mt-20 w-full relative">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-white z-10 bottom-0 h-32 mt-auto"></div>
          <div className="w-full h-80 md:h-[500px] bg-gray-50 border border-gray-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            {/* Fake browser header */}
            <div className="h-12 bg-gray-100 border-b border-gray-200 flex items-center px-4 gap-2">
              <div className="w-3 h-3 rounded-full bg-red-400"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
              <div className="w-3 h-3 rounded-full bg-green-400"></div>
            </div>
            {/* Fake dashboard content */}
            <div className="flex-1 p-8 flex gap-6">
               <div className="w-48 bg-white rounded-lg border border-gray-100 shadow-sm hidden md:block p-4 space-y-4">
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  <div className="h-4 bg-gray-100 rounded w-3/4"></div>
                  <div className="h-4 bg-gray-100 rounded w-5/6"></div>
               </div>
               <div className="flex-1 flex flex-col gap-6">
                 <div className="h-32 bg-white rounded-lg border border-gray-100 shadow-sm p-6">
                    <div className="h-6 bg-blue-100 rounded w-1/4 mb-4"></div>
                    <div className="h-4 bg-gray-100 rounded w-full"></div>
                 </div>
                 <div className="flex-1 bg-white rounded-lg border border-gray-100 shadow-sm"></div>
               </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
