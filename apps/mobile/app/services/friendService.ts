import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'https://server.flopp.app/api/follows';

export interface User {
  id: string;
  name: string;
  username: string;
  image?: string;
  createdAt: string;
}

export interface FriendRequest {
  id: string;
  senderId: string;
  receiverId: string;
  status: string;
  message?: string;
  createdAt: string;
  updatedAt: string;
  sender?: User;
  receiver?: User;
  mutualFriendsCount: number;
}

export interface Friend {
  id: string;
  name: string;
  username: string;
  image?: string;
  createdAt: string;
  mutualFriendsCount: number;
}

export interface SearchUser {
  id: string;
  name: string;
  username: string;
  image?: string;
  createdAt: string;
  friendshipStatus: 'none' | 'friends' | 'mutual' | 'following' | 'requested' | 'requested_from' | 'request_sent' | 'request_received';
  mutualFriendsCount: number;
}

export interface MutualFriendsResponse {
  mutualFriends: User[];
  mutualCount: number;
  totalFriendCount: number;
}

class FriendService {
  private async getAuthToken(): Promise<string | null> {
    try {
      const token = await AsyncStorage.getItem('authToken');
      if (!token) {
        console.log('No auth token found in AsyncStorage');
      }
      return token;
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

  private async makeRequest(endpoint: string, options: RequestInit = {}): Promise<any> {
    const token = await this.getAuthToken();
    
    if (!token) {
      console.log(`Friend API call to ${endpoint} failed: No authentication token found`);
      throw new Error('No authentication token found');
    }

    const url = `${API_BASE_URL}${endpoint}`;
    const config: RequestInit = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers,
      },
    };

    // Basic retry for transient gateway errors
    const maxAttempts = 3;
    let lastError: unknown = null;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await fetch(url, config);
        if (!response.ok) {
          if ([502, 503, 504].includes(response.status) && attempt < maxAttempts) {
            await new Promise(r => setTimeout(r, 200 * attempt));
            continue;
          }
          const errorPayload = await (this.isJsonResponse(response) ? response.json() : response.text()).catch(() => ({} as any));
          const message = typeof errorPayload === 'string' ? errorPayload.slice(0, 200) : errorPayload.error || `HTTP error! status: ${response.status}`;
          console.error(`Friend API call failed:`, typeof errorPayload === 'string' ? { message } : errorPayload);
          throw new Error(message);
        }
        return this.parseResponseSafely(response);
      } catch (err) {
        lastError = err;
        if (attempt < maxAttempts) {
          await new Promise(r => setTimeout(r, 200 * attempt));
          continue;
        }
      }
    }
    throw lastError instanceof Error ? lastError : new Error('Request failed');
  }

  // Send friend request
  async sendFriendRequest(receiverId: string, message?: string): Promise<FriendRequest> { // becomes sendFollowRequest
    return this.makeRequest('/', {
      method: 'POST',
      body: JSON.stringify({ targetUserId: receiverId, message }),
    });
  }

  // Get friend requests (received or sent)
  async getFriendRequests(type: 'received' | 'sent' = 'received'): Promise<FriendRequest[]> {
    return this.makeRequest(`/requests?type=${type}`);
  }

  // Respond to friend request
  async respondToFriendRequest(requestId: string, action: 'accept' | 'decline'): Promise<{ success: boolean }> { // follow requests
    return this.makeRequest(`/requests/${requestId}`, {
      method: 'PUT',
      body: JSON.stringify({ action }),
    });
  }

  // Get friends list
  async getFriends(): Promise<Friend[]> { // mutual followers
    return this.makeRequest('/mutual');
  }

  // Remove friend
  async removeFriend(friendId: string): Promise<{ success: boolean }> { // unfollow
    return this.makeRequest('/', {
      method: 'DELETE',
      body: JSON.stringify({ targetUserId: friendId })
    });
  }

  // Search users
  async searchUsers(query: string): Promise<SearchUser[]> {
    const encodedQuery = encodeURIComponent(query);
    return this.makeRequest(`/search?query=${encodedQuery}`);
  }

  // Get mutual friends
  async getMutualFriends(userId: string): Promise<MutualFriendsResponse> {
    return this.makeRequest(`/mutual/${userId}`);
  }

  // Check friendship status
  async getFriendshipStatus(userId: string): Promise<'none' | 'mutual' | 'following' | 'requested' | 'requested_from'> {
    try {
      const mutual = await this.getFriends();
      if (mutual.some(u => u.id === userId)) return 'mutual';
      // We could add endpoints for following/followers; for now assume none
      return 'none';
    } catch (error) {
      console.error('Error checking friendship status:', error);
      return 'none';
    }
  }

  // Get pending friend requests count
  async getPendingRequestsCount(): Promise<number> {
    try {
      const requests = await this.getFriendRequests('received');
      return requests.length;
    } catch (error) {
      console.error('Error getting pending requests count:', error);
      return 0;
    }
  }

  // Get both friends and pending requests count in one call (optimized)
  async getFriendsAndPendingCount(): Promise<{ friends: Friend[]; pendingCount: number }> {
    try {
      const [friends, requests] = await Promise.all([
        this.getFriends(),
        this.getFriendRequests('received')
      ]);
      
      return {
        friends,
        pendingCount: requests.length
      };
    } catch (error) {
      console.error('Error getting friends and pending count:', error);
      throw error;
    }
  }

  // Get specific user's friends list
  async getUserFriends(userId: string): Promise<User[]> {
    return this.makeRequest(`/user/${userId}`);
  }
}

const friendService = new FriendService();
export default friendService;