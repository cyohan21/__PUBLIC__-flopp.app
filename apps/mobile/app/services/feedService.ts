import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'https://server.flopp.app/api';

export interface PollOption {
  id: string;
  text: string;
  voteCount: number;
  percentage: number;
  hasUserVoted: boolean;
}

export interface PollData {
  question: string;
  options: PollOption[];
  totalVotes: number;
  allowMultipleVotes: boolean;
  expiresAt?: string;
  hasExpired: boolean;
}

export interface Post {
  _id: string;
  userId: string;
  text: string;
  mediaUrls: string[];
  location?: {
    latitude: number;
    longitude: number;
    name?: string;
  };
  poll?: PollData; // Optional poll data
  createdAt: string;
  updatedAt?: string;
  likeCount: number;
  commentCount: number;
  comments: any[];
  likes: string[];
  user: {
    id: string;
    name: string;
    username?: string;
    image?: string;
  };
  isLikedByCurrentUser?: boolean;
  isBookmarkedByCurrentUser?: boolean;
}

export interface FeedResponse {
  success: boolean;
  posts: Post[];
  pagination: {
    currentPage: number;
    hasNextPage: boolean;
    totalShown: number;
  };
}

class FeedService {
  private async getAuthToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem('authToken');
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  }

  private isJsonResponse(response: Response): boolean {
    const contentType = response.headers.get('content-type') || '';
    return contentType.toLowerCase().includes('application/json');
  }

  private async parseResponseSafely<T = any>(response: Response): Promise<T> {
    if (this.isJsonResponse(response)) {
      return response.json() as Promise<T>;
    }
    const text = await response.text();
    throw new Error(`Unexpected ${response.status} ${response.statusText}; non-JSON response: ${text.slice(0, 200)}`);
  }

  // Get main feed (public posts from all users)
  async getMainFeed(page: number = 1, limit: number = 20): Promise<FeedResponse> {
    try {
      const token = await this.getAuthToken();
      if (!token) {
        throw new Error('No auth token found');
      }

      const response = await fetch(
        `${API_BASE_URL}/posts/feed/main?page=${page}&limit=${limit}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const errorPayload = await (this.isJsonResponse(response) ? response.json() : response.text()).catch(() => ({} as any));
        const message = typeof errorPayload === 'string' ? errorPayload.slice(0, 200) : errorPayload.error || `HTTP error! status: ${response.status}`;
        throw new Error(message);
      }

      const data = await this.parseResponseSafely<FeedResponse>(response);
      return data;
    } catch (error) {
      console.error('Error fetching main feed:', error);
      throw error;
    }
  }

  // Get friends feed (posts from friends only)
  async getFriendsFeed(page: number = 1, limit: number = 20): Promise<FeedResponse> {
    try {
      const token = await this.getAuthToken();
      if (!token) {
        throw new Error('No auth token found');
      }

      const response = await fetch(
        `${API_BASE_URL}/posts/feed/friends?page=${page}&limit=${limit}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const errorPayload = await (this.isJsonResponse(response) ? response.json() : response.text()).catch(() => ({} as any));
        const message = typeof errorPayload === 'string' ? errorPayload.slice(0, 200) : errorPayload.error || `HTTP error! status: ${response.status}`;
        throw new Error(message);
      }

      const data = await this.parseResponseSafely<FeedResponse>(response);
      return data;
    } catch (error) {
      console.error('Error fetching friends feed:', error);
      throw error;
    }
  }

  // Toggle like on a post
  async toggleLike(postId: string): Promise<{ success: boolean; isLiked: boolean; likeCount: number }> {
    try {
      const token = await this.getAuthToken();
      if (!token) {
        throw new Error('No auth token found');
      }

      const response = await fetch(
        `${API_BASE_URL}/posts/${postId}/like`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const errorPayload = await (this.isJsonResponse(response) ? response.json() : response.text()).catch(() => ({} as any));
        const message = typeof errorPayload === 'string' ? errorPayload.slice(0, 200) : errorPayload.error || `HTTP error! status: ${response.status}`;
        throw new Error(message);
      }

      const data = await this.parseResponseSafely(response);
      return data as any;
    } catch (error) {
      console.error('Error toggling like:', error);
      throw error;
    }
  }

  // Add comment to a post
  async addComment(postId: string, text: string): Promise<{ success: boolean; comment: any }> {
    try {
      const token = await this.getAuthToken();
      if (!token) {
        throw new Error('No auth token found');
      }

      const response = await fetch(
        `${API_BASE_URL}/posts/${postId}/comments`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ text }),
        }
      );

      if (!response.ok) {
        const errorPayload = await (this.isJsonResponse(response) ? response.json() : response.text()).catch(() => ({} as any));
        const message = typeof errorPayload === 'string' ? errorPayload.slice(0, 200) : errorPayload.error || `HTTP error! status: ${response.status}`;
        throw new Error(message);
      }

      const data = await this.parseResponseSafely(response);
      return data as any;
    } catch (error) {
      console.error('Error adding comment:', error);
      throw error;
    }
  }
}

export default new FeedService();