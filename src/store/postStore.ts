import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type PostStatus = 'queue' | 'draft' | 'sent' | 'approval';

export interface Post {
  id: string;
  status: PostStatus;
  channels: string[];
  unifiedText: string;
  channelTexts: Record<string, string>;
  mediaUrls: string[];
  channelMediaUrls?: Record<string, string[]>;
  scheduledDate: string | null;
  createdAt: string;
  tags: string[];
  instagramType?: 'post' | 'reel' | 'story';
}

interface PostState {
  posts: Post[];
  addPost: (post: Post) => void;
  updatePost: (id: string, updates: Partial<Post>) => void;
  deletePost: (id: string) => void;
  getPostById: (id: string) => Post | undefined;
}

export const usePostStore = create<PostState>()(
  persist(
    (set, get) => ({
      posts: [],
      addPost: (post) => set((state) => ({ posts: [post, ...state.posts] })),
      updatePost: (id, updates) =>
        set((state) => ({
          posts: state.posts.map((p) => (p.id === id ? { ...p, ...updates } : p)),
        })),
      deletePost: (id) =>
        set((state) => ({
          posts: state.posts.filter((p) => p.id !== id),
        })),
      getPostById: (id) => get().posts.find((p) => p.id === id),
    }),
    {
      name: 'social-post-storage',
    }
  )
);
