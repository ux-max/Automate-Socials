"use client";

import React, { useState, useRef, useEffect } from 'react';
import { 
  DndContext, 
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragOverEvent,
  DragEndEvent,
  defaultDropAnimationSideEffects
} from '@dnd-kit/core';
import { 
  SortableContext, 
  arrayMove, 
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  horizontalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Button, Typography, Dropdown, Input, Avatar, Tag, Modal, Select, Tabs, Popover, message, Spin } from 'antd';
import { PlusOutlined, MoreOutlined, SendOutlined, PlayCircleOutlined, PicCenterOutlined, AlignLeftOutlined, PictureOutlined, ThunderboltOutlined, LoadingOutlined, TagOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';

const { Title, Text, Paragraph } = Typography;
const { TextArea } = Input;

type IdeaType = 'Text' | 'Video' | 'Carousel' | 'Reel';

interface Idea {
  id: string;
  columnId: string;
  text: string;
  type: IdeaType;
  tags?: string[];
  imageUrl?: string | null;
}

const TYPE_ICONS: Record<IdeaType, React.ReactNode> = {
  'Text': <AlignLeftOutlined />,
  'Video': <PlayCircleOutlined />,
  'Carousel': <PicCenterOutlined />,
  'Reel': <PlayCircleOutlined />
};

const TYPE_COLORS: Record<IdeaType, string> = {
  'Text': 'default',
  'Video': 'error',
  'Carousel': 'processing',
  'Reel': 'warning'
};

const COLUMN_COLORS = [
  'bg-purple-50',
  'bg-yellow-50',
  'bg-red-50',
  'bg-indigo-50',
  'bg-pink-50',
  'bg-orange-50',
  'bg-teal-50',
  'bg-cyan-50'
];

const MOCK_TEMPLATES = [
  { id: 't1', title: 'Product Launch', tags: ['#Promotion', '#Announcement'], type: 'Carousel', text: 'Exciting news! We are thrilled to announce the launch of [Product Name]. Here are the top 3 features that make it special: 1. [Feature 1], 2. [Feature 2], 3. [Feature 3]. Get yours today at [Link]!' },
  { id: 't2', title: 'Hiring Announcement', tags: ['#Hiring', '#Company'], type: 'Text', text: 'We are growing! Our team is looking for a talented [Job Title] to join our mission. If you are passionate about [Industry/Skill] and want to make an impact, apply here: [Link]' },
  { id: 't3', title: 'Tips & Tricks', tags: ['#Tips', '#Educational'], type: 'Carousel', text: 'Want to get better at [Topic]? Here are 5 quick tips to level up your skills:\n1. [Tip 1]\n2. [Tip 2]\n3. [Tip 3]\n4. [Tip 4]\n5. [Tip 5]\nSave this post for later!' },
  { id: 't4', title: 'Behind the Scenes', tags: ['#Culture', '#BehindTheScenes'], type: 'Reel', text: 'Ever wonder what a day in the life looks like at [Company Name]? Here is a sneak peek into how we build [Product/Service]. Let us know what you think in the comments!' },
  { id: 't5', title: 'Customer Testimonial', tags: ['#SocialProof', '#Review'], type: 'Text', text: '"[Quote from Customer]" - We love hearing feedback like this from [Customer Name]. Thank you for trusting us to help you achieve [Result]!' },
  { id: 't6', title: 'Question to Audience', tags: ['#Engagement', '#Question'], type: 'Text', text: 'We want to hear from YOU! What is your biggest challenge when it comes to [Topic]? Drop your answers in the comments below 👇' },
  { id: 't7', title: 'Event Reminder', tags: ['#Event', '#Reminder'], type: 'Text', text: 'Don’t forget! Our upcoming event on [Topic] is happening on [Date] at [Time]. Secure your spot before tickets run out: [Link]' },
  { id: 't8', title: 'Myth vs Fact', tags: ['#Educational', '#Industry'], type: 'Carousel', text: 'Myth: [Insert common misconception].\nFact: [Insert the actual truth/data].\nWhat other myths have you heard about [Topic]?' },
  { id: 't9', title: 'Weekly Motivation', tags: ['#Motivation', '#Mindset'], type: 'Text', text: '"[Insert motivational quote here]" - Start your week strong! What is your main goal for this week? Let us know below!' },
  { id: 't10', title: 'Discount/Sale', tags: ['#Promo', '#Sale'], type: 'Text', text: 'Flash Sale! 🎉 For the next [Duration], get [Discount]% off on [Product/Service]. Use code [Code] at checkout. Shop now: [Link]' },
  { id: 't11', title: 'Employee Spotlight', tags: ['#Team', '#Culture'], type: 'Carousel', text: 'Meet [Employee Name], our amazing [Job Title]! They have been with us for [Time] and love [Hobby/Fun Fact]. Say hi to [Name] in the comments!' },
  { id: 't12', title: 'Company Milestone', tags: ['#Milestone', '#Celebration'], type: 'Video', text: 'We just hit [Milestone/Metric]! Thank you to all our amazing customers and team members for making this possible. Here is to the next big goal! 🥂' },
  { id: 't13', title: 'Case Study Result', tags: ['#Success', '#Promotion'], type: 'Carousel', text: 'How we helped [Client Name] achieve [Result] in just [Timeframe]! 📈\nSlide 1: The Challenge\nSlide 2: Our Strategy\nSlide 3: The Result\nWant these results? DM us!' },
  { id: 't14', title: 'Industry News Update', tags: ['#News', '#Educational'], type: 'Text', text: 'Big update in the [Industry] world today! [News Detail]. Here is what this means for you and your business: [Implication]. What are your thoughts on this change?' },
  { id: 't15', title: 'Personal Journey', tags: ['#Story', '#Culture'], type: 'Text', text: 'I started [Company/Project] with nothing but [Idea/Tool]. [Time] later, we are [Current Status]. The biggest lesson I learned? [Lesson]. Don’t give up on your dreams!' },
  { id: 't16', title: 'Engagement Poll', tags: ['#Question', '#Engagement'], type: 'Text', text: 'Help us decide! 🤔 We are building [New Feature/Product] and want to know which you prefer:\nA) [Option 1]\nB) [Option 2]\nVote in the comments!' },
  { id: 't17', title: 'Top 5 Resources', tags: ['#Tools', '#Educational'], type: 'Carousel', text: 'The only 5 tools you need for [Topic] in 2026:\n1. [Tool 1]\n2. [Tool 2]\n3. [Tool 3]\n4. [Tool 4]\n5. [Tool 5]\nWhich one is your favorite?' },
  { id: 't18', title: 'Weekly Recap', tags: ['#Recap', '#Culture'], type: 'Text', text: 'What a week at [Company Name]! 🌟\n- [Highlight 1]\n- [Highlight 2]\n- [Highlight 3]\nHow was your week? Drop a ⚡️ if you crushed your goals!' },
];

const TEMPLATE_CATEGORIES = ['All', 'Promotion', 'Hiring', 'Educational', 'Culture', 'Engagement'];

function TemplatesView() {
  const router = useRouter();
  const [selectedTemplate, setSelectedTemplate] = useState<typeof MOCK_TEMPLATES[0] | null>(null);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const handleUseTemplate = (text: string) => {
    const params = new URLSearchParams();
    params.set('text', text);
    router.push(`/compose?${params.toString()}`);
  };

  const filteredTemplates = MOCK_TEMPLATES.filter(t => {
    const matchesCategory = activeCategory === 'All' || t.tags.some(tag => tag.toLowerCase().includes(activeCategory.toLowerCase()));
    const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) || t.text.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="flex-1 flex flex-col min-h-0 h-full">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 px-1">
        <div className="flex flex-wrap gap-2">
          {TEMPLATE_CATEGORIES.map(cat => (
            <div
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-5 py-1.5 rounded-full border cursor-pointer text-sm font-medium transition-all duration-200 ${
                activeCategory === cat 
                  ? 'bg-[#282828] text-white border-[#282828] shadow-sm' 
                  : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400 hover:text-gray-700'
              }`}
            >
              {cat}
            </div>
          ))}
        </div>
        <Input 
          placeholder="Search templates..." 
          prefix={<MoreOutlined className="rotate-90 text-gray-400" />} // Using MoreOutlined rotated as a search icon if SearchOutlined not imported
          className="max-w-[300px] rounded-xl h-10 border-gray-200 focus:border-[#282828]"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-1 overflow-y-auto custom-scrollbar flex-1">
        {filteredTemplates.map(template => (
          <div 
            key={template.id} 
            className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md hover:border-gray-300 transition-all flex flex-col h-full group cursor-pointer"
            onClick={() => setSelectedTemplate(template)}
          >
            <div className="flex justify-between items-start mb-3">
              <Title level={5} className="!mb-0 text-gray-800">{template.title}</Title>
              <Tag color={TYPE_COLORS[template.type as IdeaType]} className="m-0 rounded-md flex items-center gap-1 border-none font-medium">
                {TYPE_ICONS[template.type as IdeaType]} {template.type}
              </Tag>
            </div>
            <div className="flex flex-wrap gap-1 mb-4">
              {template.tags.map(tag => (
                <Tag key={tag} className="text-[10px] m-0 border-gray-200 text-gray-500 bg-gray-50">{tag}</Tag>
              ))}
            </div>
            <Text className="text-gray-500 text-sm flex-1 whitespace-pre-wrap leading-relaxed line-clamp-4">{template.text}</Text>
          </div>
        ))}
        <div className="h-10 w-full col-span-full"></div>
      </div>

      <Modal
        title={<div className="flex items-center gap-2"><Text strong className="text-lg">Template Preview</Text></div>}
        open={!!selectedTemplate}
        onCancel={() => setSelectedTemplate(null)}
        footer={[
          <Button key="cancel" onClick={() => setSelectedTemplate(null)} className="rounded-lg h-9">
            Cancel
          </Button>,
          <Button 
            key="use" 
            type="primary" 
            className="bg-[#A3E6A1] hover:bg-[#8BD889] border-none text-gray-800 font-medium rounded-lg h-9"
            onClick={() => selectedTemplate && handleUseTemplate(selectedTemplate.text)}
            icon={<SendOutlined />}
          >
            Use as Post
          </Button>
        ]}
      >
        {selectedTemplate && (
          <div className="mt-4 flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <Title level={4} className="!m-0 text-gray-800">{selectedTemplate.title}</Title>
              <Tag color={TYPE_COLORS[selectedTemplate.type as IdeaType]} className="m-0 rounded-md flex items-center gap-1 border-none font-medium px-2 py-1 text-sm">
                {TYPE_ICONS[selectedTemplate.type as IdeaType]} {selectedTemplate.type}
              </Tag>
            </div>
            <div className="flex flex-wrap gap-1">
              {selectedTemplate.tags.map(tag => (
                <Tag key={tag} className="text-xs m-0 border-gray-200 text-gray-500 bg-gray-50 px-2 py-0.5">{tag}</Tag>
              ))}
            </div>
            <div className="bg-gray-50 p-5 rounded-xl border border-gray-100 mt-2">
              <Text className="text-gray-700 whitespace-pre-wrap text-base leading-relaxed">{selectedTemplate.text}</Text>
            </div>
            <Text className="text-xs text-gray-400 mt-1 italic">Tip: Fill in the bracketed [text] once you convert this to a post.</Text>
          </div>
        )}
      </Modal>
    </div>
  );
}


// --- Sortable Item Component ---
function SortableIdeaCard({ 
  idea, 
  onEdit, 
  onConvert,
  onDelete,
  availableTags
}: { 
  idea: Idea; 
  onEdit: (idea: Idea) => void;
  onConvert: (idea: Idea) => void;
  onDelete: (id: string) => void;
  availableTags: {id: string, name: string, color: string}[];
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: idea.id, data: { type: 'Idea', idea } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style} 
      {...attributes} 
      {...listeners}
      onClick={() => onEdit(idea)}
      className={`bg-white p-4 rounded-xl border border-gray-200 shadow-sm mb-3 cursor-grab hover:border-gray-300 transition-colors ${isDragging ? 'cursor-grabbing' : ''}`}
    >
      <div className="flex justify-between items-start mb-2">
        <Tag color={TYPE_COLORS[idea.type]} className="flex items-center gap-1 m-0 rounded-md">
          {TYPE_ICONS[idea.type]} {idea.type}
        </Tag>
        <Dropdown menu={{
          items: [
            { key: 'edit', label: 'Edit Idea', onClick: (e) => { e.domEvent.stopPropagation(); onEdit(idea); } },
            { key: 'delete', label: <span className="text-red-500">Delete Idea</span>, onClick: (e) => { e.domEvent.stopPropagation(); onDelete(idea.id); } }
          ]
        }} trigger={['click']}>
          <Button type="text" size="small" icon={<MoreOutlined />} className="text-gray-400" onClick={e => e.stopPropagation()} />
        </Dropdown>
      </div>

      {idea.imageUrl && (
        <div className="mb-3 rounded-lg overflow-hidden h-32 bg-gray-100 flex items-center justify-center border border-gray-100">
          <img src={idea.imageUrl} alt="Idea media" className="w-full h-full object-cover" />
        </div>
      )}

      <div className="text-sm text-gray-800 mb-3 min-h-[40px] hover:bg-gray-50 rounded -mx-1 p-1 whitespace-pre-wrap">
        {idea.text || <span className="text-gray-400 italic">Empty idea...</span>}
      </div>

      {idea.tags && idea.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {idea.tags.map(tagId => {
            const tag = availableTags.find(t => t.id === tagId);
            if (!tag) return null;
            return (
              <Tag 
                key={tagId} 
                className="text-[10px] m-0 border-none px-2 py-0"
                style={{ 
                  backgroundColor: tag.color,
                  color: ((parseInt(tag.color.replace('#', '').substring(0, 2), 16) * 299) + (parseInt(tag.color.replace('#', '').substring(2, 4), 16) * 587) + (parseInt(tag.color.replace('#', '').substring(4, 6), 16) * 114)) / 1000 >= 128 ? '#1a1a1a' : '#ffffff'
                }}
              >
                {tag.name}
              </Tag>
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-between border-t border-gray-100 pt-3 mt-2">
        <Avatar.Group size="small">
          <Avatar className="bg-[#282828]">U</Avatar>
        </Avatar.Group>
        <Button 
          type="primary" 
          size="small" 
          className="bg-[#A3E6A1] hover:bg-[#8BD889] border-none text-gray-800 font-medium text-xs rounded-md flex items-center gap-1"
          onClick={(e) => {
            e.stopPropagation();
            onConvert(idea);
          }}
          onPointerDown={e => e.stopPropagation()}
          icon={<SendOutlined />}
        >
          Convert
        </Button>
      </div>
    </div>
  );
}

// --- Sortable Column Component ---
function SortableColumn({
  col,
  children,
  renamingColumnId,
  renameText,
  setRenameText,
  handleRenameColumn,
  setRenamingColumnId,
  handleDeleteColumn
}: any) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: col.id, data: { type: 'Column', col } });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div 
      ref={setNodeRef} 
      style={style}
      className={`w-[320px] shrink-0 flex flex-col h-full rounded-2xl ${col.color} p-4 border border-gray-100 ${isDragging ? 'z-50 shadow-xl opacity-80' : ''}`}
    >
      <div 
        className={`flex justify-between items-center mb-4 px-1 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        {...attributes}
        {...listeners}
      >
        <div className="flex items-center gap-2" onPointerDown={e => e.stopPropagation()}>
          {renamingColumnId === col.id ? (
            <Input 
              autoFocus
              size="small"
              value={renameText}
              onChange={e => setRenameText(e.target.value)}
              onBlur={() => handleRenameColumn(col.id)}
              onPressEnter={() => handleRenameColumn(col.id)}
            />
          ) : (
            <Text strong className="text-gray-700">{col.title}</Text>
          )}
          <div className="bg-white/60 text-gray-500 text-xs px-2 py-0.5 rounded-full font-medium">
            {col.count}
          </div>
        </div>
        <div onPointerDown={e => e.stopPropagation()}>
          <Dropdown menu={{
            items: [
              { key: 'rename', label: 'Rename Group', onClick: () => { setRenameText(col.title); setRenamingColumnId(col.id); } },
              { key: 'delete', label: <span className="text-red-500">Delete Group</span>, onClick: () => handleDeleteColumn(col.id) }
            ]
          }} trigger={['click']}>
            <Button type="text" size="small" icon={<MoreOutlined />} className="text-gray-400" />
          </Dropdown>
        </div>
      </div>
      {children}
    </div>
  );
}

function IdeasBoard() {
  const router = useRouter();
  
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [boardLoading, setBoardLoading] = useState(true);

  const [columns, setColumns] = useState<{ id: string; title: string; color: string }[]>([]);
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [tags, setTags] = useState<{ id: string; name: string; color: string }[]>([]);

  const [activeId, setActiveId] = useState<string | null>(null);
  // Ref to track column changes during drag (synchronous, no React batching issues)
  const dragColumnChangeRef = useRef<Record<string, string>>({});

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIdea, setEditingIdea] = useState<Idea | null>(null);
  const [modalForm, setModalForm] = useState<Partial<Idea>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  // New Group State
  const [isAddingGroup, setIsAddingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');

  // Rename Group State
  const [renamingColumnId, setRenamingColumnId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');

  // Filters State
  const [filterTags, setFilterTags] = useState<string[]>([]);
  const [filterGroups, setFilterGroups] = useState<string[]>([]);

  // AI Modal State
  interface GeneratedOption {
    text: string;
    type: IdeaType;
    suggestedTags: string[];
  }
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [aiTopic, setAiTopic] = useState('');
  const [generatedOptions, setGeneratedOptions] = useState<GeneratedOption[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Tag Management States
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isTagModalOpen, setIsTagModalOpen] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#282828');

  // Load ideas board data from backend
  const loadIdeasBoard = async (wsId: string) => {
    try {
      const res = await fetch(`/api/workspaces/${wsId}/ideas`);
      if (res.ok) {
        const data = await res.json();
        setColumns(data.columns || []);
        setIdeas(data.ideas || []);
        setTags(data.tags || []);
      } else {
        const errText = await res.text();
        throw new Error(errText || 'Failed to fetch ideas board');
      }
    } catch (err: any) {
      console.error('Failed to load ideas board:', err);
      message.error(`Failed to load ideas board: ${err.message || err}`);
    } finally {
      setBoardLoading(false);
    }
  };

  useEffect(() => {
    const fetchWorkspace = async () => {
      try {
        const syncRes = await fetch('/api/user/sync', { method: 'POST' });
        if (syncRes.ok) {
          const syncData = await syncRes.json();
          const ws = syncData.user?.workspaces?.[0];
          if (ws) {
            setWorkspaceId(ws.id);
            await loadIdeasBoard(ws.id);
          }
        }
      } catch (err) {
        console.error('Error fetching workspace:', err);
      }
    };
    fetchWorkspace();
  }, []);

  const handleCreateTag = async () => {
    if (!workspaceId || !newTagName.trim()) {
      message.warning('Please enter a tag name');
      return;
    }
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/ideas/tags`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newTagName.trim(),
          color: newTagColor,
        }),
      });
      if (res.ok) {
        message.success('Tag created successfully!');
        setNewTagName('');
        setIsTagModalOpen(false);
        await loadIdeasBoard(workspaceId);
      } else {
        const errText = await res.text();
        throw new Error(errText);
      }
    } catch (err: any) {
      console.error('Failed to create tag:', err);
      message.error(err.message || 'Failed to create tag');
    }
  };

  const toggleFilterTag = (tagId: string) => {
    if (selectedTags.includes(tagId)) {
      setSelectedTags(selectedTags.filter(id => id !== tagId));
    } else {
      setSelectedTags([...selectedTags, tagId]);
    }
  };

  const getContrastColor = (hexColor: string) => {
    const hex = hexColor.replace('#', '');
    if (hex.length !== 6) return '#ffffff';
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return (yiq >= 128) ? '#1a1a1a' : '#ffffff';
  };

  const renderTagSelector = (isFilter: boolean = true, currentSelected: string[] = [], onToggle: (id: string) => void = () => {}) => (
    <div className="w-64 p-2">
      <div className="flex justify-between items-center mb-3 px-1">
        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">{isFilter ? 'Filter by Tags' : 'Select Tags'}</span>
        <Button 
          type="text" 
          size="small" 
          icon={<PlusOutlined />} 
          className="text-[#1E8E3E] text-xs flex items-center gap-1 h-6 px-1"
          onClick={() => setIsTagModalOpen(true)}
        >
          Create New
        </Button>
      </div>
      <div className="flex flex-wrap gap-2 mb-3">
        {tags.length > 0 ? (
          tags.map(tag => {
            const isSelected = currentSelected.includes(tag.id);
            return (
              <Tag
                key={tag.id}
                color={isSelected ? tag.color : 'default'}
                onClick={() => onToggle(tag.id)}
                className={`cursor-pointer px-3 py-1 rounded-full border-none transition-all ${isSelected ? 'shadow-sm scale-105' : 'bg-gray-100 text-gray-500 opacity-70 hover:opacity-100'}`}
                style={{ 
                  backgroundColor: isSelected ? tag.color : '',
                  color: isSelected ? getContrastColor(tag.color) : ''
                }}
              >
                {tag.name}
              </Tag>
            );
          })
        ) : (
          <div className="text-gray-400 text-xs py-4 text-center w-full">No tags created yet</div>
        )}
      </div>
      {currentSelected.length > 0 && (
        <div className="pt-2 border-t border-gray-50">
           <Button type="text" size="small" danger className="text-[10px] h-6" onClick={() => isFilter ? setSelectedTags([]) : onToggle('')}>Clear All</Button>
        </div>
      )}
    </div>
  );

  // Derived state for filters
  const visibleColumns = columns.filter(c => filterGroups.length === 0 || filterGroups.includes(c.id));

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleGenerateAI = async () => {
    if (!aiTopic.trim() || !workspaceId) return;
    setIsGenerating(true);
    setGeneratedOptions([]);
    
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/ideas/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: aiTopic.trim() }),
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText);
      }

      const data = await res.json();
      setGeneratedOptions(data.ideas || []);
    } catch (err: any) {
      console.error('AI generation failed:', err);
      message.error(err.message || 'AI generation failed');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUseGeneratedOption = async (option: GeneratedOption) => {
    if (!workspaceId || columns.length === 0) return;
    
    const targetColumnId = columns[0].id;
    const tagIds = (option.suggestedTags || []).map(tagName => {
      const match = tags.find(t => t.name.toLowerCase() === tagName.toLowerCase());
      return match ? match.id : null;
    }).filter(Boolean) as string[];

    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/ideas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: option.text,
          columnId: targetColumnId,
          type: option.type,
          tags: tagIds,
          imageUrl: null,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText);
      }

      message.success('Idea successfully added to your Ideas Board!');
      setIsAIModalOpen(false);
      setAiTopic('');
      setGeneratedOptions([]);
      await loadIdeasBoard(workspaceId);
    } catch (err: any) {
      console.error('Failed to save generated idea:', err);
      message.error(err.message || 'Failed to save generated idea');
    }
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    const isActiveColumn = active.data.current?.type === 'Column';
    if (isActiveColumn) return;

    const isActiveIdea = active.data.current?.type === 'Idea';
    const isOverIdea = over.data.current?.type === 'Idea';
    const isOverColumn = over.data.current?.type === 'Column';

    if (!isActiveIdea) return;

    if (isOverIdea) {
      setIdeas((prev) => {
        const activeIndex = prev.findIndex(i => i.id === activeId);
        const overIndex = prev.findIndex(i => i.id === overId);
        
        if (prev[activeIndex].columnId !== prev[overIndex].columnId) {
          const targetCol = prev[overIndex].columnId;
          dragColumnChangeRef.current[activeId as string] = targetCol;
          const newIdeas = [...prev];
          newIdeas[activeIndex] = { ...newIdeas[activeIndex], columnId: targetCol };
          return arrayMove(newIdeas, activeIndex, overIndex);
        }
        
        return arrayMove(prev, activeIndex, overIndex);
      });
    }

    if (isOverColumn) {
      setIdeas((prev) => {
        const activeIndex = prev.findIndex(i => i.id === activeId);
        dragColumnChangeRef.current[activeId as string] = overId as string;
        const newIdeas = [...prev];
        newIdeas[activeIndex] = { ...newIdeas[activeIndex], columnId: overId as string };
        return arrayMove(newIdeas, activeIndex, activeIndex);
      });
    }
  };

  const persistColumnReorder = async (updatedColumns: typeof columns) => {
    if (!workspaceId) return;
    try {
      await fetch(`/api/workspaces/${workspaceId}/ideas/columns`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          columns: updatedColumns.map((col, index) => ({
            id: col.id,
            position: index,
          })),
        }),
      });
    } catch (err) {
      console.error('Failed to persist column reorder:', err);
    }
  };

  const persistCardReorder = async (ideaId: string, targetColumnId: string, newPosition: number) => {
    if (!workspaceId) return;
    try {
      console.log('[Ideas] Persisting card reorder:', { ideaId, targetColumnId, newPosition });
      const res = await fetch(`/api/workspaces/${workspaceId}/ideas/reorder`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ideaId,
          targetColumnId,
          newPosition,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        console.error('[Ideas] Reorder API error:', data);
      } else {
        console.log('[Ideas] Reorder success:', data);
      }
    } catch (err) {
      console.error('Failed to persist card reorder:', err);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    if (!over) {
      console.log('[Ideas] DragEnd: over is null — no drop target');
      // Even with no drop target, if handleDragOver changed the columnId, persist it
      const draggedId = active.id as string;
      const refTargetColumnId = dragColumnChangeRef.current[draggedId];
      dragColumnChangeRef.current = {};
      if (refTargetColumnId) {
        console.log('[Ideas] DragEnd: Found ref target despite null over:', { draggedId, refTargetColumnId });
        persistCardReorder(draggedId, refTargetColumnId, 0);
      }
      return;
    }

    const activeId = active.id;
    const overId = over.id;

    console.log('[Ideas] DragEnd:', {
      activeId,
      overId,
      activeType: active.data.current?.type,
      overType: over.data.current?.type,
      sameId: activeId === overId,
      refContent: { ...dragColumnChangeRef.current },
    });

    if (activeId === overId) {
      // Even if same ID, if a column change happened during drag, persist it
      const draggedId = activeId as string;
      const refTargetColumnId = dragColumnChangeRef.current[draggedId];
      dragColumnChangeRef.current = {};
      if (refTargetColumnId) {
        console.log('[Ideas] DragEnd: Same ID but ref has column change:', { draggedId, refTargetColumnId });
        persistCardReorder(draggedId, refTargetColumnId, 0);
      } else {
        console.log('[Ideas] DragEnd: Same ID, no column change — skipping');
      }
      return;
    }

    const isActiveColumn = active.data.current?.type === 'Column';
    if (isActiveColumn) {
      setColumns((prev) => {
        const activeIndex = prev.findIndex(c => c.id === activeId);
        
        let targetColumnId = overId;
        if (over.data.current?.type === 'Idea') {
          targetColumnId = over.data.current.idea.columnId;
        }

        const overIndex = prev.findIndex(c => c.id === targetColumnId);
        if (overIndex !== -1 && activeIndex !== overIndex) {
          const updated = arrayMove(prev, activeIndex, overIndex);
          persistColumnReorder(updated);
          return updated;
        }
        return prev;
      });
      dragColumnChangeRef.current = {};
      return;
    }

    // Card drag end — use the ref to get the correct target column
    const draggedId = activeId as string;
    const refTargetColumnId = dragColumnChangeRef.current[draggedId];
    dragColumnChangeRef.current = {};

    // Determine the target column: prefer the ref (set during handleDragOver),
    // fall back to the over element, then fall back to the current ideas state
    let finalColumnId = refTargetColumnId;
    if (!finalColumnId) {
      if (over.data.current?.type === 'Column') {
        finalColumnId = overId as string;
      } else if (over.data.current?.type === 'Idea') {
        finalColumnId = over.data.current.idea.columnId;
      }
    }

    if (!finalColumnId) {
      // Last resort: read from current state
      const activeIndex = ideas.findIndex(i => i.id === activeId);
      if (activeIndex !== -1) {
        finalColumnId = ideas[activeIndex].columnId;
      }
    }

    if (finalColumnId) {
      const finalColumnCards = ideas.filter(i => i.columnId === finalColumnId || i.id === draggedId);
      let finalPosition = finalColumnCards.findIndex(i => i.id === draggedId);
      if (finalPosition === -1) finalPosition = 0;

      console.log('[Ideas] DragEnd — persisting:', { draggedId, finalColumnId, finalPosition, fromRef: !!refTargetColumnId });
      persistCardReorder(draggedId, finalColumnId, finalPosition);
    } else {
      console.log('[Ideas] DragEnd: Could not determine finalColumnId — NOT persisting');
    }
  };

  const openAddModal = (columnId: string, initialText: string = '') => {
    const defaultColumnId = (columnId === 'new' || !columns.some(c => c.id === columnId))
      ? (columns[0]?.id || 'new')
      : columnId;

    const newIdea: Idea = {
      id: `idea-${Date.now()}`,
      columnId: defaultColumnId,
      text: initialText,
      type: 'Text',
      tags: [],
      imageUrl: null
    };
    setEditingIdea(newIdea);
    setModalForm(newIdea);
    setIsModalOpen(true);
  };

  const openEditModal = (idea: Idea) => {
    setEditingIdea(idea);
    setModalForm(idea);
    setIsModalOpen(true);
  };

  const saveModal = async () => {
    if (!editingIdea || !workspaceId) return;
    
    const isEditing = ideas.some(i => i.id === editingIdea.id);
    const url = isEditing 
      ? `/api/workspaces/${workspaceId}/ideas/${editingIdea.id}`
      : `/api/workspaces/${workspaceId}/ideas`;
    const method = isEditing ? 'PUT' : 'POST';

    const payload = {
      text: modalForm.text || '',
      columnId: modalForm.columnId || columns[0]?.id,
      type: modalForm.type || 'Text',
      tags: modalForm.tags || [],
      imageUrl: modalForm.imageUrl || '',
    };

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText);
      }

      message.success(isEditing ? 'Idea updated!' : 'Idea added successfully!');
      setIsModalOpen(false);
      await loadIdeasBoard(workspaceId);
    } catch (err: any) {
      console.error('Failed to save idea:', err);
      message.error(`Failed to save idea: ${err.message || err}`);
    }
  };

  const convertToPost = (idea: Idea) => {
    const params = new URLSearchParams();
    params.set('text', idea.text);
    router.push(`/compose?${params.toString()}`);
  };

  const deleteIdea = async (id: string) => {
    if (!workspaceId) return;
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/ideas/${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        message.success('Idea deleted');
        await loadIdeasBoard(workspaceId);
      } else {
        throw new Error('Failed to delete idea');
      }
    } catch (err: any) {
      console.error('Failed to delete idea:', err);
      message.error(err.message || 'Failed to delete idea');
    }
  };

  const handleDeleteColumn = async (colId: string) => {
    if (!workspaceId) return;
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/ideas/columns/${colId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        message.success('Group deleted');
        await loadIdeasBoard(workspaceId);
      } else {
        throw new Error('Failed to delete group');
      }
    } catch (err: any) {
      console.error('Failed to delete group:', err);
      message.error(err.message || 'Failed to delete group');
    }
  };

  const handleRenameColumn = async (colId: string) => {
    if (!workspaceId || !renameText.trim()) {
      setRenamingColumnId(null);
      return;
    }
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/ideas/columns/${colId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: renameText.trim() }),
      });
      if (res.ok) {
        message.success('Group renamed');
        await loadIdeasBoard(workspaceId);
      } else {
        throw new Error('Failed to rename group');
      }
    } catch (err: any) {
      console.error('Failed to rename group:', err);
      message.error(err.message || 'Failed to rename group');
    } finally {
      setRenamingColumnId(null);
    }
  };

  const handleAddGroup = async () => {
    if (!workspaceId || !newGroupName.trim()) return;
    try {
      const colorIndex = columns.length % COLUMN_COLORS.length;
      const res = await fetch(`/api/workspaces/${workspaceId}/ideas/columns`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newGroupName.trim(),
          color: COLUMN_COLORS[colorIndex],
        }),
      });
      if (res.ok) {
        message.success('Group added');
        setIsAddingGroup(false);
        setNewGroupName('');
        await loadIdeasBoard(workspaceId);
      } else {
        throw new Error('Failed to add group');
      }
    } catch (err: any) {
      console.error('Failed to add group:', err);
      message.error(err.message || 'Failed to add group');
    }
  };

  const activeIdea = activeId ? ideas.find(i => i.id === activeId) : null;
  const activeColumn = activeId ? columns.find(c => c.id === activeId) : null;

  return (
    <div className="flex flex-col h-full">
      <div className="flex justify-end items-center mb-6">
        <div className="flex items-center gap-3">
          <Popover
            placement="bottomLeft"
            trigger="click"
            content={renderTagSelector(true, selectedTags, toggleFilterTag)}
          >
            <Button 
              icon={<TagOutlined />} 
              className={`min-w-[180px] h-9 rounded-xl border-gray-200 text-left flex justify-between items-center transition-all ${selectedTags.length > 0 ? 'bg-[#E6F4EA] text-[#1E8E3E] border-[#A3E6A1]' : 'text-gray-400'}`}
            >
              <span className={selectedTags.length > 0 ? 'text-[#1E8E3E]' : 'text-gray-400'}>
                {selectedTags.length > 0 ? `${selectedTags.length} Tags Selected` : 'Filter by Tags'}
              </span>
              <PlusOutlined className="text-[10px]" />
            </Button>
          </Popover>
          <Select 
            mode="multiple" 
            allowClear 
            placeholder="Filter by Groups"
            className="min-w-[180px]"
            options={columns.map(c => ({ label: c.title, value: c.id }))}
            value={filterGroups}
            onChange={setFilterGroups}
            maxTagCount="responsive"
          />
          <div className="w-px h-6 bg-gray-200 mx-1"></div>
          <Button 
            className="ai-button-sparkle border-gray-200 hover:text-[#282828] text-gray-700 font-semibold h-9 px-5 rounded-xl flex items-center gap-2 shadow-sm"
            icon={<ThunderboltOutlined className="text-yellow-500 animate-pulse" />}
            onClick={() => setIsAIModalOpen(true)}
          >
            Generate with AI
          </Button>
          <Button 
            type="primary" 
            className="bg-[#282828] hover:bg-[#404040] border-none font-medium h-8 px-4 rounded-lg"
            icon={<PlusOutlined />}
            onClick={() => openAddModal('new')}
          >
            Quick Add
          </Button>
        </div>
      </div>

      {boardLoading ? (
        <div className="flex justify-center items-center py-32 flex-1">
          <Spin indicator={<LoadingOutlined style={{ fontSize: 36, color: '#282828' }} spin />} />
        </div>
      ) : (
        <div className="flex-1 overflow-x-auto pb-4 custom-scrollbar">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
          >
            <div className="flex gap-6 h-full min-w-max items-start">
              <SortableContext items={visibleColumns.map(c => c.id)} strategy={horizontalListSortingStrategy}>
                {visibleColumns.map((col) => {
                  const columnIdeas = ideas.filter(idea => idea.columnId === col.id).filter(idea => {
                    if (selectedTags.length > 0) {
                       return idea.tags && idea.tags.some(t => selectedTags.includes(t));
                    }
                    return true;
                  });
                  
                  return (
                    <SortableColumn
                      key={col.id}
                      col={{...col, count: columnIdeas.length}}
                      renamingColumnId={renamingColumnId}
                      renameText={renameText}
                      setRenameText={setRenameText}
                      handleRenameColumn={handleRenameColumn}
                      setRenamingColumnId={setRenamingColumnId}
                      handleDeleteColumn={handleDeleteColumn}
                    >
                      <div className="flex-1 overflow-y-auto pr-1 custom-scrollbar">
                        <SortableContext 
                          id={col.id}
                          items={columnIdeas.map(i => i.id)}
                          strategy={verticalListSortingStrategy}
                        >
                          <div className="min-h-[10px]" data-dnd-kit-type="Column" id={col.id} />
                          
                              {columnIdeas.map(idea => (
                                <SortableIdeaCard 
                                  key={idea.id} 
                                  idea={idea} 
                                  onEdit={openEditModal}
                                  onConvert={convertToPost}
                                  onDelete={deleteIdea}
                                  availableTags={tags}
                                />
                              ))}
                        </SortableContext>
                        
                        <Button 
                          type="dashed" 
                          block 
                          icon={<PlusOutlined />} 
                          className="mt-2 text-gray-500 border-gray-300 hover:border-gray-400 hover:text-gray-700"
                          onClick={() => openAddModal(col.id)}
                        >
                          Add Idea
                        </Button>
                      </div>
                    </SortableColumn>
                  );
                })}
              </SortableContext>

              {/* Add Group Column UI */}
              <div className="w-[320px] shrink-0 h-full flex flex-col">
                {isAddingGroup ? (
                  <div className="bg-gray-100 p-3 rounded-xl border border-gray-200">
                    <Input 
                      autoFocus
                      placeholder="Group Name" 
                      value={newGroupName}
                      onChange={e => setNewGroupName(e.target.value)}
                      onPressEnter={handleAddGroup}
                      className="mb-2"
                    />
                    <div className="flex gap-2">
                      <Button type="primary" onClick={handleAddGroup} className="bg-[#282828] border-none">Add</Button>
                      <Button type="text" onClick={() => { setIsAddingGroup(false); setNewGroupName(''); }}>Cancel</Button>
                    </div>
                  </div>
                ) : (
                  <Button 
                    type="dashed" 
                    icon={<PlusOutlined />} 
                    className="w-full h-12 rounded-xl text-gray-500 border-gray-300 bg-transparent hover:bg-gray-50 hover:text-gray-800"
                    onClick={() => setIsAddingGroup(true)}
                  >
                    Add New Group
                  </Button>
                )}
              </div>
            </div>

            <DragOverlay dropAnimation={{ sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: '0.4' } } }) }}>
              {activeIdea ? (
                <SortableIdeaCard 
                  idea={activeIdea} 
                  onEdit={() => {}} 
                  onConvert={() => {}} 
                  onDelete={() => {}}
                  availableTags={tags}
                />
              ) : activeColumn ? (
                <div className={`w-[320px] shrink-0 flex flex-col rounded-2xl ${activeColumn.color} p-4 border border-gray-100 shadow-2xl opacity-80`}>
                  <div className="flex justify-between items-center mb-4 px-1">
                    <div className="flex items-center gap-2">
                      <Text strong className="text-gray-700">{activeColumn.title}</Text>
                    </div>
                  </div>
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        </div>
      )}

      {/* Idea Modal */}
      <Modal
        title={editingIdea && ideas.find(i => i.id === editingIdea.id) ? "Edit Idea" : "New Idea"}
        open={isModalOpen}
        onOk={saveModal}
        onCancel={() => setIsModalOpen(false)}
        okText="Save Idea"
        okButtonProps={{ className: "bg-[#282828] hover:bg-[#404040] border-none" }}
      >
        <div className="flex flex-col gap-4 mt-4">
          <div>
            <Text className="text-sm font-medium mb-1 block">Idea Details</Text>
            <TextArea 
              rows={4} 
              placeholder="What's your brilliant idea?" 
              value={modalForm.text || ''}
              onChange={e => setModalForm({...modalForm, text: e.target.value})}
              className="rounded-lg"
            />
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <Text className="text-sm font-medium mb-1 block">Group</Text>
              <Select 
                className="w-full" 
                value={modalForm.columnId}
                onChange={val => setModalForm({...modalForm, columnId: val})}
                options={columns.map(c => ({
                  value: c.id, label: c.title
                }))}
              />
            </div>
            <div className="flex-1">
              <Text className="text-sm font-medium mb-1 block">Post Type</Text>
              <Select 
                className="w-full" 
                value={modalForm.type}
                onChange={val => setModalForm({...modalForm, type: val as IdeaType})}
                options={(['Text', 'Video', 'Carousel', 'Reel'] as IdeaType[]).map(t => ({
                  value: t, label: <div className="flex items-center gap-2">{TYPE_ICONS[t]} {t}</div>
                }))}
              />
            </div>
            <div className="flex-1">
               <Text className="text-sm font-medium mb-1 block">Tags</Text>
               <Popover
                 placement="bottomLeft"
                 trigger="click"
                 content={renderTagSelector(false, modalForm.tags || [], (tagId) => {
                   if (tagId === '') {
                     setModalForm({...modalForm, tags: []});
                     return;
                   }
                   const current = modalForm.tags || [];
                   if (current.includes(tagId)) {
                     setModalForm({...modalForm, tags: current.filter(id => id !== tagId)});
                   } else {
                     setModalForm({...modalForm, tags: [...current, tagId]});
                   }
                 })}
               >
                 <Button 
                   className="w-full text-left flex justify-between items-center h-9 rounded-lg border-gray-200"
                 >
                   <span className="text-gray-400">
                     {(modalForm.tags?.length || 0) > 0 
                       ? `${modalForm.tags?.length} tags selected` 
                       : "Add tags..."}
                   </span>
                   <PlusOutlined className="text-[10px]" />
                 </Button>
               </Popover>
             </div>
          </div>

          <div>
            <Text className="text-sm font-medium mb-1 block">Media Preview (Optional)</Text>
            {modalForm.imageUrl ? (
              <div className="relative rounded-lg overflow-hidden h-32 bg-gray-100 border border-gray-200">
                <img src={modalForm.imageUrl} className="w-full h-full object-cover" alt="preview" />
                <Button 
                  size="small" 
                  danger 
                  className="absolute top-2 right-2 bg-white"
                  onClick={() => setModalForm({...modalForm, imageUrl: null})}
                >
                  Remove
                </Button>
              </div>
            ) : (
              <div 
                className="border-2 border-dashed border-gray-300 rounded-lg h-32 flex flex-col items-center justify-center text-gray-500 cursor-pointer hover:bg-gray-50 transition-colors"
                onClick={() => fileInputRef.current?.click()}
              >
                <PictureOutlined className="text-2xl mb-2" />
                <Text type="secondary">Click to attach image</Text>
                <input 
                  type="file" 
                  className="hidden" 
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const url = URL.createObjectURL(file);
                      setModalForm({...modalForm, imageUrl: url});
                    }
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </Modal>

      {/* AI Generator Modal */}
      <Modal
        title={<div className="flex items-center gap-2"><ThunderboltOutlined className="text-yellow-500" /> <Text strong className="text-lg">AI Idea Generator</Text></div>}
        open={isAIModalOpen}
        onCancel={() => {
          setIsAIModalOpen(false);
          setAiTopic('');
          setGeneratedOptions([]);
        }}
        footer={null}
        width={650}
      >
        <div className="flex flex-col gap-6 py-4">
          <div>
            <Text className="text-gray-500 mb-3 block text-sm">Tell the AI what you want to post about, and we'll craft 3 perfect social media ideas for you.</Text>
            <TextArea
              placeholder="e.g., I want a post about how our new automation tool saves 10 hours a week for small businesses by handling their meeting notes..."
              rows={4}
              value={aiTopic}
              onChange={e => setAiTopic(e.target.value)}
              disabled={isGenerating}
              className="rounded-xl border-gray-200 focus:border-[#282828] focus:shadow-none hover:border-gray-300 transition-all p-3 text-sm"
            />
            <Button
              type="primary"
              size="large"
              block
              onClick={handleGenerateAI}
              loading={isGenerating}
              disabled={isGenerating || !aiTopic.trim()}
              className="mt-4 bg-[#282828] hover:bg-black border-none rounded-xl h-11 font-medium shadow-sm"
              icon={isGenerating ? null : <ThunderboltOutlined />}
            >
              {isGenerating ? "Generating your brilliant ideas..." : "Generate Ideas"}
            </Button>
          </div>

          {generatedOptions && generatedOptions.length > 0 && (
            <div className="space-y-4">
              <Text strong className="text-gray-700 block text-xs uppercase tracking-wider">AI Generated Ideas (Select One to Add to Board)</Text>
              <div className="grid grid-cols-1 gap-4 max-h-[400px] overflow-y-auto pr-1">
                {generatedOptions.map((opt, idx) => (
                  <div key={idx} className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm hover:border-gray-300 transition-all flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-center mb-3">
                        <Tag color={TYPE_COLORS[opt.type] || 'default'} className="rounded-md flex items-center gap-1 border-none font-medium">
                          {TYPE_ICONS[opt.type]} {opt.type}
                        </Tag>
                        <div className="flex gap-1">
                          {opt.suggestedTags?.map(tagName => {
                            const tag = tags.find(t => t.name.toLowerCase() === tagName.toLowerCase());
                            return (
                              <Tag key={tagName} color={tag ? tag.color : 'default'} className="text-[10px] m-0 border-none px-2 rounded-md">
                                {tagName}
                              </Tag>
                            );
                          })}
                        </div>
                      </div>
                      <Paragraph className="text-gray-800 text-sm leading-relaxed mb-4 whitespace-pre-wrap font-medium">{opt.text}</Paragraph>
                    </div>
                    <Button 
                      type="primary"
                      onClick={() => handleUseGeneratedOption(opt)}
                      className="bg-[#282828] hover:bg-black border-none h-9 rounded-lg font-medium self-end flex items-center gap-1"
                    >
                      <PlusOutlined /> Add to Board
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Create Tag Modal */}
      <Modal
        title={<div className="text-lg font-bold">Create New Tag</div>}
        open={isTagModalOpen}
        onCancel={() => setIsTagModalOpen(false)}
        onOk={handleCreateTag}
        okText="Create Tag"
        okButtonProps={{ className: 'bg-[#282828] border-none' }}
        cancelButtonProps={{ className: 'rounded-lg' }}
        centered
        width={400}
      >
        <div className="py-4 flex flex-col gap-6">
          <div>
            <div className="text-sm font-medium text-gray-700 mb-2">Tag Name</div>
            <Input 
              placeholder="e.g. Promotion, Product, Launch" 
              value={newTagName}
              onChange={e => setNewTagName(e.target.value)}
              className="h-11 rounded-xl border-gray-200 focus:border-[#282828] shadow-sm"
              onPressEnter={handleCreateTag}
            />
          </div>
          <div>
            <div className="text-sm font-medium text-gray-700 mb-3">Select Color</div>
            <div className="flex flex-wrap gap-3">
              {['#5CBB7A', '#0A66C2', '#E1306C', '#FF0000', '#F9BF00', '#282828', '#7C3AED', '#EC4899'].map(color => (
                <div 
                  key={color}
                  onClick={() => setNewTagColor(color)}
                  className={`w-10 h-10 rounded-full cursor-pointer transition-all border-4 ${newTagColor === color ? 'border-gray-200 scale-110 shadow-md' : 'border-transparent hover:scale-105'}`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
          <div className="bg-gray-50 p-4 rounded-2xl flex items-center justify-between">
            <span className="text-xs text-gray-500">Preview:</span>
            <Tag color={newTagColor} className="px-4 py-1.5 rounded-full border-none font-medium">
              {newTagName || 'Tag Preview'}
            </Tag>
          </div>
        </div>
      </Modal>

      <style dangerouslySetInnerHTML={{__html: `
        .custom-search-ai .ant-input-search-button {
          background: #282828 !important;
          border-color: #282828 !important;
        }
        .custom-search-ai .ant-input-search-button:hover {
          background: #000 !important;
          border-color: #000 !important;
        }
      `}} />
    </div>
  );
}

// --- Page Wrapper with Tabs ---
export default function IdeasHub() {
  return (
    <div className="flex flex-col h-full bg-[#F9F9F9] rounded-2xl overflow-hidden p-6 relative">
      <div className="flex justify-between items-end mb-2">
        <div>
          <Title level={3} className="!mb-1">Content Hub</Title>
          <Text className="text-gray-500 block mb-4">Brainstorm ideas or jump-start your posts with our ready-to-use templates.</Text>
        </div>
      </div>
      
      <Tabs 
        defaultActiveKey="ideas"
        className="flex-1 custom-tabs h-full overflow-hidden"
        items={[
          { key: 'ideas', label: 'Ideas Board', children: <div className="h-full py-2"><IdeasBoard /></div> },
          { key: 'templates', label: 'Templates Library', children: <div className="h-full py-2"><TemplatesView /></div> }
        ]}
      />

      <style dangerouslySetInnerHTML={{__html: `
        .custom-tabs {
          display: flex;
          flex-direction: column;
        }
        .custom-tabs .ant-tabs-nav {
          margin-bottom: 20px !important;
          flex-shrink: 0;
        }
        .custom-tabs .ant-tabs-content-holder {
          flex: 1 !important;
          display: flex;
          flex-direction: column;
          min-height: 0;
        }
        .custom-tabs .ant-tabs-content {
          flex: 1 !important;
          display: flex;
          flex-direction: column;
          height: 100%;
        }
        .custom-tabs .ant-tabs-tabpane {
          display: none;
          height: 100%;
          outline: none;
        }
        .custom-tabs .ant-tabs-tabpane-active {
          display: flex;
          flex-direction: column;
          flex: 1;
        }
        .custom-tabs .ant-tabs-tab {
          font-size: 16px;
          padding: 8px 0;
          margin-right: 32px;
        }
        .custom-tabs .ant-tabs-ink-bar {
          background: #282828 !important;
          height: 3px !important;
        }
        .custom-tabs .ant-tabs-tab-active .ant-tabs-tab-btn {
          color: #282828 !important;
          font-weight: 600;
        }
        .custom-tabs .ant-tabs-tab-btn:hover {
          color: #282828 !important;
        }
        .custom-scrollbar::-webkit-scrollbar {
          display: none;
          width: 0;
          height: 0;
        }
        .custom-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        @keyframes ai-gradient {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .ai-button-sparkle {
          background: linear-gradient(135deg, #ffffff, #fdf4ff, #fff7ed, #f0fdf4, #ffffff) !important;
          background-size: 400% 400% !important;
          animation: ai-gradient 6s ease infinite !important;
          border: 1px solid #f3f4f6 !important;
        }
        .ai-button-sparkle:hover {
          border-color: #fbbf24 !important;
          box-shadow: 0 4px 12px rgba(251, 191, 36, 0.15) !important;
          transform: translateY(-1px);
        }
      `}} />
    </div>
  );
}
