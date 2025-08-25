import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = 'https://server.flopp.app/api/chat';

export interface Conversation {
  _id: string;
  memberIds: string[];
  lastMessageAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  _id: string;
  conversationId: string;
  senderId: string;
  text: string;
  createdAt: string;
  readByIds: string[];
}

export interface ConversationWithDetails {
  conversation: Conversation;
  otherUser?: {
    id: string;
    name: string;
    username: string;
  };
  lastMessage?: Message;
  unreadCount: number;
}

export interface ChatRequest {
  _id: string;
  senderId: string;
  receiverId: string;
  message?: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
  respondedAt?: string;
}

export interface ChatRequestWithUser extends ChatRequest {
  sender?: {
    id: string;
    name: string;
    username: string;
  };
  receiver?: {
    id: string;
    name: string;
    username: string;
  };
}

class ChatService {
  private async getAuthToken(): Promise<string | null> {
    return AsyncStorage.getItem('authToken');
  }

  private async makeRequest(endpoint: string, options: RequestInit = {}): Promise<Response> {
    const token = await this.getAuthToken();
    if (!token) {
      throw new Error('No authentication token found');
    }

    return fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers,
      },
    });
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

  // Conversations
  async startConversation(otherUserId: string, text?: string): Promise<
    | { route: 'inbox'; conversation: Conversation; message?: Message }
    | { route: 'chat_request'; chatRequest: ChatRequest }
  > {
    const response = await this.makeRequest('/start', {
      method: 'POST',
      body: JSON.stringify({ otherUserId, text }),
    });

    if (!response.ok) {
      const raw = await response.text();
      try { throw new Error((JSON.parse(raw).message) || 'Failed to start conversation'); } catch {
        throw new Error(raw.slice(0, 200) || 'Failed to start conversation');
      }
    }

    return this.parseResponseSafely(response);
  }

  async createOrGetConversation(otherUserId: string): Promise<Conversation> {
    const response = await this.makeRequest('/conversations', {
      method: 'POST',
      body: JSON.stringify({ otherUserId }),
    });

    if (!response.ok) {
      const raw = await response.text();
      try { throw new Error((JSON.parse(raw).message) || 'Failed to create conversation'); } catch {
        throw new Error(raw.slice(0, 200) || 'Failed to create conversation');
      }
    }

    const data = await this.parseResponseSafely<any>(response);
    return data.conversation;
  }

  async getConversations(cursor?: string, limit: number = 20): Promise<{
    items: Conversation[];
    nextCursor: string | null;
    hasNextPage: boolean;
  }> {
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    params.append('limit', limit.toString());

    const response = await this.makeRequest(`/conversations?${params}`);

    if (!response.ok) {
      const raw = await response.text();
      try { throw new Error((JSON.parse(raw).message) || 'Failed to fetch conversations'); } catch {
        throw new Error(raw.slice(0, 200) || 'Failed to fetch conversations');
      }
    }

    return this.parseResponseSafely(response);
  }

  // Messages
  async hasUnread(): Promise<boolean> {
    const response = await this.makeRequest('/has-unread');
    if (!response.ok) {
      return false;
    }
    const data = await this.parseResponseSafely<any>(response);
    return !!data.hasUnread;
  }

  async getUnreadCounts(): Promise<{ conversationId: string; unread: number }[]> {
    const response = await this.makeRequest('/unread-counts');
    if (!response.ok) {
      return [];
    }
    const data = await this.parseResponseSafely<any>(response);
    return data.items || [];
  }

  async sendMessage(conversationId: string, text: string): Promise<Message> {
    const response = await this.makeRequest('/messages', {
      method: 'POST',
      body: JSON.stringify({ conversationId, text }),
    });

    if (!response.ok) {
      const raw = await response.text();
      try { throw new Error((JSON.parse(raw).message) || 'Failed to send message'); } catch {
        throw new Error(raw.slice(0, 200) || 'Failed to send message');
      }
    }

    const data = await this.parseResponseSafely<any>(response);
    return data.message;
  }

  async getMessages(conversationId: string, cursor?: string, limit: number = 50): Promise<{
    items: Message[];
    nextCursor: string | null;
    hasNextPage: boolean;
  }> {
    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    params.append('limit', limit.toString());

    const response = await this.makeRequest(`/conversations/${conversationId}/messages?${params}`);

    if (!response.ok) {
      const raw = await response.text();
      try { throw new Error((JSON.parse(raw).message) || 'Failed to fetch messages'); } catch {
        throw new Error(raw.slice(0, 200) || 'Failed to fetch messages');
      }
    }

    return this.parseResponseSafely(response);
  }

  async markConversationAsRead(conversationId: string): Promise<void> {
    const response = await this.makeRequest(`/conversations/${conversationId}/read`, {
      method: 'POST',
    });

    if (!response.ok) {
      const raw = await response.text();
      try { throw new Error((JSON.parse(raw).message) || 'Failed to mark as read'); } catch {
        throw new Error(raw.slice(0, 200) || 'Failed to mark as read');
      }
    }
  }

  // Helper methods for UI
  async getUserById(userId: string): Promise<{ id: string; name: string; username: string; } | null> {
    try {
      const token = await this.getAuthToken();
      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`https://server.flopp.app/api/auth/user/${userId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        console.error('Failed to fetch user:', response.status);
        return null;
      }

      const data = await this.parseResponseSafely<any>(response);
      return data.user;
    } catch (error) {
      console.error('Error fetching user:', error);
      return null;
    }
  }

  async getConversationsWithDetails(): Promise<ConversationWithDetails[]> {
    const { items: conversations } = await this.getConversations();
    const currentUser = await AsyncStorage.getItem('userInfo');
    const currentUserId = currentUser ? JSON.parse(currentUser).id : null;

    const conversationsWithDetails: ConversationWithDetails[] = [];

    for (const conversation of conversations) {
      // Get the other user ID
      const otherUserId = conversation.memberIds.find(id => id !== currentUserId);
      
      // Get last message (we'll fetch the most recent message for each conversation)
      let lastMessage: Message | undefined;
      let unreadCount = 0;
      
      try {
        const { items: messages } = await this.getMessages(conversation._id, undefined, 1);
        if (messages.length > 0) {
          lastMessage = messages[0];
        }
        // For unread count, we'd need a separate API call or endpoint
        // For now, set to 0 to avoid errors
        unreadCount = 0;
      } catch (error) {
        console.error('Error fetching messages for conversation:', error);
        // Continue with empty message data instead of failing
      }

      // Get other user details (placeholder for now)
      const otherUser = otherUserId ? await this.getUserById(otherUserId) : undefined;

      conversationsWithDetails.push({
        conversation,
        otherUser: otherUser || {
          id: otherUserId || 'unknown',
          name: 'Unknown User',
          username: 'unknown'
        },
        lastMessage,
        unreadCount
      });
    }

    return conversationsWithDetails;
  }

  // Chat Requests
  async sendChatRequest(receiverId: string, message?: string): Promise<ChatRequestWithUser> {
    const token = await this.getAuthToken();
    if (!token) {
      throw new Error('No authentication token found');
    }

    const response = await fetch('https://server.flopp.app/api/chat-requests', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ receiverId, message }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to send chat request');
    }

    return response.json();
  }

  async getIncomingChatRequests(cursor?: string, limit: number = 20): Promise<{
    items: ChatRequestWithUser[];
    nextCursor: string | null;
    hasNextPage: boolean;
  }> {
    const token = await this.getAuthToken();
    if (!token) {
      throw new Error('No authentication token found');
    }

    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    params.append('limit', limit.toString());

    const response = await fetch(`https://server.flopp.app/api/chat-requests/incoming?${params}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch incoming chat requests');
    }

    return response.json();
  }

  async getSentChatRequests(cursor?: string, limit: number = 20): Promise<{
    items: ChatRequestWithUser[];
    nextCursor: string | null;
    hasNextPage: boolean;
  }> {
    const token = await this.getAuthToken();
    if (!token) {
      throw new Error('No authentication token found');
    }

    const params = new URLSearchParams();
    if (cursor) params.append('cursor', cursor);
    params.append('limit', limit.toString());

    const response = await fetch(`https://server.flopp.app/api/chat-requests/sent?${params}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to fetch sent chat requests');
    }

    return response.json();
  }

  async acceptChatRequest(requestId: string): Promise<{
    chatRequest: ChatRequest;
    conversation: Conversation;
    message: string;
  }> {
    const token = await this.getAuthToken();
    if (!token) {
      throw new Error('No authentication token found');
    }

    const response = await fetch(`https://server.flopp.app/api/chat-requests/${requestId}/accept`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to accept chat request');
    }

    return response.json();
  }

  async declineChatRequest(requestId: string): Promise<{
    chatRequest: ChatRequest;
    message: string;
  }> {
    const token = await this.getAuthToken();
    if (!token) {
      throw new Error('No authentication token found');
    }

    const response = await fetch(`https://server.flopp.app/api/chat-requests/${requestId}/decline`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to decline chat request');
    }

    return response.json();
  }

  async cancelChatRequest(requestId: string): Promise<{
    message: string;
  }> {
    const token = await this.getAuthToken();
    if (!token) {
      throw new Error('No authentication token found');
    }

    const response = await fetch(`https://server.flopp.app/api/chat-requests/${requestId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to cancel chat request');
    }

    return response.json();
  }
}

export default new ChatService();