import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'https://server.flopp.app/api/follows';

async function getToken(): Promise<string | null> {
  try { return await AsyncStorage.getItem('authToken'); } catch { return null }
}

export async function request<T=any>(path: string, init?: RequestInit): Promise<T> {
  const token = await getToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...(init?.headers || {})
    }
  });
  const data = await res.json().catch(() => ({} as any));
  if (!res.ok) throw new Error((data as any)?.error || `HTTP ${res.status}`);
  return data as T;
}

export async function followUser(targetUserId: string): Promise<{ success: boolean; status: string }> {
  return request<{ success: boolean; status: string }>('/', {
    method: 'POST',
    body: JSON.stringify({ targetUserId })
  });
}

export async function unfollowUser(targetUserId: string): Promise<{ success: boolean }> {
  return request<{ success: boolean }>('/', {
    method: 'DELETE',
    body: JSON.stringify({ targetUserId })
  });
}

export async function getFollowStatus(targetUserId: string): Promise<{ isFollowing: boolean; isPrivate: boolean; hasRequestPending: boolean }> {
  return request<{ isFollowing: boolean; isPrivate: boolean; hasRequestPending: boolean }>(`/status/${targetUserId}`);
}

export async function getCounts(userId?: string): Promise<{ followers: number; following: number }> {
  if (userId) return request<{ followers: number; following: number }>(`/counts/${userId}`);
  return request<{ followers: number; following: number }>(`/counts`);
}

export default { followUser, unfollowUser, getFollowStatus, getCounts };


