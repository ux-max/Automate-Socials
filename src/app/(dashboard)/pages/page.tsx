"use client";

export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from 'react';
import {
  Typography,
  Button,
  Card,
  Input,
  Modal,
  message,
  Tag,
  Popconfirm,
  Spin,
  Empty
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  GlobalOutlined,
  LoadingOutlined,
  ArrowRightOutlined,
  ThunderboltOutlined,
  EyeOutlined,
  BarChartOutlined,
  HeartOutlined
} from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

interface LandingPage {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  avatarUrl: string | null;
  published: boolean;
  createdAt: string;
}

export default function PagesDirectory() {
  const router = useRouter();

  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [pages, setPages] = useState<LandingPage[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);

  // AI Prompt generation state
  const [prompt, setPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [generatorStep, setGeneratorStep] = useState(0);

  // Manual Page creation state
  const [manualTitle, setManualTitle] = useState('');
  const [manualSlug, setManualSlug] = useState('');
  const [manualDesc, setManualDesc] = useState('');
  const [creatingManual, setCreatingManual] = useState(false);

  // Analytics states
  const [isAnalyticsModalOpen, setIsAnalyticsModalOpen] = useState(false);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsData, setAnalyticsData] = useState<{
    totalVisits: number;
    todayVisits: number;
    chartData: { date: string; visits: number }[];
  } | null>(null);
  const [analyticsPageTitle, setAnalyticsPageTitle] = useState('');

  // Preview states
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [previewSlug, setPreviewSlug] = useState('');
  const [previewTitle, setPreviewTitle] = useState('');

  const handleOpenAnalytics = async (pageId: string, pageTitle: string) => {
    setIsAnalyticsModalOpen(true);
    setAnalyticsPageTitle(pageTitle);
    setAnalyticsLoading(true);
    setAnalyticsData(null);
    try {
      if (!workspaceId) return;
      const res = await fetch(`/api/workspaces/${workspaceId}/pages/${pageId}/analytics`);
      if (res.ok) {
        const data = await res.json();
        setAnalyticsData({
          totalVisits: data.totalVisits || 0,
          todayVisits: data.todayVisits || 0,
          chartData: data.chartData || []
        });
      } else {
        throw new Error('Failed to load analytics');
      }
    } catch (err) {
      console.error(err);
      message.error('Could not load analytics data');
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const handleOpenPreview = (slug: string, title: string) => {
    setPreviewSlug(slug);
    setPreviewTitle(title);
    setIsPreviewModalOpen(true);
  };

  const steps = [
    'Analyzing your prompt instructions...',
    'Generating layout elements and structured buttons...',
    'Crafting dynamic theme colors and page styling...',
    'Writing copy, headlines, and details...',
    'Saving page and setting up public URL...'
  ];

  // Fetch Workspace and Landing Pages
  const loadWorkspaceAndPages = async () => {
    try {
      const syncRes = await fetch('/api/user/sync', { method: 'POST' });
      if (!syncRes.ok) return;
      const syncData = await syncRes.json();
      const workspace = syncData.user?.workspaces?.[0];
      if (workspace) {
        setWorkspaceId(workspace.id);
        const pagesRes = await fetch(`/api/workspaces/${workspace.id}/pages`);
        if (pagesRes.ok) {
          const pagesData = await pagesRes.json();
          setPages(pagesData.landingPages || []);
        }
      }
    } catch (err) {
      console.error('Error loading landing pages:', err);
      message.error('Failed to load landing pages');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspaceAndPages();
  }, []);

  // AI Generation trigger
  const handleAiGenerate = async () => {
    if (!prompt.trim()) {
      message.warning('Please enter a prompt to guide the AI.');
      return;
    }
    if (!workspaceId) return;

    setGenerating(true);
    setGeneratorStep(0);

    // Simulate progress message transitions
    let currentStep = 0;
    const interval = setInterval(() => {
      if (currentStep < steps.length - 1) {
        currentStep++;
        setGeneratorStep(currentStep);
      }
    }, 1800);

    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/pages/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });

      clearInterval(interval);

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'AI generation failed');
      }

      const data = await res.json();
      message.success('Landing page designed successfully!');
      setIsAiModalOpen(false);
      setPrompt('');
      // Redirect to the newly created page editor
      router.push(`/pages/${data.landingPage.id}`);
    } catch (err: any) {
      clearInterval(interval);
      console.error('AI Generation error:', err);
      message.error(err.message || 'AI Generation failed');
      setGenerating(false);
    }
  };

  // Manual Page creation trigger
  const handleManualCreate = async () => {
    if (!manualTitle.trim()) {
      message.warning('Please enter a title for the page.');
      return;
    }
    if (!manualSlug.trim()) {
      message.warning('Please enter a URL slug.');
      return;
    }
    if (!/^[a-z0-9-_]+$/.test(manualSlug)) {
      message.warning('Slug can only contain lowercase letters, numbers, hyphens, and underscores.');
      return;
    }
    if (!workspaceId) return;

    setCreatingManual(true);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/pages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: manualTitle,
          slug: manualSlug.toLowerCase().trim(),
          description: manualDesc
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        if (errData.details?.slug) {
          throw new Error('This URL slug is already taken. Please choose another.');
        }
        throw new Error(errData.error || 'Failed to create page');
      }

      const data = await res.json();
      message.success('Landing page created successfully!');
      setIsManualModalOpen(false);
      resetManualForm();
      router.push(`/pages/${data.landingPage.id}`);
    } catch (err: any) {
      console.error('Manual creation error:', err);
      message.error(err.message || 'Failed to create page');
    } finally {
      setCreatingManual(false);
    }
  };

  const resetManualForm = () => {
    setManualTitle('');
    setManualSlug('');
    setManualDesc('');
  };

  // Auto-generate slug from manual title typing
  const handleTitleChange = (val: string) => {
    setManualTitle(val);
    const clean = val
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    setManualSlug(clean);
  };

  // Delete page
  const handleDeletePage = async (pageId: string) => {
    if (!workspaceId) return;
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/pages/${pageId}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        message.success('Landing page deleted');
        setPages(pages.filter(p => p.id !== pageId));
      } else {
        throw new Error('Delete request failed');
      }
    } catch (err: any) {
      console.error('Delete failed:', err);
      message.error('Failed to delete landing page');
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <Title level={2} className="text-gray-900 !mb-1 font-bold">Pages</Title>
          <Text className="text-gray-500 font-medium">Create and publish responsive, AI-designed custom bio landing pages instantly.</Text>
        </div>
        <div className="flex gap-3">
          <Button
            type="primary"
            icon={<ThunderboltOutlined />}
            onClick={() => setIsAiModalOpen(true)}
            className="h-11 px-6 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 border-none font-bold rounded-full shadow-sm flex items-center gap-2 text-white"
          >
            Design with AI
          </Button>
        </div>
      </div>

      {/* Directory Grid */}
      {loading ? (
        <div className="flex justify-center items-center py-32">
          <Spin indicator={<LoadingOutlined style={{ fontSize: 36, color: '#4f46e5' }} spin />} />
        </div>
      ) : pages.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={<span className="text-gray-400 font-medium text-sm">You haven't built any landing pages yet. Design one with AI!</span>}
          className="py-24 border border-dashed border-gray-200 rounded-3xl bg-white shadow-xs"
        >
          <Button
            type="primary"
            icon={<ThunderboltOutlined />}
            onClick={() => setIsAiModalOpen(true)}
            className="h-10 px-5 bg-[#4f46e5] hover:bg-[#4338ca] border-none font-bold rounded-full shadow-sm mt-3 text-white"
          >
            Create Page with AI
          </Button>
        </Empty>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pages.map((page) => {
            const publicUrl = `${window.location.protocol}//${window.location.host}/p/${page.slug}`;
            return (
              <Card
                key={page.id}
                hoverable
                className="overflow-hidden border border-gray-100 rounded-2xl shadow-xs transition-all hover:shadow-md bg-white flex flex-col"
                bodyStyle={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column' }}
              >
                <div className="flex flex-col h-full flex-1">
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <Title level={4} className="text-gray-900 !mb-0 font-bold truncate flex-1">{page.title}</Title>
                    <Tag color={page.published ? 'green' : 'default'} className="font-semibold text-xs py-0.5 px-2.5 rounded-full m-0 border-none">
                      {page.published ? 'Published' : 'Draft'}
                    </Tag>
                  </div>

                  <div className="mb-4">
                    <Text type="secondary" className="text-xs font-semibold block mb-1">PUBLIC URL</Text>
                    <a
                      href={`/p/${page.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-600 hover:text-indigo-800 text-sm font-medium flex items-center gap-1 hover:underline break-all"
                    >
                      <GlobalOutlined /> /p/{page.slug}
                    </a>
                  </div>

                  <Paragraph className="text-gray-500 text-sm line-clamp-2 mb-6 flex-1 min-h-[40px] leading-relaxed">
                    {page.description || 'No description provided.'}
                  </Paragraph>

                  <div className="flex gap-2 pt-4 border-t border-gray-50 mt-auto">
                    <Link href={`/pages/${page.id}`} className="flex-1">
                      <Button
                        type="primary"
                        icon={<EditOutlined />}
                        className="w-full h-9 bg-gray-900 hover:bg-gray-800 border-none font-bold rounded-xl flex items-center justify-center gap-1 shadow-sm text-white text-xs"
                      >
                        Edit Workspace
                      </Button>
                    </Link>
                    <Button
                      icon={<EyeOutlined className="text-gray-500" />}
                      onClick={() => handleOpenPreview(page.slug, page.title)}
                      className="h-9 w-9 rounded-xl flex items-center justify-center border-gray-200 hover:border-gray-400 bg-white"
                      title="Page Live Preview"
                    />
                    <Button
                      icon={<BarChartOutlined className="text-gray-500" />}
                      onClick={() => handleOpenAnalytics(page.id, page.title)}
                      className="h-9 w-9 rounded-xl flex items-center justify-center border-gray-200 hover:border-gray-400 bg-white"
                      title="Page Analytics"
                    />
                    <Popconfirm
                      title="Delete Landing Page"
                      description="Are you sure you want to permanently delete this landing page?"
                      okText="Yes"
                      cancelText="No"
                      onConfirm={() => handleDeletePage(page.id)}
                    >
                      <Button
                        danger
                        icon={<DeleteOutlined />}
                        className="h-9 w-9 rounded-xl flex items-center justify-center border-red-200 hover:border-red-400 bg-white"
                        title="Delete Page"
                      />
                    </Popconfirm>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* AI DESIGN MODAL */}
      <Modal
        title={
          <div className="flex items-center gap-2 text-gray-900 font-bold text-lg">
            <ThunderboltOutlined className="text-indigo-600" />
            <span>Design Page with AI</span>
          </div>
        }
        open={isAiModalOpen}
        onCancel={() => { if (!generating) setIsAiModalOpen(false); }}
        footer={null}
        width={600}
        destroyOnClose
        maskClosable={false}
      >
        <div className="py-4">
          {!generating ? (
            <div className="space-y-5">
              <div>
                <Text className="text-gray-700 font-semibold block mb-2">Describe the page you want to create</Text>
                <TextArea
                  placeholder="e.g. A warm minimalist website for a cozy coffee shop called 'Cup & Brew' in Chicago. Include links to the coffee menu, ordering app, Google maps location, and our Instagram page. Make the theme cozy brown tones."
                  value={prompt}
                  onChange={e => setPrompt(e.target.value)}
                  className="rounded-xl border-gray-200"
                  rows={5}
                  maxLength={1000}
                />
                <Text type="secondary" className="text-xs leading-relaxed block mt-2">
                  Be descriptive! Mention the brand name, business type, layout preferences, color tones, and what external links you want the AI to design for you.
                </Text>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <Button
                  onClick={() => setIsAiModalOpen(false)}
                  className="rounded-full px-5 h-10 font-semibold"
                >
                  Cancel
                </Button>
                <Button
                  type="primary"
                  icon={<ThunderboltOutlined />}
                  onClick={handleAiGenerate}
                  className="h-10 px-6 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 border-none font-bold rounded-full text-white shadow-sm flex items-center gap-1"
                >
                  Generate Page
                </Button>
              </div>
            </div>
          ) : (
            // Designing loader animation
            <div className="flex flex-col items-center justify-center py-10 space-y-6">
              <Spin indicator={<LoadingOutlined style={{ fontSize: 44, color: '#4f46e5' }} spin />} />
              <div className="text-center space-y-2 max-w-sm">
                <Text className="text-gray-900 font-bold text-base block">AI is Designing Your Page</Text>
                <Text className="text-indigo-600 font-bold text-sm block animate-pulse min-h-[20px]">
                  {steps[generatorStep]}
                </Text>
                <Text className="text-gray-400 text-xs block pt-2 leading-relaxed">
                  This takes about 10-15 seconds. The AI is configuring themes, styling layouts, and building custom link nodes.
                </Text>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* CREATE MANUALLY MODAL */}
      <Modal
        title={
          <div className="flex items-center gap-2 text-gray-900 font-bold text-lg">
            <PlusOutlined className="text-gray-700" />
            <span>Create Page Manually</span>
          </div>
        }
        open={isManualModalOpen}
        onCancel={() => { if (!creatingManual) setIsManualModalOpen(false); }}
        onOk={handleManualCreate}
        okText="Create Page"
        okButtonProps={{
          loading: creatingManual,
          className: "bg-[#282828] hover:bg-[#404040] border-none font-semibold rounded-full px-5 h-9"
        }}
        cancelButtonProps={{ disabled: creatingManual, className: "rounded-full px-5 h-9" }}
        width={500}
        destroyOnClose
      >
        <div className="space-y-4 py-4">
          <div>
            <Text className="text-gray-700 font-semibold block mb-1.5">Page Title</Text>
            <Input
              placeholder="e.g. My Linktree Profile"
              value={manualTitle}
              onChange={e => handleTitleChange(e.target.value)}
              className="rounded-lg h-10 border-gray-200"
            />
          </div>

          <div>
            <Text className="text-gray-700 font-semibold block mb-1.5">URL Slug</Text>
            <Input
              placeholder="e.g. my-profile"
              value={manualSlug}
              onChange={e => setManualSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ''))}
              className="rounded-lg h-10 border-gray-200"
              addonBefore="/p/"
            />
          </div>

          <div>
            <Text className="text-gray-700 font-semibold block mb-1.5">Short Bio / Description (Optional)</Text>
            <TextArea
              placeholder="e.g. Welcome to my landing page. Find my social profiles and current links below."
              value={manualDesc}
              onChange={e => setManualDesc(e.target.value)}
              className="rounded-lg border-gray-200"
              rows={3}
              maxLength={500}
            />
          </div>
        </div>
      </Modal>

      {/* ANALYTICS MODAL */}
      <Modal
        title={
          <div className="flex items-center gap-2 text-gray-900 font-bold text-lg border-b border-gray-100 pb-3">
            <BarChartOutlined className="text-indigo-600 text-xl" />
            <span>Analytics for: {analyticsPageTitle}</span>
          </div>
        }
        open={isAnalyticsModalOpen}
        onCancel={() => setIsAnalyticsModalOpen(false)}
        footer={null}
        width={520}
        destroyOnClose
      >
        <div className="py-4">
          {analyticsLoading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-3">
              <Spin indicator={<LoadingOutlined style={{ fontSize: 32, color: '#4f46e5' }} spin />} />
              <Text className="text-gray-400 text-xs font-semibold">Loading Analytics...</Text>
            </div>
          ) : analyticsData ? (
            <div className="space-y-6">
              {/* KPI Summary Cards */}
              <div className="grid grid-cols-2 gap-4">
                <div className="border border-gray-150 rounded-2xl p-4 bg-white shadow-2xs flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-2">
                    <Text className="text-xs text-gray-400 font-bold uppercase tracking-wider">Total Page Visits</Text>
                    <GlobalOutlined className="text-gray-300 text-lg" />
                  </div>
                  <Text className="text-3xl font-extrabold text-gray-900 block tracking-tight">
                    {analyticsData.totalVisits}
                  </Text>
                  <Text className="text-[10px] text-gray-400 font-semibold block mt-1">
                    All-time cumulative page requests
                  </Text>
                </div>

                <div className="border border-gray-150 rounded-2xl p-4 bg-white shadow-2xs flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-2">
                    <Text className="text-xs text-gray-400 font-bold uppercase tracking-wider">Today's Visits</Text>
                    <ThunderboltOutlined className="text-indigo-500 text-lg" />
                  </div>
                  <Text className="text-3xl font-extrabold text-indigo-600 block tracking-tight">
                    {analyticsData.todayVisits}
                  </Text>
                  <Text className="text-[10px] text-gray-400 font-semibold block mt-1">
                    Visits logged since midnight today
                  </Text>
                </div>
              </div>

              {/* Chart section */}
              <div className="bg-[#FBFBFA] border border-gray-150 rounded-2xl p-5 shadow-2xs relative">
                <label className="text-[11px] text-gray-800 font-bold uppercase tracking-wider block mb-6">
                  📈 7-Day Performance Trend
                </label>

                <div className="flex items-end justify-between h-40 pt-4 px-2 select-none relative">
                  {/* Grid Lines */}
                  <div className="absolute inset-x-0 top-0 border-t border-gray-100/60 pointer-events-none" />
                  <div className="absolute inset-x-0 top-1/3 border-t border-gray-100/60 pointer-events-none" />
                  <div className="absolute inset-x-0 top-2/3 border-t border-gray-100/60 pointer-events-none" />
                  <div className="absolute inset-x-0 bottom-0 border-b border-gray-100/80 pointer-events-none" />

                  {analyticsData.chartData.map((d, index) => {
                    const maxVis = Math.max(...analyticsData.chartData.map(c => c.visits), 1);
                    const pct = (d.visits / maxVis) * 100;
                    return (
                      <div key={index} className="flex flex-col items-center flex-1 group z-10">
                        {/* Tooltip on hover */}
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-gray-900 text-white text-[10px] font-bold py-1.5 px-3 rounded-lg mb-2 shadow-md text-center pointer-events-none absolute -translate-y-12">
                          {d.visits} visit{d.visits !== 1 ? 's' : ''}
                        </div>

                        {/* Bar */}
                        <div
                          className="w-7 bg-gradient-to-t from-indigo-600 to-purple-500 rounded-t-md transition-all duration-300 ease-out group-hover:from-indigo-500 group-hover:to-purple-400"
                          style={{ height: `${Math.max(pct, 4)}%` }}
                        />

                        {/* Label */}
                        <span className="text-[9px] text-gray-400 font-bold block mt-2 whitespace-nowrap">
                          {d.date}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-gray-400 text-sm font-medium">
              No analytics data could be retrieved.
            </div>
          )}
        </div>
      </Modal>

      {/* PREVIEW MODAL */}
      <Modal
        title={
          <div className="flex items-center justify-between border-b border-gray-100 pb-3 w-full pr-8">
            <div className="flex items-center gap-2 text-gray-900 font-bold text-lg">
              <EyeOutlined className="text-indigo-600" />
              <span>Live Page Preview: {previewTitle}</span>
            </div>
            <a
              href={`/p/${previewSlug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-indigo-600 font-bold hover:underline flex items-center gap-1"
            >
              Open in New Tab ➔
            </a>
          </div>
        }
        open={isPreviewModalOpen}
        onCancel={() => setIsPreviewModalOpen(false)}
        footer={null}
        width={400}
        destroyOnClose
        bodyStyle={{ padding: 0 }}
      >
        <div className="flex flex-col items-center justify-center py-6 bg-gray-50 rounded-b-2xl">
          {/* Simulated iPhone Frame */}
          <div
            className="w-[310px] h-[600px] rounded-[42px] bg-[#0E0E0F] border-[10px] border-[#222224] shadow-2xl relative flex flex-col overflow-hidden shrink-0"
            style={{
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.4), inset 0 0 0 2px rgba(255, 255, 255, 0.1)',
            }}
          >
            {/* Notch Speaker */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-28 h-5 bg-[#222224] rounded-b-xl z-20 flex items-center justify-center">
              <div className="w-8 h-0.5 bg-[#151516] rounded-full mb-1" />
            </div>

            {/* Iframe content */}
            <iframe
              src={`/p/${previewSlug}?preview=true`}
              className="w-full h-full border-none pt-4 bg-white"
              title="Page Live Preview"
            />

            {/* Bottom Home Indicator Bar */}
            <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-24 h-1 bg-[#222224] rounded-full z-20" />
          </div>
        </div>
      </Modal>
    </div>
  );
}
