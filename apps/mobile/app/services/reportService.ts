import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'https://server.flopp.app/api';

async function getToken(): Promise<string | null> {
  try { return await AsyncStorage.getItem('authToken'); } catch { return null }
}

export async function submitReport(type: string, description: string): Promise<{ success: boolean; id?: string; error?: string }> {
  try {
    const token = await getToken();
    const resp = await fetch(`${API_BASE_URL}/reports`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ type, description }),
    });
    const data = await resp.json().catch(() => ({} as any));
    if (!resp.ok) return { success: false, error: (data as any)?.error || 'Failed to submit report' };
    return { success: true, id: (data as any).id };
  } catch (e) {
    return { success: false, error: 'Failed to submit report' };
  }
}

export default { submitReport };


