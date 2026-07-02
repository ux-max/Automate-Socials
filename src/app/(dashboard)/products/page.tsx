"use client";

export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from 'react';
import { 
  Typography, 
  Button, 
  Card, 
  Input, 
  Modal, 
  Upload, 
  message, 
  Tag, 
  Popconfirm, 
  Select, 
  Spin, 
  Empty
} from 'antd';
import { 
  PlusOutlined, 
  EditOutlined, 
  DeleteOutlined, 
  ExperimentOutlined, 
  UploadOutlined, 
  LoadingOutlined,
  ArrowRightOutlined,
  UserOutlined,
  ShoppingOutlined,
  ThunderboltOutlined,
  ReloadOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  SyncOutlined,
  CheckOutlined,
  CloseOutlined
} from '@ant-design/icons';
import { createSupabaseBrowserClient } from '@/lib/supabase-client';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;
const { Option } = Select;

interface Product {
  id: string;
  name: string;
  usp: string;
  description: string;
  imageUrl: string;
  createdAt: string;
}

const STYLE_PRESETS = [
  { value: 'Agency', label: '🎯 Agency', desc: 'Vogue-style campaign' },
  { value: 'Lifestyle', label: '🌿 Lifestyle', desc: 'Lived-in, in-context shot' },
  { value: 'Editorial', label: '🎨 Editorial', desc: 'Bold fashion-mag art' },
  { value: 'Studio', label: '🏢 Studio', desc: 'Clean catalog hero' },
  { value: 'E-commerce', label: '🛒 E-commerce', desc: 'Clean white-bg listing' },
  { value: 'Director\'s Cut', label: '🎬 Director\'s Cut', desc: 'Cinematic lighting' },
];

export default function ProductsPage() {
  const router = useRouter();
  const supabase = createSupabaseBrowserClient();

  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals visibility
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);

  // Form states for Add/Edit product
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [name, setName] = useState('');
  const [usp, setUsp] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  // Form states for Generate
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedStyle, setSelectedStyle] = useState('Studio');
  const [shootWith, setShootWith] = useState<'Product' | 'Model'>('Product');
  const [additionalInstructions, setAdditionalInstructions] = useState('');
  const [generating, setGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState(0);

  // Generation Results
  const [generatedImage, setGeneratedImage] = useState('');
  const [generatedCaption, setGeneratedCaption] = useState('');
  const [generatedHashtags, setGeneratedHashtags] = useState<string[]>([]);

  // Bulk Generation Results
  interface BulkResultItem {
    imageUrl: string;
    caption: string;
    hashtags: string[];
    status: 'idle' | 'generating' | 'success' | 'error';
    error?: string;
  }
  const [bulkResults, setBulkResults] = useState<Record<string, BulkResultItem>>({});
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [activePreviewStyle, setActivePreviewStyle] = useState<string>('Agency');

  // Fetch Workspace and Products
  const loadWorkspaceAndProducts = async () => {
    try {
      const syncRes = await fetch('/api/user/sync', { method: 'POST' });
      if (!syncRes.ok) return;
      const syncData = await syncRes.json();
      const workspace = syncData.user?.workspaces?.[0];
      if (workspace) {
        setWorkspaceId(workspace.id);
        const prodRes = await fetch(`/api/workspaces/${workspace.id}/products`);
        if (prodRes.ok) {
          const prodData = await prodRes.json();
          setProducts(prodData.products || []);
        }
      }
    } catch (err) {
      console.error('Error loading products:', err);
      message.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspaceAndProducts();
  }, []);

  // Upload Product Image
  const handleUploadImage = async (file: File) => {
    setUploading(true);
    const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const path = `products/${Date.now()}_${cleanName}`;
    try {
      const { data, error } = await supabase.storage
        .from('post-media')
        .upload(path, file);

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('post-media')
        .getPublicUrl(path);

      setImageUrl(publicUrl);
      message.success('Product image uploaded successfully!');
    } catch (err: any) {
      console.error('Upload failed:', err);
      message.error(`Upload failed: ${err.message || err}`);
    } finally {
      setUploading(false);
    }
    return false; // Prevent default upload behavior
  };

  // Submit Product Form
  const handleProductSubmit = async () => {
    if (!name.trim() || !usp.trim() || !description.trim() || !imageUrl) {
      message.warning('Please complete all form fields including the product image');
      return;
    }

    if (!workspaceId) {
      message.error('Workspace ID not loaded yet');
      return;
    }

    const payload = { name, usp, description, imageUrl };
    const url = editingProduct 
      ? `/api/workspaces/${workspaceId}/products/${editingProduct.id}`
      : `/api/workspaces/${workspaceId}/products`;
    const method = editingProduct ? 'PUT' : 'POST';

    try {
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(errText);
      }

      message.success(editingProduct ? 'Product updated!' : 'Product added successfully!');
      setIsProductModalOpen(false);
      resetProductForm();
      loadWorkspaceAndProducts();
    } catch (err: any) {
      console.error('Submit product failed:', err);
      message.error(`Failed to save product: ${err.message || err}`);
    }
  };

  // Reset Product Form
  const resetProductForm = () => {
    setEditingProduct(null);
    setName('');
    setUsp('');
    setDescription('');
    setImageUrl('');
  };

  // Delete Product
  const handleDeleteProduct = async (productId: string) => {
    if (!workspaceId) return;
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/products/${productId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        message.success('Product deleted successfully');
        loadWorkspaceAndProducts();
      } else {
        throw new Error('Failed to delete product');
      }
    } catch (err: any) {
      console.error('Delete failed:', err);
      message.error(err.message || 'Failed to delete product');
    }
  };

  // Open Edit Product Modal
  const openEditProduct = (product: Product) => {
    setEditingProduct(product);
    setName(product.name);
    setUsp(product.usp);
    setDescription(product.description);
    setImageUrl(product.imageUrl);
    setIsProductModalOpen(true);
  };

  // Trigger AI Post Generation Pipeline (Single Style)
  const handleGenerate = async () => {
    if (!selectedProduct || !workspaceId) return;

    setIsBulkMode(false);
    setGenerating(true);
    setGeneratedImage('');
    setGeneratedCaption('');
    setGeneratedHashtags([]);
    
    // Step by step progress simulation
    const steps = [
      'Analyzing product packaging with AI vision...',
      'Building photoshoot scene prompt...',
      'Generating product in scene (AI img2img)...',
      'Writing marketing copywriting...',
    ];

    let currentStep = 0;
    setGenerationStep(currentStep);
    
    const interval = setInterval(() => {
      if (currentStep < 3) {
        currentStep++;
        setGenerationStep(currentStep);
      }
    }, 2200);

    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/products/${selectedProduct.id}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shootWith,
          style: selectedStyle,
          additionalInstructions: additionalInstructions || null,
          generateText: true,
        }),
      });

      clearInterval(interval);

      if (!res.ok) {
        const err = await res.text();
        throw new Error(err);
      }

      const data = await res.json();
      setGeneratedImage(data.imageUrl);
      setGeneratedCaption(data.caption);
      setGeneratedHashtags(data.hashtags || []);
      setGenerationStep(4); // Done
    } catch (err: any) {
      clearInterval(interval);
      console.error('AI Generation failed:', err);
      message.error(`AI Generation failed: ${err.message || err}`);
    } finally {
      setGenerating(false);
    }
  };

  // Trigger AI Post Generation for all 6 styles in parallel
  const handleGenerateAll = async () => {
    if (!selectedProduct || !workspaceId) return;

    setIsBulkMode(true);
    setGenerating(true);
    setGenerationStep(1); // progress UI transition

    // Initialize all 6 styles to 'generating' status
    const initialResults: Record<string, BulkResultItem> = {};
    STYLE_PRESETS.forEach((preset) => {
      initialResults[preset.value] = {
        imageUrl: '',
        caption: '',
        hashtags: [],
        status: 'generating',
      };
    });
    setBulkResults(initialResults);
    setActivePreviewStyle(STYLE_PRESETS[0].value);

    // Call /generate endpoint for each style concurrently
    const promises = STYLE_PRESETS.map(async (preset) => {
      try {
        const res = await fetch(`/api/workspaces/${workspaceId}/products/${selectedProduct.id}/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            shootWith,
            style: preset.value,
            additionalInstructions: additionalInstructions || null,
            generateText: true,
          }),
        });

        if (!res.ok) {
          const errText = await res.text();
          throw new Error(errText);
        }

        const data = await res.json();
        setBulkResults((prev) => ({
          ...prev,
          [preset.value]: {
            imageUrl: data.imageUrl,
            caption: data.caption,
            hashtags: data.hashtags || [],
            status: 'success',
          },
        }));
      } catch (err: any) {
        console.error(`Bulk generation failed for style ${preset.value}:`, err);
        setBulkResults((prev) => ({
          ...prev,
          [preset.value]: {
            imageUrl: '',
            caption: '',
            hashtags: [],
            status: 'error',
            error: err.message || 'Generation failed',
          },
        }));
      }
    });

    await Promise.all(promises);
    setGenerating(false);
    setGenerationStep(4); // transition to results view
  };

  // Regenerate a single style when in bulk mode
  const handleRegenerateSingleStyle = async (styleValue: string) => {
    if (!selectedProduct || !workspaceId) return;

    setBulkResults((prev) => ({
      ...prev,
      [styleValue]: {
        ...prev[styleValue],
        status: 'generating',
        error: undefined,
      },
    }));

    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/products/${selectedProduct.id}/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shootWith,
          style: styleValue,
          additionalInstructions: additionalInstructions || null,
          generateText: true,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText);
      }

      const data = await res.json();
      setBulkResults((prev) => ({
        ...prev,
        [styleValue]: {
          imageUrl: data.imageUrl,
          caption: data.caption,
          hashtags: data.hashtags || [],
          status: 'success',
        },
      }));
    } catch (err: any) {
      console.error(`Regeneration failed for style ${styleValue}:`, err);
      setBulkResults((prev) => ({
        ...prev,
        [styleValue]: {
          imageUrl: '',
          caption: '',
          hashtags: [],
          status: 'error',
          error: err.message || 'Generation failed',
        },
      }));
    }
  };

  // Redirect to Composer
  const handleHandoffToComposer = () => {
    let img = generatedImage;
    let cap = generatedCaption;
    let tags = generatedHashtags;

    if (isBulkMode) {
      const activeItem = bulkResults[activePreviewStyle];
      if (!activeItem || activeItem.status !== 'success') {
        message.warning('The selected style has not generated successfully yet.');
        return;
      }
      img = activeItem.imageUrl;
      cap = activeItem.caption;
      tags = activeItem.hashtags;
    }

    if (!img || !cap) return;
    const media = encodeURIComponent(img);
    const text = encodeURIComponent(
      `${cap}\n\n${tags.map(t => `#${t.replace(/^#/, '')}`).join(' ')}`
    );
    router.push(`/compose?text=${text}&media=${media}`);
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <Title level={2} className="text-gray-900 !mb-1 font-bold">Product Catalog</Title>
          <Text className="text-gray-500 font-medium">Manage your products and create high-converting AI marketing posts instantly.</Text>
        </div>
        <Button 
          type="primary" 
          icon={<PlusOutlined />} 
          onClick={() => { resetProductForm(); setIsProductModalOpen(true); }}
          className="h-11 px-6 bg-[#282828] hover:bg-[#404040] border-none font-semibold rounded-full shadow-sm flex items-center gap-2"
        >
          Add Product
        </Button>
      </div>

      {/* Loading state */}
      {loading ? (
        <div className="flex justify-center items-center py-24">
          <Spin indicator={<LoadingOutlined style={{ fontSize: 36, color: '#282828' }} spin />} />
        </div>
      ) : products.length === 0 ? (
        <Empty 
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={<span className="text-gray-400 font-medium text-sm">Your catalog is empty. Add your first product to get started!</span>}
          className="py-20 border border-dashed border-gray-200 rounded-3xl bg-white shadow-sm"
        >
          <Button 
            type="primary" 
            onClick={() => { resetProductForm(); setIsProductModalOpen(true); }}
            className="h-10 px-5 bg-[#282828] hover:bg-[#404040] border-none font-semibold rounded-full shadow-sm mt-2"
          >
            Add Product
          </Button>
        </Empty>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <Card
              key={product.id}
              hoverable
              className="overflow-hidden border border-gray-100 rounded-2xl shadow-sm transition-all hover:shadow-md bg-white flex flex-col"
              bodyStyle={{ padding: '20px', flex: 1, display: 'flex', flexDirection: 'column' }}
              cover={
                <div className="relative h-56 bg-gray-50 flex items-center justify-center border-b border-gray-100 overflow-hidden">
                  <Image 
                    src={product.imageUrl} 
                    alt={product.name} 
                    fill 
                    className="object-cover transition-transform duration-500 hover:scale-105"
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  />
                </div>
              }
            >
              <div className="flex flex-col h-full flex-1">
                <div className="flex justify-between items-start gap-2 mb-2">
                  <Title level={4} className="text-gray-900 !mb-0 font-bold truncate flex-1">{product.name}</Title>
                  <Tag color="purple" className="font-semibold text-xs py-0.5 px-2 rounded-full m-0 border-none bg-purple-50 text-purple-600 truncate max-w-[120px]">{product.usp}</Tag>
                </div>
                <Paragraph className="text-gray-500 text-sm line-clamp-3 mb-6 flex-1 min-h-[60px] leading-relaxed">
                  {product.description}
                </Paragraph>
                <div className="flex gap-2 pt-4 border-t border-gray-50 mt-auto">
                  <Button 
                    type="primary"
                    icon={<ExperimentOutlined />}
                    onClick={() => { setSelectedProduct(product); setIsGenerateModalOpen(true); }}
                    className="flex-1 h-9 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 border-none font-bold rounded-xl flex items-center justify-center gap-1 shadow-sm text-white"
                  >
                    Generate Post
                  </Button>
                  <Button 
                    icon={<EditOutlined className="text-gray-500" />}
                    onClick={() => openEditProduct(product)}
                    className="h-9 w-9 rounded-xl flex items-center justify-center border-gray-200 hover:border-gray-400 bg-white"
                  />
                  <Popconfirm
                    title="Delete product"
                    description="Are you sure you want to delete this product from your catalog?"
                    okText="Yes"
                    cancelText="No"
                    onConfirm={() => handleDeleteProduct(product.id)}
                  >
                    <Button 
                      danger 
                      icon={<DeleteOutlined />} 
                      className="h-9 w-9 rounded-xl flex items-center justify-center border-red-200 hover:border-red-400 bg-white"
                    />
                  </Popconfirm>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Product Modal */}
      <Modal
        title={editingProduct ? "Edit Product" : "Add New Product"}
        open={isProductModalOpen}
        onCancel={() => setIsProductModalOpen(false)}
        onOk={handleProductSubmit}
        okText={editingProduct ? "Save Changes" : "Add Product"}
        okButtonProps={{ className: "bg-[#282828] hover:bg-[#404040] border-none font-semibold rounded-full px-5 h-9" }}
        cancelButtonProps={{ className: "rounded-full px-5 h-9" }}
        width={500}
        destroyOnClose
      >
        <div className="space-y-5 py-4">
          <div>
            <Text className="text-gray-700 font-semibold block mb-2">Product Image</Text>
            <div className="flex items-center gap-4">
              {imageUrl ? (
                <div className="relative w-24 h-24 rounded-xl border border-gray-200 overflow-hidden bg-gray-50">
                  <Image src={imageUrl} alt="Preview" fill className="object-cover" />
                  <Button 
                    size="small" 
                    danger 
                    className="absolute top-1 right-1 w-6 h-6 p-0 rounded-full flex items-center justify-center"
                    onClick={() => setImageUrl('')}
                  >
                    ✕
                  </Button>
                </div>
              ) : (
                <Upload 
                  beforeUpload={handleUploadImage}
                  showUploadList={false}
                  accept="image/*"
                >
                  <Button 
                    icon={<UploadOutlined />} 
                    loading={uploading}
                    className="h-24 w-24 rounded-xl border-dashed border-gray-300 hover:border-gray-400 bg-gray-50 flex flex-col items-center justify-center gap-1"
                  >
                    Upload
                  </Button>
                </Upload>
              )}
              <div className="flex-1">
                <Text type="secondary" className="text-xs leading-relaxed block">
                  Upload a high-quality photo of your product. AI will use this image for vision analysis to place your product in creative photoshoot scenes.
                </Text>
              </div>
            </div>
          </div>

          <div>
            <Text className="text-gray-700 font-semibold block mb-1.5">Product Name</Text>
            <Input 
              placeholder="e.g. HydroFlask 24oz Bottle" 
              value={name} 
              onChange={e => setName(e.target.value)} 
              className="rounded-lg h-10 border-gray-200"
            />
          </div>

          <div>
            <Text className="text-gray-700 font-semibold block mb-1.5">USP (Unique Selling Proposition)</Text>
            <Input 
              placeholder="e.g. Keeps cold for 24h" 
              value={usp} 
              onChange={e => setUsp(e.target.value)} 
              className="rounded-lg h-10 border-gray-200"
              maxLength={100}
            />
          </div>

          <div>
            <Text className="text-gray-700 font-semibold block mb-1.5">About the Product (Description)</Text>
            <TextArea 
              placeholder="Describe your product, its features, and details." 
              value={description} 
              onChange={e => setDescription(e.target.value)} 
              className="rounded-lg border-gray-200"
              rows={4}
              maxLength={1000}
            />
          </div>
        </div>
      </Modal>

      {/* AI Post Generation Modal */}
      <Modal
        title={
          <div className="flex items-center gap-2 text-gray-900 font-bold text-lg">
            <ExperimentOutlined className="text-purple-600" />
            <span>Generate Marketing Post</span>
          </div>
        }
        open={isGenerateModalOpen}
        onCancel={() => {
          if (!generating) {
            setIsGenerateModalOpen(false);
            setGenerationStep(0);
            setGeneratedImage('');
            setGeneratedCaption('');
            setGeneratedHashtags([]);
            setBulkResults({});
            setIsBulkMode(false);
          }
        }}
        footer={null}
        width={isBulkMode && generationStep === 4 ? 950 : 750}
        destroyOnClose
      >
        <div className="py-4">
          {generationStep === 0 ? (
            // Setup parameters form
            <div className="space-y-6">
              {/* Shoot With Selector */}
              <div>
                <Text className="text-gray-500 font-medium block uppercase tracking-wider text-xs mb-2">Shoot With</Text>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShootWith('Product')}
                    className={`flex items-center gap-2 px-5 py-2 rounded-full font-semibold text-sm border transition-all ${
                      shootWith === 'Product'
                        ? 'bg-indigo-50 border-indigo-600 text-indigo-700 shadow-sm'
                        : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <ShoppingOutlined /> Product
                  </button>
                  <button
                    type="button"
                    onClick={() => setShootWith('Model')}
                    className={`flex items-center gap-2 px-5 py-2 rounded-full font-semibold text-sm border transition-all ${
                      shootWith === 'Model'
                        ? 'bg-indigo-50 border-indigo-600 text-indigo-700 shadow-sm'
                        : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <UserOutlined /> Model
                  </button>
                </div>
                <Text className="text-gray-400 text-xs block mt-1.5">
                  {shootWith === 'Product' 
                    ? 'AI will stage your product natively in the ideal tabletop or studio scene.'
                    : 'AI will analyze your product and stage it with the ideal human model or lifestyle scene.'}
                </Text>
              </div>

              {/* Photoshoot Style Grid */}
              <div>
                <Text className="text-gray-500 font-medium block uppercase tracking-wider text-xs mb-2.5">Pick a photoshoot style</Text>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {STYLE_PRESETS.map((preset) => {
                    const isSelected = selectedStyle === preset.value;
                    return (
                      <div
                        key={preset.value}
                        onClick={() => setSelectedStyle(preset.value)}
                        className={`cursor-pointer border rounded-2xl p-4 transition-all duration-200 flex flex-col justify-between ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50/40 shadow-xs ring-1 ring-indigo-600/20'
                            : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-xs'
                        }`}
                      >
                        <div className="space-y-1">
                          <Text className="font-bold text-gray-900 block text-sm">{preset.label}</Text>
                          <Text className="text-gray-400 text-[11px] block leading-snug">{preset.desc}</Text>
                        </div>
                        <div className="flex justify-between items-center mt-3 pt-2 border-t border-gray-100/50">
                          <span className="text-[9px] font-semibold uppercase tracking-wider text-indigo-500 bg-indigo-50 px-1.5 py-0.5 rounded-md">
                            1 post
                          </span>
                          {isSelected && (
                            <span className="w-2 h-2 rounded-full bg-indigo-600 shadow-xs animate-pulse" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <Text className="text-gray-700 font-semibold block mb-1.5">Additional Styling / Generation Prompt Instructions (Optional)</Text>
                <TextArea
                  placeholder="e.g. Place it on wet stones surrounded by fresh green tea leaves. Ensure lighting is high contrast."
                  value={additionalInstructions}
                  onChange={e => setAdditionalInstructions(e.target.value)}
                  className="rounded-lg border-gray-200"
                  rows={4}
                  maxLength={1000}
                />
              </div>

              <div className="pt-2 flex justify-between items-center">
                <Button
                  icon={<ThunderboltOutlined />}
                  onClick={handleGenerateAll}
                  className="h-10 px-6 bg-[#4f46e5] text-white hover:bg-[#4338ca] border-none font-bold rounded-full shadow-sm flex items-center gap-1"
                >
                  Generate all 6 styles
                </Button>
                <div className="flex gap-2">
                  <Button 
                    onClick={() => setIsGenerateModalOpen(false)}
                    className="rounded-full px-5 h-10"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="primary"
                    icon={<ExperimentOutlined />}
                    onClick={handleGenerate}
                    className="h-10 px-6 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 border-none font-bold rounded-full text-white shadow-sm flex items-center gap-1"
                  >
                    Generate Single Style
                  </Button>
                </div>
              </div>
            </div>
          ) : generationStep > 0 && generationStep < 4 ? (
            // Loading and Progress steps
            isBulkMode ? (
              <div className="flex flex-col items-center justify-center py-10 space-y-6">
                <div className="text-center space-y-2">
                  <Text className="text-gray-900 font-bold text-lg block">Generating All 6 Photoshoot Styles</Text>
                  <Text className="text-gray-500 font-medium">AI is generating your product catalog in all styles concurrently...</Text>
                </div>
                <div className="grid grid-cols-2 gap-4 w-full max-w-xl bg-gray-50 border border-gray-100 rounded-3xl p-6">
                  {STYLE_PRESETS.map((preset) => {
                    const result = bulkResults[preset.value];
                    const status = result?.status || 'generating';
                    return (
                      <div key={preset.value} className="flex items-center justify-between bg-white border border-gray-100 rounded-xl p-3 shadow-sm">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{preset.label.split(' ')[0]}</span>
                          <Text className="font-semibold text-xs text-gray-700">{preset.label.split(' ').slice(1).join(' ')}</Text>
                        </div>
                        <div>
                          {status === 'generating' && (
                            <Spin indicator={<LoadingOutlined style={{ fontSize: 14, color: '#4f46e5' }} spin />} />
                          )}
                          {status === 'success' && (
                            <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 16 }} />
                          )}
                          {status === 'error' && (
                            <CloseCircleOutlined style={{ color: '#ff4d4f', fontSize: 16 }} />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 space-y-6">
                <Spin indicator={<LoadingOutlined style={{ fontSize: 42, color: '#4f46e5' }} spin />} />
                <div className="text-center space-y-2">
                  <Text className="text-gray-900 font-bold text-lg block">AI Content Creation Engine is Running</Text>
                  <Text className="text-gray-500 font-medium">Please wait while the AI generates your product photoshoot...</Text>
                </div>
                <div className="w-80 space-y-3 bg-gray-50 border border-gray-100 rounded-2xl p-4">
                  {[
                    '1. Analyzing product packaging with AI',
                    '2. Building photoshoot scene prompt',
                    '3. Generating product in scene (AI img2img)',
                    '4. Writing ad copy & hashtags',
                  ].map((s, idx) => {
                    const isActive = idx === generationStep - 1;
                    const isDone = idx < generationStep - 1;
                    return (
                      <div key={idx} className="flex items-center gap-2">
                        <div className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
                          isDone ? 'bg-green-100 text-green-600' :
                          isActive ? 'bg-indigo-100 text-indigo-600 border border-indigo-200' :
                          'bg-gray-100 text-gray-400'
                        }`}>
                          {isDone ? '✓' : idx + 1}
                        </div>
                        <Text className={`text-xs font-semibold ${
                          isDone ? 'text-green-600' :
                          isActive ? 'text-indigo-600 font-bold' :
                          'text-gray-400'
                        }`}>
                          {s}
                        </Text>
                      </div>
                    );
                  })}
                </div>
              </div>
            )
          ) : isBulkMode ? (
            // Bulk Results preview
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                {/* Left side: Styles tabs/grid (Col span 2) */}
                <div className="lg:col-span-2 space-y-3 max-h-[500px] overflow-y-auto pr-1">
                  <Text className="text-gray-500 font-semibold block uppercase tracking-wider text-xs mb-2">Select a style variation</Text>
                  <div className="grid grid-cols-2 gap-2">
                    {STYLE_PRESETS.map((preset) => {
                      const res = bulkResults[preset.value];
                      const isSelected = activePreviewStyle === preset.value;
                      const status = res?.status || 'idle';
                      
                      return (
                        <div
                          key={preset.value}
                          onClick={() => {
                            if (status === 'success' || status === 'error' || status === 'generating') {
                              setActivePreviewStyle(preset.value);
                            }
                          }}
                          className={`cursor-pointer border rounded-xl p-3 transition-all flex flex-col justify-between h-28 relative ${
                            isSelected
                              ? 'border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-600/20'
                              : 'border-gray-200 bg-white hover:border-gray-300'
                          }`}
                        >
                          <div className="flex justify-between items-start gap-1">
                            <span className="font-bold text-gray-900 text-xs truncate">{preset.label}</span>
                            {status === 'success' && (
                              <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 12 }} />
                            )}
                            {status === 'error' && (
                              <CloseCircleOutlined style={{ color: '#ff4d4f', fontSize: 12 }} />
                            )}
                          </div>
                          
                          <div className="flex-1 flex items-center justify-center mt-2 relative overflow-hidden rounded-lg bg-gray-50 border border-gray-100">
                            {status === 'generating' ? (
                              <Spin size="small" indicator={<LoadingOutlined style={{ fontSize: 14 }} spin />} />
                            ) : status === 'success' && res.imageUrl ? (
                              <div className="relative w-full h-full">
                                <Image src={res.imageUrl} alt={preset.label} fill className="object-cover" />
                              </div>
                            ) : status === 'error' ? (
                              <span className="text-[9px] text-red-500 font-medium text-center px-1 truncate w-full">Error</span>
                            ) : (
                              <span className="text-[10px] text-gray-400">Empty</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Right side: Selected style preview (Col span 3) */}
                <div className="lg:col-span-3 bg-gray-50/50 border border-gray-100 rounded-2xl p-5 flex flex-col justify-between min-h-[500px]">
                  {(() => {
                    const activeResult = bulkResults[activePreviewStyle];
                    if (!activeResult) return <div className="flex-1 flex items-center justify-center text-gray-400">No selection</div>;
                    
                    if (activeResult.status === 'generating') {
                      return (
                        <div className="flex-1 flex flex-col items-center justify-center space-y-4">
                          <Spin indicator={<LoadingOutlined style={{ fontSize: 32, color: '#4f46e5' }} spin />} />
                          <Text className="text-gray-500 font-medium">Generating {activePreviewStyle} style...</Text>
                        </div>
                      );
                    }

                    if (activeResult.status === 'error') {
                      return (
                        <div className="flex-1 flex flex-col items-center justify-center space-y-4 p-6 text-center">
                          <CloseCircleOutlined style={{ color: '#ff4d4f', fontSize: 48 }} />
                          <div className="space-y-1">
                            <Text className="text-gray-900 font-bold block">Style Generation Failed</Text>
                            <Text className="text-gray-500 text-xs block">{activeResult.error || 'Unknown error occurred'}</Text>
                          </div>
                          <Button 
                            type="primary" 
                            icon={<ReloadOutlined />} 
                            onClick={() => handleRegenerateSingleStyle(activePreviewStyle)}
                            className="bg-indigo-600 hover:bg-indigo-500 border-none rounded-full"
                          >
                            Retry Style
                          </Button>
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-4 flex-1 flex flex-col justify-between">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
                          {/* Image */}
                          <div>
                            <Text className="text-gray-700 font-semibold block mb-2">{activePreviewStyle} Photoshoot Image</Text>
                            <div className="relative h-[240px] w-full rounded-xl border border-gray-200 overflow-hidden bg-gray-100">
                              {activeResult.imageUrl && (
                                <Image src={activeResult.imageUrl} alt={activePreviewStyle} fill className="object-cover" />
                              )}
                            </div>
                            <Button 
                              size="small" 
                              icon={<ReloadOutlined />}
                              onClick={() => handleRegenerateSingleStyle(activePreviewStyle)}
                              className="mt-2 text-xs border-gray-200 text-gray-600 rounded-lg hover:border-gray-400"
                            >
                              Regenerate Style
                            </Button>
                          </div>
                          
                          {/* Copy */}
                          <div className="flex flex-col h-full justify-between">
                            <div>
                              <Text className="text-gray-700 font-semibold block mb-2">AI Copywriting</Text>
                              <div className="bg-white border border-gray-200 rounded-xl p-3 overflow-y-auto max-h-[220px]">
                                <Paragraph className="text-gray-800 text-[13px] whitespace-pre-wrap leading-relaxed m-0">
                                  {activeResult.caption}
                                </Paragraph>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-1 mt-2">
                              {activeResult.hashtags.map((tag, idx) => (
                                <Tag key={idx} color="indigo" className="font-semibold text-[10px] py-0.5 px-2 rounded-full border-none m-0 bg-indigo-50 text-indigo-600">
                                  #{tag.replace(/^#/, '')}
                                </Tag>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Handoff actions */}
              <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                <Button 
                  onClick={() => setGenerationStep(0)}
                  className="rounded-full px-5 h-10 font-semibold border-gray-200 hover:border-gray-400"
                >
                  Back to Parameters
                </Button>
                <div className="flex gap-2">
                  <Button
                    type="primary"
                    icon={<ArrowRightOutlined />}
                    onClick={handleHandoffToComposer}
                    disabled={bulkResults[activePreviewStyle]?.status !== 'success'}
                    className="h-10 px-6 bg-[#282828] hover:bg-[#404040] border-none font-bold rounded-full text-white shadow-sm flex items-center gap-1"
                  >
                    Use selected style in Composer
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            // Results preview
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50/50 border border-gray-100 rounded-2xl p-5">
                {/* Generated Image preview */}
                <div>
                  <Text className="text-gray-700 font-semibold block mb-2">AI Generated Concept Photo</Text>
                  <div className="relative h-[300px] w-full rounded-xl border border-gray-200 overflow-hidden bg-gray-100">
                    <Image src={generatedImage} alt="Generated post" fill className="object-cover" />
                  </div>
                </div>

                {/* Generated Text copy preview */}
                <div className="flex flex-col">
                  <Text className="text-gray-700 font-semibold block mb-2">AI Generated Copywriting</Text>
                  <div className="flex-1 bg-white border border-gray-200 rounded-xl p-4 overflow-y-auto max-h-[300px]">
                    <Paragraph className="text-gray-800 text-sm whitespace-pre-wrap leading-relaxed">
                      {generatedCaption}
                    </Paragraph>
                    <div className="flex flex-wrap gap-1.5 mt-4">
                      {generatedHashtags.map((tag, idx) => (
                        <Tag key={idx} color="indigo" className="font-semibold text-xs py-0.5 px-2.5 rounded-full border-none m-0 bg-indigo-50 text-indigo-600">
                          #{tag.replace(/^#/, '')}
                        </Tag>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Handoff actions */}
              <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
                <Button 
                  onClick={() => setGenerationStep(0)}
                  className="rounded-full px-5 h-10 font-semibold border-gray-200 hover:border-gray-400"
                >
                  Regenerate
                </Button>
                <Button
                  type="primary"
                  icon={<ArrowRightOutlined />}
                  onClick={handleHandoffToComposer}
                  className="h-10 px-6 bg-[#282828] hover:bg-[#404040] border-none font-bold rounded-full text-white shadow-sm flex items-center gap-1"
                >
                  Create Social Post
                </Button>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
