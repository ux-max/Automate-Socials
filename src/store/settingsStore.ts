import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface ChannelSettings {
  timezone: string;
  slots: Record<string, string[]>; // '0' (Sunday) to '6' (Saturday)
}

interface SettingsState {
  settings: Record<string, ChannelSettings>; // channelId -> settings
  updateSettings: (channelId: string, updates: Partial<ChannelSettings>) => void;
  getSettings: (channelId: string) => ChannelSettings;
}

const DEFAULT_SLOTS = {
  '0': ['10:00 AM', '02:00 PM', '06:00 PM'],
  '1': ['10:00 AM', '02:00 PM', '06:00 PM'],
  '2': ['10:00 AM', '02:00 PM', '06:00 PM'],
  '3': ['10:00 AM', '02:00 PM', '06:00 PM'],
  '4': ['10:00 AM', '02:00 PM', '06:00 PM'],
  '5': ['10:00 AM', '02:00 PM', '06:00 PM'],
  '6': ['10:00 AM', '02:00 PM', '06:00 PM'],
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      settings: {},
      updateSettings: (channelId, updates) => 
        set((state) => ({
          settings: {
            ...state.settings,
            [channelId]: {
              ...(state.settings[channelId] || { timezone: 'UTC', slots: JSON.parse(JSON.stringify(DEFAULT_SLOTS)) }),
              ...updates,
            }
          }
        })),
      getSettings: (channelId) => {
        return get().settings[channelId] || { timezone: 'UTC', slots: JSON.parse(JSON.stringify(DEFAULT_SLOTS)) };
      },
    }),
    {
      name: 'social-settings-storage',
    }
  )
);
