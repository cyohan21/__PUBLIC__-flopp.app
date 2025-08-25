import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, TextInput, RefreshControl, Alert, Modal } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import chatService, { ConversationWithDetails } from './services/chatService';
import friendService, { SearchUser } from './services/friendService';
import CircularLoader from './components/common/CircularLoader';

// Module-level cache so the chat list loads once per app session
let conversationsCache: ConversationWithDetails[] | null = null;

// Mock data for conversations
const mockConversations = [
  { 
    id: 'randomuser133', 
    name: 'Random User', 
    username: 'randomuser133', 
    avatar: null, 
    lastMessage: 'Perfect! How about this weekend?',
    timestamp: '5m ago',
    unreadCount: 1,
    isOnline: true
  },
  { 
    id: '1', 
    name: 'Sarah Johnson', 
    username: 'sarahj', 
    avatar: null, 
    lastMessage: 'Hey! How are you doing?',
    timestamp: '2m ago',
    unreadCount: 2,
    isOnline: true
  },
  { 
    id: '2', 
    name: 'Mike Chen', 
    username: 'mikechen', 
    avatar: null, 
    lastMessage: 'Thanks for the help earlier!',
    timestamp: '1h ago',
    unreadCount: 0,
    isOnline: false
  },
  { 
    id: '3', 
    name: 'Emma Wilson', 
    username: 'emmaw', 
    avatar: null, 
    lastMessage: 'See you tomorrow 👋',
    timestamp: '3h ago',
    unreadCount: 1,
    isOnline: true
  },
  { 
    id: '4', 
    name: 'Alex Rodriguez', 
    username: 'alexr', 
    avatar: null, 
    lastMessage: 'That sounds like a great idea!',
    timestamp: '1d ago',
    unreadCount: 0,
    isOnline: false
  },
  { 
    id: '5', 
    name: 'Group: Weekend Plans', 
    username: 'group', 
    avatar: null, 
    lastMessage: 'Lisa: What time should we meet?',
    timestamp: '2d ago',
    unreadCount: 5,
    isOnline: false,
    isGroup: true
  },
];


export default function ChatPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [conversations, setConversations] = useState<ConversationWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showStartModal, setShowStartModal] = useState(false);
  const [initialMessage, setInitialMessage] = useState('');
  const [starting, setStarting] = useState(false);
  const [userQuery, setUserQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchUser[]>([]);
  const [selectedUser, setSelectedUser] = useState<SearchUser | null>(null);
  // no component-level cache; use module-level to persist across navigations

  const loadConversations = async (forceRefresh: boolean = false) => {
    // Use module cache if available and not forcing refresh
    if (!forceRefresh && conversationsCache && conversationsCache.length > 0) {
      setConversations(conversationsCache);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    
    try {
      const conversationsData = await chatService.getConversationsWithDetails();
      // Merge unread counts
      try {
        const unreadCounts = await chatService.getUnreadCounts();
        const countMap: Record<string, number> = {};
        unreadCounts.forEach((c) => { countMap[c.conversationId] = c.unread; });
        const merged = (conversationsData || []).map((c) => ({
          ...c,
          unreadCount: countMap[c.conversation._id] || 0,
        }));
        setConversations(merged);
        conversationsCache = merged;
      } catch (e) {
        // Fallback without counts
        const fallbackData = conversationsData || [];
        setConversations(fallbackData);
        conversationsCache = fallbackData;
      }
    } catch (error) {
      console.error('Error loading conversations:', error);
      // Use cached data if available, even if stale
      if (conversationsCache && conversationsCache.length > 0) {
        setConversations(conversationsCache);
      } else {
        setConversations([]);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadConversations(true); // Force refresh
  };

  useEffect(() => {
    loadConversations();
  }, []);

  // Do not auto-reload on focus; rely on cache and manual pull-to-refresh

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleInboxPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/chat-inbox');
  };

  const handleConversationPress = (conversationData: ConversationWithDetails) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Navigate to individual chat
    router.push(`/chat-conversation?id=${conversationData.conversation._id}&name=${encodeURIComponent(conversationData.otherUser?.name || 'Chat')}`);
  };

  const openStartModal = () => {
    setUserQuery('');
    setSearchResults([]);
    setSelectedUser(null);
    setInitialMessage('');
    setShowStartModal(true);
  };

  const closeStartModal = () => {
    if (starting) return;
    setShowStartModal(false);
  };

  const handleStartConversation = async () => {
    try {
      if (!selectedUser) {
        Alert.alert('Select a user', 'Please search and select a user to start a chat.');
        return;
      }
      setStarting(true);
      const result: any = await chatService.startConversation(selectedUser.id, initialMessage.trim() || undefined);
      setShowStartModal(false);
      if (result.route === 'inbox') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push(`/chat-conversation?id=${result.conversation._id}&name=${encodeURIComponent('Chat')}`);
      } else {
        Alert.alert('Chat request sent', 'Your message was sent as a chat request. You will be notified when it is accepted.', [
          { text: 'OK', onPress: () => router.push('/chat-inbox') }
        ]);
      }
    } catch (error: any) {
      Alert.alert('Failed to start chat', error.message || 'Please try again.');
    } finally {
      setStarting(false);
    }
  };

  // Search for users as the query changes (debounced)
  useEffect(() => {
    let timer: any;
    if (showStartModal && !selectedUser) {
      if (userQuery.trim().length >= 2) {
        setSearching(true);
        timer = setTimeout(async () => {
          try {
            const results = await friendService.searchUsers(userQuery.trim());
            setSearchResults(results || []);
          } catch (e) {
            setSearchResults([]);
          } finally {
            setSearching(false);
          }
        }, 300);
      } else {
        setSearchResults([]);
      }
    }
    return () => timer && clearTimeout(timer);
  }, [userQuery, showStartModal, selectedUser]);

  // Filter conversations based on search query
  const formatRelativeTime = (iso?: string) => {
    if (!iso) return '';
    const date = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const sec = Math.floor(diffMs / 1000);
    if (sec < 60) return 'right now';
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min} ${min === 1 ? 'min' : 'mins'} ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr} ${hr === 1 ? 'hr' : 'hrs'} ago`;
    const days = Math.floor(hr / 24);
    if (days === 1) return 'yesterday';
    if (days < 14) return `${days} ${days === 1 ? 'day' : 'days'} ago`;
    const weeks = Math.floor(days / 7);
    if (weeks <= 4) return `${weeks} ${weeks === 1 ? 'week' : 'weeks'} ago`;
    // > 4 weeks: YYYY-MM-DD
    const y = date.getFullYear();
    const m = `${date.getMonth() + 1}`.padStart(2, '0');
    const d = `${date.getDate()}`.padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const filteredConversations = conversations.filter(conversationData => {
    if (!searchQuery || searchQuery.trim() === '') {
      return true; // Show all conversations if no search query
    }
    
    const query = searchQuery.toLowerCase().trim();
    return (
      conversationData.otherUser?.name?.toLowerCase().includes(query) ||
      conversationData.otherUser?.username?.toLowerCase().includes(query) ||
      conversationData.lastMessage?.text?.toLowerCase().includes(query)
    );
  });

  return (
    <View style={styles.container}>
      {/* Header with back button and inbox icon */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#6D28D9" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Chats</Text>
        <TouchableOpacity style={styles.inboxButton} onPress={handleInboxPress}>
          <MaterialCommunityIcons name="inbox" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Search bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <MaterialCommunityIcons name="magnify" size={20} color="#9ca3af" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search conversations..."
            placeholderTextColor="#9ca3af"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearButton}>
              <MaterialCommunityIcons name="close-circle" size={20} color="#9ca3af" />
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.startButtonContainer}>
          <TouchableOpacity style={styles.startButton} onPress={openStartModal}>
            <MaterialCommunityIcons name="message-plus" size={20} color="#fff" />
            <Text style={styles.startButtonText}>Start new chat</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Conversations list */}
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
        {loading ? (
          <View style={styles.loadingContainer}>
            <CircularLoader size="large" />
            <Text style={styles.loadingText}>Loading conversations...</Text>
          </View>
        ) : filteredConversations.length > 0 ? (
          filteredConversations.map((conversationData) => (
            <TouchableOpacity
              key={conversationData.conversation._id}
              style={styles.conversationItem}
              onPress={() => handleConversationPress(conversationData)}
            >
              <View style={styles.conversationInfo}>
                <View style={styles.avatarContainer}>
                  {Number(conversationData.unreadCount || 0) > 0 && (
                    <View style={styles.unopenedDot} />
                  )}
                  <View style={styles.avatarPlaceholder}>
                    <MaterialCommunityIcons 
                      name="account" 
                      size={32} 
                      color="#6D28D9" 
                    />
                  </View>
                </View>
                <View style={styles.conversationDetails}>
                  <View style={styles.conversationHeader}>
                    <Text style={styles.conversationName} numberOfLines={1}>
                      {conversationData.otherUser?.name || 'Unknown User'}
                    </Text>
                    <Text style={styles.timestamp}>
                      {formatRelativeTime(conversationData.lastMessage?.createdAt || conversationData.conversation.lastMessageAt)}
                    </Text>
                  </View>
                  <Text style={styles.lastMessage} numberOfLines={1}>
                    {conversationData.lastMessage?.text || 'No messages yet'}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.noResults}>
            <MaterialCommunityIcons name="message-text-outline" size={80} color="#666" />
            <Text style={styles.noResultsTitle}>
              {searchQuery ? 'No conversations found' : 'No conversations yet'}
            </Text>
            <Text style={styles.noResultsSubtitle}>
              {searchQuery ? 
                'Try searching with a different name or message' :
                'Start a conversation by accepting a chat request'
              }
            </Text>
          </View>
        )}
      </ScrollView>

      <Modal
        animationType="fade"
        transparent
        visible={showStartModal}
        onRequestClose={closeStartModal}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Start a new chat</Text>

            {!selectedUser ? (
              <>
                <TextInput
                  style={styles.modalInput}
                  placeholder="Search by name or username"
                  placeholderTextColor="#9ca3af"
                  value={userQuery}
                  onChangeText={setUserQuery}
                  autoCapitalize="none"
                />
                <View style={styles.resultsContainer}>
                  {searching ? (
                    <Text style={styles.resultsHint}>Searching…</Text>
                  ) : searchResults.length === 0 ? (
                    <Text style={styles.resultsHint}>{userQuery.trim().length < 2 ? 'Type at least 2 characters' : 'No users found'}</Text>
                  ) : (
                    searchResults.map((u) => (
                      <TouchableOpacity key={u.id} style={styles.resultItem} onPress={() => setSelectedUser(u)}>
                        <View style={styles.resultAvatar}>
                          <MaterialCommunityIcons name="account" size={22} color="#6D28D9" />
                        </View>
                        <View style={styles.resultText}>
                          <Text style={styles.resultName} numberOfLines={1}>{u.name}</Text>
                          <Text style={styles.resultUsername} numberOfLines={1}>@{u.username}</Text>
                        </View>
                      </TouchableOpacity>
                    ))
                  )}
                </View>
                <View style={styles.modalActions}>
                  <TouchableOpacity style={styles.modalCancel} onPress={closeStartModal}>
                    <Text style={styles.modalCancelText}>Close</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                <View style={styles.selectedUserCard}>
                  <View style={styles.resultAvatar}>
                    <MaterialCommunityIcons name="account" size={22} color="#6D28D9" />
                  </View>
                  <View style={styles.resultText}>
                    <Text style={styles.resultName}>{selectedUser.name}</Text>
                    <Text style={styles.resultUsername}>@{selectedUser.username}</Text>
                  </View>
                  <TouchableOpacity onPress={() => setSelectedUser(null)}>
                    <Text style={styles.changeUserLink}>Change</Text>
                  </TouchableOpacity>
                </View>

                <TextInput
                  style={[styles.modalInput, { height: 90 }]}
                  placeholder="Optional first message"
                  placeholderTextColor="#9ca3af"
                  value={initialMessage}
                  onChangeText={setInitialMessage}
                  multiline
                />
                <View style={styles.modalActions}>
                  <TouchableOpacity style={styles.modalCancel} onPress={closeStartModal} disabled={starting}>
                    <Text style={styles.modalCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.modalPrimary} onPress={handleStartConversation} disabled={starting}>
                    <Text style={styles.modalPrimaryText}>{starting ? 'Starting…' : 'Start chat'}</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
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
  inboxButton: {
    position: 'relative',
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#333',
  },
  notificationBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#000',
  },
  notificationText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#fff',
    padding: 0,
  },
  clearButton: {
    marginLeft: 8,
  },
  startButtonContainer: {
    marginTop: 12,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6D28D9',
    paddingVertical: 12,
    borderRadius: 999,
    gap: 8,
  },
  startButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#111',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#222',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 12,
  },
  modalInput: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#fff',
    fontSize: 16,
    marginBottom: 12,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 8,
  },
  modalCancel: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#333',
    marginRight: 8,
  },
  modalCancelText: {
    color: '#fff',
    fontWeight: '600',
  },
  modalPrimary: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#6D28D9',
  },
  modalPrimaryText: {
    color: '#fff',
    fontWeight: '700',
  },
  resultsContainer: {
    maxHeight: 240,
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#0d0d0d',
    marginBottom: 12,
  },
  resultsHint: {
    color: '#9ca3af',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
  },
  resultAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  resultText: {
    flex: 1,
  },
  resultName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  resultUsername: {
    color: '#9ca3af',
    fontSize: 14,
  },
  selectedUserCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0d0d0d',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#222',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  changeUserLink: {
    color: '#6D28D9',
    fontWeight: '700',
    marginLeft: 12,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  conversationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  conversationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 16,
  },
  unopenedDot: {
    position: 'absolute',
    left: -14,
    top: '50%',
    marginTop: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#3B82F6',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  avatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 0,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#10b981',
    borderWidth: 2,
    borderColor: '#000',
  },
  conversationDetails: {
    flex: 1,
  },
  conversationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  conversationName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    flex: 1,
  },
  timestamp: {
    fontSize: 12,
    color: '#9ca3af',
    marginLeft: 8,
  },
  lastMessage: {
    fontSize: 14,
    color: '#9ca3af',
  },
  unreadBadge: {
    backgroundColor: '#6D28D9',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  unreadText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  noResults: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 60,
  },
  noResultsTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    marginTop: 16,
    marginBottom: 8,
  },
  noResultsSubtitle: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
  },
  loadingText: {
    fontSize: 16,
    color: '#9ca3af',
    marginTop: 16,
  },
});