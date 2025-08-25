import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'https://server.flopp.app';

export interface BookmarkResponse {
  success: boolean;
  isBookmarked?: boolean;
  error?: string;
}

export interface BookmarkedPostsResponse {
  success: boolean;
  posts?: any[];
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalPosts: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  error?: string;
}

class BookmarkService {
  private async getAuthToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem('authToken');
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  }

  async toggleBookmark(postId: string): Promise<BookmarkResponse> {
    try {
      const token = await this.getAuthToken();
      if (!token) {
        return { success: false, error: 'No authentication token' };
      }

      const response = await fetch(`${API_BASE_URL}/api/posts/${postId}/bookmark`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data.error || 'Failed to toggle bookmark' };
      }

      return { success: true, isBookmarked: data.isBookmarked };
    } catch (error) {
      console.error('Error toggling bookmark:', error);
      return { success: false, error: 'Network error' };
    }
  }

  async checkBookmarkStatus(postId: string): Promise<BookmarkResponse> {
    try {
      const token = await this.getAuthToken();
      if (!token) {
        return { success: false, error: 'No authentication token' };
      }

      const response = await fetch(`${API_BASE_URL}/api/posts/${postId}/bookmark`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data.error || 'Failed to check bookmark status' };
      }

      return { success: true, isBookmarked: data.isBookmarked };
    } catch (error) {
      console.error('Error checking bookmark status:', error);
      return { success: false, error: 'Network error' };
    }
  }

  async getBookmarkedPosts(page: number = 1, limit: number = 20): Promise<BookmarkedPostsResponse> {
    try {
      const token = await this.getAuthToken();
      if (!token) {
        return { success: false, error: 'No authentication token' };
      }

      const response = await fetch(
        `${API_BASE_URL}/api/bookmarks?page=${page}&limit=${limit}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data.error || 'Failed to fetch bookmarked posts' };
      }

      return {
        success: true,
        posts: data.posts,
        pagination: data.pagination,
      };
    } catch (error) {
      console.error('Error fetching bookmarked posts:', error);
      return { success: false, error: 'Network error' };
    }
  }
}

export default new BookmarkService();