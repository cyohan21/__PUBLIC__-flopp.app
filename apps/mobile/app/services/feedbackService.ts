import AsyncStorage from '@react-native-async-storage/async-storage'

const API_BASE_URL = 'https://server.flopp.app/api/feedback'

export type FeedbackItem = {
  id: string
  title: string
  description?: string
  votes?: number
  createdAt: string
  updatedAt?: string
}

class FeedbackService {
  private async getAuthToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem('authToken')
    } catch {
      return null
    }
  }

  private isJsonResponse(response: Response): boolean {
    const contentType = response.headers.get('content-type') || ''
    return contentType.toLowerCase().includes('application/json')
  }

  private async parseResponseSafely<T = any>(response: Response): Promise<T> {
    if (this.isJsonResponse(response)) {
      return response.json() as Promise<T>
    }
    const text = await response.text()
    throw new Error(`Unexpected ${response.status} ${response.statusText}; non-JSON response: ${text.slice(0, 200)}`)
  }

  async list(): Promise<FeedbackItem[]> {
    const res = await fetch(API_BASE_URL, { headers: { Accept: 'application/json' } })
    if (!res.ok) throw new Error('Failed to fetch feedback')
    const data = await this.parseResponseSafely<{ success: boolean; feedback: FeedbackItem[] }>(res)
    return data.feedback || []
  }

  async create(payload: { title: string; description?: string }): Promise<FeedbackItem | null> {
    const token = await this.getAuthToken()
    const res = await fetch(API_BASE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    })
    if (!res.ok) throw new Error('Failed to create feedback')
    const data = await this.parseResponseSafely<{ success: boolean; feedback: FeedbackItem }>(res)
    return data.feedback || null
  }

  async vote(id: string, value: -1 | 0 | 1): Promise<FeedbackItem | null> {
    const token = await this.getAuthToken()
    const res = await fetch(`${API_BASE_URL}/${id}/vote`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ value })
    })
    if (!res.ok) throw new Error('Failed to vote')
    const data = await this.parseResponseSafely<{ success: boolean; feedback: FeedbackItem }>(res)
    return data.feedback || null
  }
}
export default new FeedbackService()

