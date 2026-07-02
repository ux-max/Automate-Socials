"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Modal, Tabs, Input, Button, Spin, Tag, Empty, message } from 'antd';
import { 
  SearchOutlined, 
  LoadingOutlined, 
  GoogleOutlined, 
  CloudOutlined, 
  PictureOutlined, 
  DisconnectOutlined,
  EditOutlined
} from '@ant-design/icons';

declare global {
  interface Window {
    gapi: any;
    google: any;
  }
}

interface MediaPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMediaSelected: (url: string) => void;
  defaultTab?: string;
}

const POPULAR_TAGS = ['Marketing', 'Technology', 'Office', 'Nature', 'Startup', 'Minimalist'];

export default function MediaPickerModal({ isOpen, onClose, onMediaSelected, defaultTab = '1' }: MediaPickerModalProps) {
  const [activeTab, setActiveTab] = useState(defaultTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(defaultTab);
    }
  }, [isOpen, defaultTab]);
  
  // Unsplash States
  const [unsplashQuery, setUnsplashQuery] = useState('');
  const [unsplashImages, setUnsplashImages] = useState<any[]>([]);
  const [unsplashLoading, setUnsplashLoading] = useState(false);
  const [unsplashPage, setUnsplashPage] = useState(1);
  const [hasMoreUnsplash, setHasMoreUnsplash] = useState(true);

  // Google Integration States
  const [googleConnected, setGoogleConnected] = useState<boolean | null>(null);
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleAuthData, setGoogleAuthData] = useState<{ accessToken: string; apiKey: string; clientId: string } | null>(null);
  const [checkingGoogle, setCheckingGoogle] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [apiLoaded, setApiLoaded] = useState(false);

  // Canva Integration States
  const [canvaConnected, setCanvaConnected] = useState<boolean | null>(null);
  const [canvaUsername, setCanvaUsername] = useState('');
  const [checkingCanva, setCheckingCanva] = useState(false);
  const [canvaLoading, setCanvaLoading] = useState(false);
  const [canvaExporting, setCanvaExporting] = useState(false);
  const [canvaDesigns, setCanvaDesigns] = useState<any[]>([]);
  const [canvaSearchQuery, setCanvaSearchQuery] = useState('');
  const [canvaContinuation, setCanvaContinuation] = useState('');

  // Dynamic Google script loading
  const loadGoogleAPI = (): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (window.gapi && window.google) {
        setApiLoaded(true);
        resolve();
        return;
      }

      // Check if scripts are already in the DOM
      if (document.getElementById('gapi-script')) {
        const checkInterval = setInterval(() => {
          if (window.gapi && window.google) {
            clearInterval(checkInterval);
            setApiLoaded(true);
            resolve();
          }
        }, 100);
        return;
      }

      const scriptGapi = document.createElement('script');
      scriptGapi.id = 'gapi-script';
      scriptGapi.src = 'https://apis.google.com/js/api.js';
      scriptGapi.async = true;
      scriptGapi.defer = true;
      
      scriptGapi.onload = () => {
        window.gapi.load('picker', {
          callback: () => {
            const scriptGis = document.createElement('script');
            scriptGis.src = 'https://accounts.google.com/gsi/client';
            scriptGis.async = true;
            scriptGis.defer = true;
            scriptGis.onload = () => {
              setApiLoaded(true);
              resolve();
            };
            scriptGis.onerror = reject;
            document.body.appendChild(scriptGis);
          }
        });
      };
      scriptGapi.onerror = reject;
      document.body.appendChild(scriptGapi);
    });
  };

  const checkGoogleConnection = async () => {
    setCheckingGoogle(true);
    try {
      const res = await fetch('/api/integrations/google/check');
      if (res.ok) {
        const data = await res.json();
        if (data.connected) {
          setGoogleConnected(true);
          setGoogleEmail(data.email || 'Google Account');
          setGoogleAuthData({
            accessToken: data.accessToken,
            apiKey: data.apiKey,
            clientId: data.clientId,
          });
          // Pre-load Google scripts in background
          loadGoogleAPI().catch(err => console.error('Failed to load Google scripts', err));
        } else {
          setGoogleConnected(false);
        }
      } else {
        setGoogleConnected(false);
      }
    } catch (err) {
      console.error(err);
      setGoogleConnected(false);
    } finally {
      setCheckingGoogle(false);
    }
  };

  const checkCanvaConnection = async () => {
    setCheckingCanva(true);
    try {
      const res = await fetch('/api/integrations/canva/check');
      if (res.ok) {
        const data = await res.json();
        if (data.connected) {
          setCanvaConnected(true);
          setCanvaUsername(data.username || 'Canva Account');
          // Fetch designs automatically
          fetchCanvaDesigns('', true);
        } else {
          setCanvaConnected(false);
        }
      } else {
        setCanvaConnected(false);
      }
    } catch (err) {
      console.error(err);
      setCanvaConnected(false);
    } finally {
      setCheckingCanva(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      checkGoogleConnection();
      checkCanvaConnection();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleOAuthMessage = (event: MessageEvent) => {
      if (event.data === 'GoogleDriveConnected') {
        checkGoogleConnection();
        message.success('Successfully connected Google account!');
      } else if (event.data === 'CanvaConnected') {
        checkCanvaConnection();
        message.success('Successfully connected Canva account!');
      }
    };
    window.addEventListener('message', handleOAuthMessage);
    return () => window.removeEventListener('message', handleOAuthMessage);
  }, []);

  const handleGoogleConnect = () => {
    const width = 600;
    const height = 650;
    const left = window.screen.width / 2 - width / 2;
    const top = window.screen.height / 2 - height / 2;
    
    const popup = window.open(
      '/api/auth/google-drive',
      'Connect Google Drive',
      `width=${width},height=${height},top=${top},left=${left},resizable=yes,scrollbars=yes,status=yes`
    );

    if (popup) {
      const interval = setInterval(() => {
        if (popup.closed) {
          clearInterval(interval);
          checkGoogleConnection();
        }
      }, 1000);
    } else {
      message.error('Popup blocker prevented opening authorization window. Please allow popups.');
    }
  };

  const handleGoogleDisconnect = async () => {
    try {
      const res = await fetch('/api/integrations/google/disconnect', { method: 'POST' });
      if (res.ok) {
        setGoogleConnected(false);
        setGoogleEmail('');
        setGoogleAuthData(null);
        message.success('Google account disconnected successfully');
      } else {
        message.error('Failed to disconnect Google account');
      }
    } catch (err) {
      console.error(err);
      message.error('Failed to disconnect Google account');
    }
  };

  const fetchCanvaDesigns = async (queryText = '', reset = false) => {
    setCanvaLoading(true);
    try {
      const continuationParam = reset ? '' : canvaContinuation;
      const res = await fetch(
        `/api/integrations/canva/designs?query=${encodeURIComponent(queryText)}&continuation=${continuationParam}`
      );
      if (res.ok) {
        const data = await res.json();
        const items = data.items || [];
        if (reset) {
          setCanvaDesigns(items);
        } else {
          setCanvaDesigns((prev) => [...prev, ...items]);
        }
        setCanvaContinuation(data.continuation || '');
      } else {
        const err = await res.json();
        message.error(err.error || 'Failed to retrieve designs from Canva');
      }
    } catch (err) {
      console.error(err);
      message.error('Failed to load Canva designs');
    } finally {
      setCanvaLoading(false);
    }
  };

  const handleCanvaConnect = () => {
    const width = 600;
    const height = 650;
    const left = window.screen.width / 2 - width / 2;
    const top = window.screen.height / 2 - height / 2;
    
    const popup = window.open(
      '/api/auth/canva',
      'Connect Canva',
      `width=${width},height=${height},top=${top},left=${left},resizable=yes,scrollbars=yes,status=yes`
    );

    if (popup) {
      const interval = setInterval(() => {
        if (popup.closed) {
          clearInterval(interval);
          checkCanvaConnection();
        }
      }, 1000);
    } else {
      message.error('Popup blocker prevented opening authorization window. Please allow popups.');
    }
  };

  const handleCanvaDisconnect = async () => {
    try {
      const res = await fetch('/api/integrations/canva/disconnect', { method: 'POST' });
      if (res.ok) {
        setCanvaConnected(false);
        setCanvaUsername('');
        setCanvaDesigns([]);
        setCanvaContinuation('');
        message.success('Canva disconnected successfully');
      } else {
        message.error('Failed to disconnect Canva account');
      }
    } catch (err) {
      console.error(err);
      message.error('Failed to disconnect Canva account');
    }
  };

  const handleExportCanvaDesign = async (designId: string, title: string) => {
    setCanvaExporting(true);
    const hide = message.loading(`Exporting design "${title || 'Canva Design'}" from Canva...`, 0);
    try {
      const res = await fetch('/api/integrations/canva/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ designId }),
      });

      if (res.ok) {
        const result = await res.json();
        onMediaSelected(result.url);
        message.success('Canva design successfully imported!');
        onClose();
      } else {
        const errData = await res.json();
        message.error(errData.error || 'Failed to export design from Canva');
      }
    } catch (err) {
      console.error(err);
      message.error('Error exporting Canva design');
    } finally {
      hide();
      setCanvaExporting(false);
    }
  };

  const triggerGooglePicker = async (viewType: 'drive' | 'photos') => {
    if (!googleAuthData) {
      message.error('Google account not connected');
      return;
    }

    const openPicker = () => {
      if (!window.google || !window.gapi) {
        message.error('Google client library is still loading. Please try again in a moment.');
        return;
      }

      try {
        let view;
        if (viewType === 'photos') {
          // Google ViewId.PHOTOS is deprecated in Picker. 
          // We load DocsView (DOCS_IMAGES) to browse all pictures safely without 403.
          view = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS_IMAGES);
          view.setSelectFolderEnabled(false);
        } else {
          // General Drive view for all documents (including images, videos, folders, PDFs, etc.)
          view = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS);
          view.setSelectFolderEnabled(true);
        }

        const picker = new window.google.picker.PickerBuilder()
          .addView(view)
          .setOAuthToken(googleAuthData.accessToken)
          .setDeveloperKey(googleAuthData.apiKey)
          .setOrigin(window.location.origin)
          .setCallback(async (data: any) => {
            if (data.action === window.google.picker.Action.PICKED) {
              const doc = data.docs[0];
              const fileId = doc.id;
              const filename = doc.name;
              
              setDownloading(true);
              const hide = message.loading(`Importing ${filename} from Google...`, 0);
              try {
                const res = await fetch('/api/integrations/media-download', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    fileId,
                    filename,
                    platform: viewType === 'photos' ? 'google-photos' : 'google-drive',
                  }),
                });

                if (res.ok) {
                  const result = await res.json();
                  onMediaSelected(result.url);
                  message.success('Asset successfully imported!');
                  onClose();
                } else {
                  const errData = await res.json();
                  message.error(errData.error || 'Failed to import asset');
                }
              } catch (err) {
                console.error(err);
                message.error('Error importing asset');
              } finally {
                hide();
                setDownloading(false);
              }
            }
          })
          .build();

        picker.setVisible(true);
      } catch (err) {
        console.error('Picker initialization error:', err);
        message.error('Failed to open Google Picker. Please ensure your popups are enabled and check connection.');
      }
    };

    if (!apiLoaded) {
      const hideLoading = message.loading('Loading Google client libraries...', 0);
      try {
        await loadGoogleAPI();
        hideLoading();
        openPicker();
      } catch (e) {
        hideLoading();
        message.error('Failed to load Google libraries');
      }
    } else {
      openPicker();
    }
  };

  // Unsplash search
  const handleUnsplashSearch = async (queryText: string, pageNum = 1) => {
    if (!queryText.trim()) return;
    setUnsplashLoading(true);
    try {
      const res = await fetch(`/api/integrations/unsplash?query=${encodeURIComponent(queryText)}&page=${pageNum}&per_page=12`);
      if (res.ok) {
        const data = await res.json();
        const results = data.results || [];
        if (pageNum === 1) {
          setUnsplashImages(results);
        } else {
          setUnsplashImages((prev) => [...prev, ...results]);
        }
        setHasMoreUnsplash(results.length === 12);
        setUnsplashPage(pageNum);
      } else {
        const err = await res.json();
        message.error(err.error || 'Failed to search Unsplash');
      }
    } catch (err) {
      console.error(err);
      message.error('Failed to search Unsplash');
    } finally {
      setUnsplashLoading(false);
    }
  };

  const handleDownloadUnsplash = async (imgUrl: string, photographer: string) => {
    setDownloading(true);
    const hide = message.loading('Downloading Unsplash image...', 0);
    try {
      const res = await fetch('/api/integrations/media-download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: imgUrl,
          filename: `unsplash_${photographer.toLowerCase().replace(/[^a-z0-9]/g, '_')}.png`,
        }),
      });

      if (res.ok) {
        const result = await res.json();
        onMediaSelected(result.url);
        message.success('Image added successfully!');
        onClose();
      } else {
        const errData = await res.json();
        message.error(errData.error || 'Failed to download image');
      }
    } catch (err) {
      console.error(err);
      message.error('Failed to download image');
    } finally {
      hide();
      setDownloading(false);
    }
  };

  const antIcon = <LoadingOutlined style={{ fontSize: 24 }} spin />;

  return (
    <Modal
      title={<div className="text-lg font-bold text-gray-800">Media Integrations Picker</div>}
      open={isOpen}
      onCancel={onClose}
      footer={null}
      width={780}
      bodyStyle={{ padding: '8px 24px 24px 24px' }}
      className="glassmorphic-modal"
    >
      <Tabs activeKey={activeTab} onChange={setActiveTab} items={[
        {
          key: '1',
          label: (
            <span className="flex items-center gap-1.5 font-medium">
              <PictureOutlined /> Unsplash
            </span>
          ),
          children: (
            <div className="flex flex-col gap-4 pt-2">
              <div className="flex gap-2">
                <Input
                  placeholder="Search millions of high-resolution royalty-free photos..."
                  value={unsplashQuery}
                  onChange={(e) => setUnsplashQuery(e.target.value)}
                  onPressEnter={() => handleUnsplashSearch(unsplashQuery, 1)}
                  prefix={<SearchOutlined className="text-gray-400" />}
                  size="large"
                  className="rounded-xl"
                />
                <Button 
                  type="primary" 
                  onClick={() => handleUnsplashSearch(unsplashQuery, 1)}
                  size="large"
                  className="bg-[#282828] hover:bg-[#404040] border-none rounded-xl px-6"
                >
                  Search
                </Button>
              </div>

              {/* Suggestions */}
              <div className="flex flex-wrap gap-2 items-center">
                <span className="text-xs text-gray-400 font-medium">Popular:</span>
                {POPULAR_TAGS.map(tag => (
                  <Tag 
                    key={tag} 
                    className="cursor-pointer hover:bg-gray-100 hover:text-gray-900 border-gray-200 text-gray-500 rounded-full px-3 py-0.5 text-xs transition-colors"
                    onClick={() => {
                      setUnsplashQuery(tag);
                      handleUnsplashSearch(tag, 1);
                    }}
                  >
                    {tag}
                  </Tag>
                ))}
              </div>

              {/* Grid / Images */}
              {unsplashLoading && unsplashImages.length === 0 ? (
                <div className="flex justify-center items-center py-20">
                  <Spin indicator={antIcon} />
                </div>
              ) : unsplashImages.length > 0 ? (
                <div className="flex flex-col gap-6">
                  <div className="grid grid-cols-3 gap-4 max-h-[400px] overflow-y-auto pr-1">
                    {unsplashImages.map(img => (
                      <div 
                        key={img.id} 
                        className="group relative aspect-video rounded-xl overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-all border border-gray-100 bg-gray-50"
                        onClick={() => handleDownloadUnsplash(img.urls.regular, img.user.name)}
                      >
                        <img 
                          src={img.urls.small} 
                          alt={img.alt_description} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-end p-3">
                          <p className="text-[11px] text-white font-medium truncate">
                            Photo by <span className="underline">{img.user.name}</span>
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {hasMoreUnsplash && (
                    <div className="flex justify-center">
                      <Button 
                        onClick={() => handleUnsplashSearch(unsplashQuery, unsplashPage + 1)}
                        loading={unsplashLoading}
                        className="rounded-xl font-medium border-gray-200"
                      >
                        Load More Images
                      </Button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-16">
                  <Empty description="Search for photos to display results" />
                </div>
              )}
            </div>
          )
        },
        {
          key: '2',
          label: (
            <span className="flex items-center gap-1.5 font-medium">
              <GoogleOutlined /> Google Drive
            </span>
          ),
          children: (
            <div className="pt-4 pb-2">
              {checkingGoogle ? (
                <div className="flex justify-center items-center py-12">
                  <Spin indicator={antIcon} />
                </div>
              ) : googleConnected ? (
                <div className="bg-gray-50/50 border border-gray-100 rounded-2xl p-6 text-center max-w-md mx-auto">
                  <div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4 text-green-500 text-xl">
                    <CloudOutlined />
                  </div>
                  <h4 className="text-base font-bold text-gray-800 mb-1">Google Account Connected</h4>
                  <p className="text-sm text-gray-500 mb-6">{googleEmail}</p>

                  <div className="flex flex-col gap-3">
                    <Button 
                      type="primary" 
                      onClick={() => triggerGooglePicker('drive')} 
                      size="large"
                      loading={downloading}
                      className="bg-[#282828] hover:bg-[#404040] border-none rounded-xl font-bold w-full h-11"
                    >
                      Browse Google Drive
                    </Button>
                    <Button 
                      type="text" 
                      danger 
                      icon={<DisconnectOutlined />}
                      onClick={handleGoogleDisconnect}
                      className="text-xs font-semibold hover:bg-red-50 rounded-xl"
                    >
                      Disconnect Account
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="border border-gray-100 rounded-2xl p-8 text-center max-w-md mx-auto bg-white shadow-sm">
                  <img 
                    src="https://ssl.gstatic.com/images/branding/product/1x/drive_2020q4_48dp.png" 
                    className="w-14 h-14 mx-auto mb-4 object-contain" 
                    alt="Google Drive" 
                  />
                  <h4 className="text-base font-bold text-gray-800 mb-2">Import from Google Drive</h4>
                  <p className="text-sm text-gray-500 mb-6 leading-relaxed">
                    Securely connect your Google Account to browse and select image and video assets directly from your Drive.
                  </p>
                  <Button 
                    type="primary" 
                    icon={<GoogleOutlined />}
                    onClick={handleGoogleConnect}
                    size="large"
                    className="bg-[#4285F4] hover:bg-[#357AE8] border-none rounded-xl font-bold px-8 h-11"
                  >
                    Connect Google Account
                  </Button>
                </div>
              )}
            </div>
          )
        },
        {
          key: '3',
          label: (
            <span className="flex items-center gap-1.5 font-medium">
              <PictureOutlined /> Google Photos
            </span>
          ),
          children: (
            <div className="pt-4 pb-2">
              {checkingGoogle ? (
                <div className="flex justify-center items-center py-12">
                  <Spin indicator={antIcon} />
                </div>
              ) : googleConnected ? (
                <div className="bg-gray-50/50 border border-gray-100 rounded-2xl p-6 text-center max-w-md mx-auto">
                  <div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4 text-green-500 text-xl">
                    <PictureOutlined />
                  </div>
                  <h4 className="text-base font-bold text-gray-800 mb-1">Google Account Connected</h4>
                  <p className="text-sm text-gray-500 mb-6">{googleEmail}</p>

                  <div className="flex flex-col gap-3">
                    <Button 
                      type="primary" 
                      onClick={() => triggerGooglePicker('photos')} 
                      size="large"
                      loading={downloading}
                      className="bg-[#282828] hover:bg-[#404040] border-none rounded-xl font-bold w-full h-11"
                    >
                      Browse Google Photos
                    </Button>
                    <Button 
                      type="text" 
                      danger 
                      icon={<DisconnectOutlined />}
                      onClick={handleGoogleDisconnect}
                      className="text-xs font-semibold hover:bg-red-50 rounded-xl"
                    >
                      Disconnect Account
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="border border-gray-100 rounded-2xl p-8 text-center max-w-md mx-auto bg-white shadow-sm">
                  <img 
                    src="https://www.gstatic.com/images/branding/product/1x/photos_96dp.png" 
                    className="w-14 h-14 mx-auto mb-4 object-contain" 
                    alt="Google Photos" 
                  />
                  <h4 className="text-base font-bold text-gray-800 mb-2">Import from Google Photos</h4>
                  <p className="text-sm text-gray-500 mb-6 leading-relaxed">
                    Connect your Google Account to easily search and choose images or videos from your library of memories.
                  </p>
                  <Button 
                    type="primary" 
                    icon={<GoogleOutlined />}
                    onClick={handleGoogleConnect}
                    size="large"
                    className="bg-[#4285F4] hover:bg-[#357AE8] border-none rounded-xl font-bold px-8 h-11"
                  >
                    Connect Google Account
                  </Button>
                </div>
              )}
            </div>
          )
        },
        {
          key: '4',
          label: (
            <span className="flex items-center gap-1.5 font-medium">
              <EditOutlined /> Canva
            </span>
          ),
          children: (
            <div className="flex flex-col gap-4 pt-2">
              {checkingCanva ? (
                <div className="flex justify-center items-center py-12">
                  <Spin indicator={antIcon} />
                </div>
              ) : canvaConnected ? (
                <div className="flex flex-col gap-4">
                  <div className="flex gap-2 justify-between items-center">
                    <div className="flex gap-2 flex-1">
                      <Input
                        placeholder="Search Canva designs..."
                        value={canvaSearchQuery}
                        onChange={(e) => setCanvaSearchQuery(e.target.value)}
                        onPressEnter={() => fetchCanvaDesigns(canvaSearchQuery, true)}
                        prefix={<SearchOutlined className="text-gray-400" />}
                        size="large"
                        className="rounded-xl"
                      />
                      <Button 
                        type="primary" 
                        onClick={() => fetchCanvaDesigns(canvaSearchQuery, true)}
                        size="large"
                        className="bg-[#282828] hover:bg-[#404040] border-none rounded-xl px-6"
                      >
                        Search
                      </Button>
                    </div>
                    <Button 
                      type="text" 
                      danger 
                      icon={<DisconnectOutlined />}
                      onClick={handleCanvaDisconnect}
                      className="text-xs font-semibold hover:bg-red-50 rounded-xl"
                    >
                      Disconnect ({canvaUsername})
                    </Button>
                  </div>

                  {canvaLoading && canvaDesigns.length === 0 ? (
                    <div className="flex justify-center items-center py-20">
                      <Spin indicator={antIcon} />
                    </div>
                  ) : canvaDesigns.length > 0 ? (
                    <div className="flex flex-col gap-6">
                      <div className="grid grid-cols-3 gap-4 max-h-[360px] overflow-y-auto pr-1">
                        {canvaDesigns.map((design) => (
                          <div 
                            key={design.id} 
                            className="group relative aspect-video rounded-xl overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-all border border-gray-100 bg-gray-50 flex items-center justify-center"
                            onClick={() => handleExportCanvaDesign(design.id, design.title)}
                          >
                            {design.thumbnail?.url ? (
                              <img 
                                src={design.thumbnail.url} 
                                alt={design.title} 
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            ) : (
                              <div className="p-3 text-center text-xs text-gray-500 font-semibold truncate w-full">
                                {design.title}
                              </div>
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-end p-3">
                              <p className="text-[11px] text-white font-medium truncate">
                                {design.title || 'Untitled Design'}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>

                      {canvaContinuation && (
                        <div className="flex justify-center">
                          <Button 
                            onClick={() => fetchCanvaDesigns(canvaSearchQuery, false)}
                            loading={canvaLoading}
                            className="rounded-xl font-medium border-gray-200"
                          >
                            Load More Designs
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="py-16">
                      <Empty description="No Canva designs found. Search or create one on Canva." />
                    </div>
                  )}
                </div>
              ) : (
                <div className="border border-gray-100 rounded-2xl p-8 text-center max-w-md mx-auto bg-white shadow-sm">
                  <img 
                    src="https://www.canva.com/favicon.ico" 
                    className="w-14 h-14 mx-auto mb-4 object-contain" 
                    alt="Canva Logo" 
                  />
                  <h4 className="text-base font-bold text-gray-800 mb-2">Import from Canva Connect</h4>
                  <p className="text-sm text-gray-500 mb-6 leading-relaxed">
                    Connect your Canva account to browse your designs, export them automatically, and attach them directly to your social media draft.
                  </p>
                  <Button 
                    type="primary" 
                    icon={<EditOutlined />}
                    onClick={handleCanvaConnect}
                    size="large"
                    className="bg-[#8B3DFF] hover:bg-[#772FE8] border-none rounded-xl font-bold px-8 h-11"
                  >
                    Connect Canva Account
                  </Button>
                </div>
              )}
            </div>
          )
        }
      ]} />
    </Modal>
  );
}
