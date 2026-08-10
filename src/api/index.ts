import { localStore } from './localStore';

// API base URL - use relative path in production (Vercel), absolute path in dev
const API_BASE = import.meta.env.DEV 
  ? 'http://localhost:3001/api' 
  : '/api';

// Track API availability - start as unknown, will be checked on first call
let apiStatus: 'unknown' | 'available' | 'unavailable' = 'unknown';
let lastCheckTime = 0;
const CHECK_INTERVAL = 10000; // Re-check every 10 seconds

async function checkApiStatus(): Promise<'available' | 'unavailable'> {
  const now = Date.now();
  if (apiStatus !== 'unknown' && now - lastCheckTime < CHECK_INTERVAL) {
    return apiStatus;
  }
  
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2000);
    const response = await fetch(`${API_BASE}/health`, { 
      method: 'GET', 
      cache: 'no-store',
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    apiStatus = response.ok ? 'available' : 'unavailable';
  } catch {
    apiStatus = 'unavailable';
  }
  lastCheckTime = now;
  return apiStatus;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${path}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: '请求失败' }));
    throw new Error(error.error || '请求失败');
  }

  const data = await response.json();
  return data.data;
}

// Helper to decide whether to use API or local store
async function withFallback<T>(apiFn: () => Promise<T>, localFn: () => Promise<T>): Promise<T> {
  const status = await checkApiStatus();
  if (status === 'available') {
    try {
      return await apiFn();
    } catch {
      // If API call fails despite being available, mark as unavailable
      apiStatus = 'unavailable';
      lastCheckTime = Date.now();
      return await localFn();
    }
  }
  return await localFn();
}

// Auth API
export const authApi = {
  login: (nickname: string) => withFallback(
    () => request<{ id: string; nickname: string }>('/auth', {
      method: 'POST',
      body: JSON.stringify({ nickname }),
    }),
    () => localStore.login(nickname) as Promise<{ id: string; nickname: string }>
  ),

  getUser: (id: string) => withFallback(
    () => request<{ id: string; nickname: string }>(`/users/${id}`),
    () => localStore.getUser(id) as Promise<{ id: string; nickname: string }>
  ),

  updateUser: (id: string, data: { nickname?: string; avatar?: string }) => withFallback(
    () => request<{ id: string; nickname: string }>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
    () => localStore.updateUser(id, data) as Promise<{ id: string; nickname: string }>
  ),
};

// Rooms API
export const roomsApi = {
  create: (data: { name: string; creator_id: string; rules?: string }) => withFallback(
    () => request<any>('/rooms', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
    () => localStore.createRoom(data.name, data.creator_id, data.rules) as Promise<any>
  ),

  getById: (id: string) => withFallback(
    () => request<any>(`/rooms/${id}`),
    () => localStore.getRoom(id) as Promise<any>
  ),

  join: (invite_code: string, user_id: string) => withFallback(
    () => request<any>('/rooms/join', {
      method: 'POST',
      body: JSON.stringify({ invite_code, user_id }),
    }),
    () => localStore.joinRoom(invite_code, user_id) as Promise<any>
  ),

  getUserRooms: (userId: string) => withFallback(
    () => request<any[]>(`/rooms/user/${userId}`),
    () => localStore.getUserRooms(userId) as Promise<any[]>
  ),

  delete: (id: string) => withFallback(
    () => request<void>(`/rooms/${id}`, { method: 'DELETE' }),
    () => localStore.deleteRoom(id) as Promise<void>
  ),
};

// Games API
export const gamesApi = {
  create: (roomId: string, playerScores: Array<{ user_id: string; score: number; win_type?: string }>) => withFallback(
    () => request<any>(`/rooms/${roomId}/games`, {
      method: 'POST',
      body: JSON.stringify({ playerScores }),
    }),
    () => localStore.createGame(roomId, playerScores) as Promise<any>
  ),

  getByRoom: (roomId: string) => withFallback(
    () => request<any[]>(`/rooms/${roomId}/games`),
    () => localStore.getGames(roomId) as Promise<any[]>
  ),

  delete: (id: string) => withFallback(
    () => request<void>(`/games/${id}`, { method: 'DELETE' }),
    () => localStore.deleteGame(id) as Promise<void>
  ),

  getStats: (roomId: string, userId?: string) => withFallback(
    () => {
      const params = userId ? `?userId=${userId}` : '';
      return request<any>(`/rooms/${roomId}/stats${params}`);
    },
    () => localStore.getStats(roomId, userId) as Promise<any>
  ),

  getComparison: (roomId: string) => withFallback(
    () => request<any[]>(`/rooms/${roomId}/comparison`),
    () => localStore.getComparison(roomId) as Promise<any[]>
  ),
};
