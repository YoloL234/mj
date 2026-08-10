import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, Room } from '@/types';
import { authApi, roomsApi } from '@/api';

interface AppState {
  user: User | null;
  rooms: Room[];
  currentRoom: Room | null;
  isLoading: boolean;
  error: string | null;

  // Auth actions
  login: (nickname: string) => Promise<void>;
  logout: () => void;
  updateUser: (data: { nickname?: string; avatar?: string }) => Promise<void>;

  // Room actions
  createRoom: (name: string, rules?: string) => Promise<void>;
  joinRoom: (inviteCode: string) => Promise<void>;
  loadRooms: () => Promise<void>;
  setCurrentRoom: (room: Room | null) => void;
  deleteRoom: (id: string) => Promise<void>;

  // UI state
  setError: (error: string | null) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      user: null,
      rooms: [],
      currentRoom: null,
      isLoading: false,
      error: null,

      login: async (nickname: string) => {
        set({ isLoading: true, error: null });
        try {
          const user = await authApi.login(nickname);
          set({ user, isLoading: false });
          await get().loadRooms();
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
        }
      },

      logout: () => {
        set({ user: null, rooms: [], currentRoom: null });
      },

      updateUser: async (data) => {
        const { user } = get();
        if (!user) return;
        set({ isLoading: true, error: null });
        try {
          const updated = await authApi.updateUser(user.id, data);
          set({ user: updated, isLoading: false });
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
        }
      },

      createRoom: async (name, rules) => {
        const { user } = get();
        if (!user) return;
        set({ isLoading: true, error: null });
        try {
          const room = await roomsApi.create({ name, creator_id: user.id, rules });
          set({ 
            rooms: [room, ...get().rooms], 
            isLoading: false,
            currentRoom: room 
          });
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
        }
      },

      joinRoom: async (inviteCode) => {
        const { user } = get();
        if (!user) return;
        set({ isLoading: true, error: null });
        try {
          const result = await roomsApi.join(inviteCode, user.id);
          await get().loadRooms();
          set({ 
            currentRoom: result.room,
            isLoading: false 
          });
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
        }
      },

      loadRooms: async () => {
        const { user } = get();
        if (!user) return;
        set({ isLoading: true });
        try {
          const rooms = await roomsApi.getUserRooms(user.id);
          set({ rooms, isLoading: false });
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
        }
      },

      setCurrentRoom: (room) => {
        set({ currentRoom: room });
      },

      deleteRoom: async (id) => {
        set({ isLoading: true, error: null });
        try {
          await roomsApi.delete(id);
          set({ 
            rooms: get().rooms.filter(r => r.id !== id),
            currentRoom: get().currentRoom?.id === id ? null : get().currentRoom,
            isLoading: false 
          });
        } catch (error: any) {
          set({ error: error.message, isLoading: false });
        }
      },

      setError: (error) => {
        set({ error });
      },
    }),
    {
      name: 'mj-app-storage',
      partialize: (state) => ({
        user: state.user,
        rooms: state.rooms,
      }),
    }
  )
);
