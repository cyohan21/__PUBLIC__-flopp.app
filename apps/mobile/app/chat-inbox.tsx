import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert, RefreshControl } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import chatService, { ChatRequestWithUser } from './services/chatService';
import CircularLoader from './components/common/CircularLoader';

// Mock data for chat requests - In a real app, these would come from friend requests
// or a separate chat request system.
// 
// CURRENT LIMITATIONS:
// 1. Using mock data instead of real API calls
// 2. Chat requests are separate from friend requests (should be integrated)
// 3. No backend endpoints for chat request management yet
// 
// TO MAKE FULLY FUNCTIONAL:
// 1. Create backend endpoints for chat requests (or integrate with friend system)
// 2. Replace mock data with real API calls
// 3. Connect with friend request system for unified experience
// 4. Add real-time notifications for new requests
const mockChatRequests = [
  { 
    id: '1', 
    name: 'Jessica Martinez', 
    username: 'jessm', 
    avatar: null, 
    message: 'Hey! I saw your post about the hiking trip. Mind if I join?',
    timeAgo: '1h ago',
    type: 'received' as const
  },
  { 
    id: '2', 
    name: 'Chris Taylor', 
    username: 'christ', 
    avatar: null, 
    message: 'Thanks for connecting! Would love to chat about photography.',
    timeAgo: '3h ago',
    type: 'received' as const
  },
];

// Mock data for sent chat requests
const mockSentRequests = [
  { 
    id: '3', 
    name: 'Nicole Brown', 
    username: 'nicoleb', 
    avatar: null, 
    message: 'Hi! I noticed we have mutual friends. Would love to connect!',
    timeAgo: '2d ago',
    type: 'sent' as const,
    status: 'pending' as const
  },
  { 
    id: '4', 
    name: 'Kevin Lee', 
    username: 'kevinl', 
    avatar: null, 
    message: 'Hey! Saw your music recommendations, great taste!',
    timeAgo: '1w ago',
    type: 'sent' as const,
    status: 'accepted' as const
  },
];

export default function ChatInboxPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'requests' | 'sent'>('requests');
  const [chatRequests, setChatRequests] = useState<ChatRequestWithUser[]>([]);
  const [sentRequests, setSentRequests] = useState<ChatRequestWithUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [cachedRequests, setCachedRequests] = useState<{
    incoming: ChatRequestWithUser[],
    sent: ChatRequestWithUser[]
  } | null>(null);

  const loadChatRequests = async (forceRefresh: boolean = false) => {
    // Use cached data if available, unless force refresh
    if (!forceRefresh && cachedRequests) {
      setChatRequests(cachedRequests.incoming);
      setSentRequests(cachedRequests.sent);
      setInitialLoading(false);
      setRefreshing(false);
      return;
    }
    
    try {
      const [incomingData, sentData] = await Promise.all([
        chatService.getIncomingChatRequests(),
        chatService.getSentChatRequests()
      ]);
      
      setChatRequests(incomingData.items);
      setSentRequests(sentData.items);
      
      // Cache the data
      setCachedRequests({
        incoming: incomingData.items,
        sent: sentData.items
      });
    } catch (error) {
      console.error('Error loading chat requests:', error);
      // Use cached data if available, even if stale
      if (cachedRequests) {
        setChatRequests(cachedRequests.incoming);
        setSentRequests(cachedRequests.sent);
      } else {
        Alert.alert('Error', 'Failed to load chat requests');
      }
    } finally {
      setInitialLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadChatRequests(true); // Force refresh
  };

  useEffect(() => {
    // Fire and update in background without showing a blocking loader
    loadChatRequests();
  }, []);

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleAcceptRequest = async (requestId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    // Find the accepted request
    const acceptedRequest = chatRequests.find(req => req._id === requestId);
    if (!acceptedRequest) return;
    
    setLoading(true);
    
    try {
      // Accept the chat request via API
      const result = await chatService.acceptChatRequest(requestId);
      
      // Remove from chat requests
      setChatRequests(prev => prev.filter(req => req._id !== requestId));
      
      // Show success message and navigate to the new conversation
      Alert.alert(
        'Request Accepted!',
        `You can now chat with ${acceptedRequest.sender?.name || 'this user'}. You'll be redirected to the conversation.`,
        [
          {
            text: 'Start Chatting',
            onPress: () => router.push(`/chat-conversation?id=${result.conversation._id}&name=${encodeURIComponent(acceptedRequest.sender?.name || 'Chat')}`)
          },
          {
            text: 'Later',
            style: 'cancel',
            onPress: () => router.back() // Go back to chat list
          }
        ]
      );
    } catch (error) {
      console.error('Error accepting chat request:', error);
      Alert.alert('Error', 'Failed to accept chat request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeclineRequest = (requestId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    Alert.alert(
      'Decline Request',
      'Are you sure you want to decline this chat request?',
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Decline',
          style: 'destructive',
          onPress: async () => {
            try {
              await chatService.declineChatRequest(requestId);
              // Remove from chat requests
              setChatRequests(prev => prev.filter(req => req._id !== requestId));
            } catch (error) {
              console.error('Error declining chat request:', error);
              Alert.alert('Error', 'Failed to decline chat request. Please try again.');
            }
          }
        }
      ]
    );
  };

  const handleViewProfile = (userId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // TODO: Navigate to user profile
    console.log('View profile:', userId);
  };

  const handleCancelSentRequest = (requestId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    Alert.alert(
      'Cancel Request',
      'Are you sure you want to cancel this chat request?',
      [
        {
          text: 'No',
          style: 'cancel'
        },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              await chatService.cancelChatRequest(requestId);
              // Remove from sent requests
              setSentRequests(prev => prev.filter(req => req._id !== requestId));
            } catch (error) {
              console.error('Error cancelling chat request:', error);
              Alert.alert('Error', 'Failed to cancel chat request. Please try again.');
            }
          }
        }
      ]
    );
  };

  const renderRequestItem = (request: ChatRequestWithUser, isIncoming: boolean) => {
    const user = isIncoming ? request.sender : request.receiver;
    const timeAgo = new Date(request.createdAt).toLocaleDateString();
    
    return (
      <View key={request._id} style={styles.requestItem}>
        <TouchableOpacity 
          style={styles.userInfo}
          onPress={() => handleViewProfile(user?.id || '')}
        >
          <View style={styles.avatarContainer}>
            <View style={styles.avatarPlaceholder}>
              <MaterialCommunityIcons name="account" size={36} color="#6D28D9" />
            </View>
          </View>
          <View style={styles.userDetails}>
            <View style={styles.nameRow}>
              <Text style={styles.userName}>{user?.name || 'Unknown User'}</Text>
              <Text style={styles.timeAgo}>{timeAgo}</Text>
            </View>
            <Text style={styles.userUsername}>@{user?.username || 'unknown'}</Text>
            <Text style={styles.messagePreview} numberOfLines={2}>
              {request.message || (isIncoming ? 'Wants to chat with you' : 'Chat request sent')}
            </Text>
            {!isIncoming && (
              <Text style={[
                styles.statusText,
                request.status === 'accepted' ? styles.acceptedStatus : 
                request.status === 'declined' ? styles.declinedStatus : styles.pendingStatus
              ]}>
                {request.status === 'accepted' ? '✓ Accepted' : 
                 request.status === 'declined' ? '✗ Declined' : '⏳ Pending'}
              </Text>
            )}
          </View>
        </TouchableOpacity>

        {/* Action buttons */}
        {isIncoming ? (
          <View style={styles.actionButtons}>
            <TouchableOpacity 
              style={styles.declineButton}
              onPress={() => handleDeclineRequest(request._id)}
            >
              <Text style={styles.declineButtonText}>Decline</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.acceptButton}
              onPress={() => handleAcceptRequest(request._id)}
            >
              <Text style={styles.acceptButtonText}>Accept</Text>
            </TouchableOpacity>
          </View>
        ) : (
          request.status === 'pending' && (
            <TouchableOpacity 
              style={styles.cancelButton}
              onPress={() => handleCancelSentRequest(request._id)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          )
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#6D28D9" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Chat Inbox</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'requests' && styles.activeTab]}
          onPress={() => setActiveTab('requests')}
        >
          <Text style={[styles.tabText, activeTab === 'requests' && styles.activeTabText]}>
            Requests ({chatRequests.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'sent' && styles.activeTab]}
          onPress={() => setActiveTab('sent')}
        >
          <Text style={[styles.tabText, activeTab === 'sent' && styles.activeTabText]}>
            Sent ({sentRequests.length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView 
        style={styles.scrollView} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#6D28D9"
          />
        }
      >
        {loading && (
          <View style={styles.loadingOverlay}>
            <CircularLoader size="large" />
            <Text style={styles.loadingText}>Processing request...</Text>
          </View>
        )}
        
        {activeTab === 'requests' ? (
          chatRequests.length > 0 ? (
            chatRequests.map(request => renderRequestItem(request, true))
          ) : (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="chat-outline" size={80} color="#666" />
              <Text style={styles.emptyTitle}>No Chat Requests</Text>
              <Text style={styles.emptySubtitle}>
                When people send you chat requests, they'll appear here.
              </Text>
            </View>
          )
        ) : (
          sentRequests.length > 0 ? (
            sentRequests.map(request => renderRequestItem(request, false))
          ) : (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="send-outline" size={80} color="#666" />
              <Text style={styles.emptyTitle}>No Sent Requests</Text>
              <Text style={styles.emptySubtitle}>
                Chat requests you send will appear here.
              </Text>
            </View>
          )
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  backButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#333',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
  },
  headerSpacer: {
    width: 40,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#1a1a1a',
    marginHorizontal: 4,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: '#6D28D9',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#9ca3af',
  },
  activeTabText: {
    color: '#fff',
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  requestItem: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  avatarContainer: {
    marginRight: 16,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  avatarPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  userDetails: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    flex: 1,
  },
  timeAgo: {
    fontSize: 12,
    color: '#666',
    marginLeft: 8,
  },
  userUsername: {
    fontSize: 14,
    color: '#9ca3af',
    marginBottom: 8,
  },
  messagePreview: {
    fontSize: 14,
    color: '#fff',
    lineHeight: 20,
    marginBottom: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  acceptedStatus: {
    color: '#10b981',
  },
  declinedStatus: {
    color: '#ef4444',
  },
  pendingStatus: {
    color: '#f59e0b',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  declineButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#333',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#666',
  },
  declineButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  acceptButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#6D28D9',
    alignItems: 'center',
  },
  acceptButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    backgroundColor: '#333',
    alignSelf: 'flex-start',
  },
  cancelButtonText: {
    color: '#ef4444',
    fontSize: 14,
    fontWeight: '500',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#fff',
    marginTop: 20,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 40,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  loadingText: {
    fontSize: 16,
    color: '#fff',
    marginTop: 12,
  },
});