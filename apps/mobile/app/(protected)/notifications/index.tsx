import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  Image, 
  RefreshControl,
  ActivityIndicator,
  ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import AllActivity from '../../components/notifications/AllActivity';
import PostDetail from '../../components/profile/PostDetail';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';

const API_BASE_URL = 'https://server.flopp.app/api';

interface NotificationData {
  id: string;
  type: 'follow_request' | 'like' | 'comment' | 'mention' | 'new_follower';
  title: string;
  message?: string;
  isRead: boolean;
  createdAt: string;
  sender?: {
    id: string;
    name: string;
    image?: string;
    username?: string;
  };
  postId?: string;
  data?: string;
}

interface FollowRequest {
  id: string;
  senderId: string;
  receiverId: string;
  status: string;
  createdAt: string;
  sender: {
    id: string;
    name: string;
    username?: string;
    image?: string;
  } | null;
  mutualFriendsCount: number;
}

interface UserProfile {
  id: string;
  name: string;
  username?: string;
  image?: string;
  isPrivateAccount: boolean;
}

export default function NotificationsScreen() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [followRequests, setFollowRequests] = useState<FollowRequest[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [showPostDetail, setShowPostDetail] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);

  const getAuthToken = async (): Promise<string | null> => {
    return await AsyncStorage.getItem('authToken');
  };

  const fetchUserProfile = async () => {
    try {
      const token = await getAuthToken();
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/notifications/user-profile`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      if (data.success) {
        setUserProfile(data.user);
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
    }
  };

  const fetchFollowRequests = async () => {
    try {
      const token = await getAuthToken();
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/follows/requests?type=received`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      console.log('Follow requests response status:', response.status);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('Follow requests API error:', response.status, errorText);
        return;
      }

      const data = await response.json();
      console.log('Follow requests data:', data);
      
      if (Array.isArray(data)) {
        setFollowRequests(data);
      } else {
        console.warn('Unexpected follow requests response format:', data);
      }
    } catch (error) {
      console.error('Error fetching follow requests:', error);
    }
  };

  const fetchNotifications = async (pageNum: number = 1, append: boolean = false) => {
    try {
      const token = await getAuthToken();
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/notifications?page=${pageNum}&limit=20`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      if (data.success) {
        // Filter out follow_request notifications since they'll be shown in the follow requests section
        const activityNotifications = data.notifications.filter((notif: NotificationData) => 
          notif.type !== 'follow_request'
        );
        
        if (append) {
          setNotifications(prev => [...prev, ...activityNotifications]);
        } else {
          setNotifications(activityNotifications);
        }
        setHasMore(data.pagination.hasMore);
        setPage(pageNum);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Removed markAsRead functionality

  const handleFollowRequest = async (requestId: string, action: 'accept' | 'decline') => {
    try {
      const token = await getAuthToken();
      if (!token) return;

      const response = await fetch(`${API_BASE_URL}/follows/requests/${requestId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action }),
      });

      if (response.ok) {
        // Remove the request from the list
        setFollowRequests(prev => prev.filter(req => req.id !== requestId));
      }
    } catch (error) {
      console.error('Error handling follow request:', error);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchNotifications(1, false);
    if (userProfile?.isPrivateAccount) {
      fetchFollowRequests();
    }
  };

  const loadMore = () => {
    if (hasMore && !loading) {
      fetchNotifications(page + 1, true);
    }
  };

  useFocusEffect(
    useCallback(() => {
      const initializeData = async () => {
        await fetchUserProfile();
        fetchNotifications();
      };
      initializeData();
    }, [])
  );

  // Fetch follow requests when user profile is loaded and account is private
  useEffect(() => {
    if (userProfile?.isPrivateAccount) {
      fetchFollowRequests();
    }
  }, [userProfile]);

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'follow_request': return '👤';
      case 'new_follower': return '✅';
      case 'like': return '❤️';
      case 'comment': return '💬';
      case 'mention': return '🔔';
      default: return '📢';
    }
  };

  const getTimeAgo = (dateString: string) => {
    const now = new Date();
    const notificationDate = new Date(dateString);
    const diffInSeconds = Math.floor((now.getTime() - notificationDate.getTime()) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    return notificationDate.toLocaleDateString();
  };

  const handleNotificationPress = (notification: NotificationData) => {
    switch (notification.type) {
      case 'like':
      case 'comment':
      case 'mention': {
        if (notification.postId) {
          setSelectedPostId(notification.postId);
          setShowPostDetail(true);
        }
        break;
      }
      case 'follow_request': {
        router.push('/follow-requests-list');
        break;
      }
      case 'new_follower': {
        if (notification.sender?.id) {
          router.push(`/profile/${notification.sender.id}`);
        }
        break;
      }
      default:
        break;
    }
  };

  const renderFollowRequest = ({ item }: { item: FollowRequest }) => (
    <View style={styles.followRequestItem}>
      <View style={styles.followRequestContent}>
        <View style={styles.followRequestInfo}>
          {item.sender?.image ? (
            <Image 
              source={{ uri: item.sender.image }} 
              style={styles.followRequestAvatar}
            />
          ) : (
            <View style={styles.followRequestAvatarPlaceholder}>
              <Text style={styles.avatarPlaceholderText}>
                {item.sender?.name?.charAt(0) || '?'}
              </Text>
            </View>
          )}
          <View style={styles.followRequestDetails}>
            <Text style={styles.followRequestName}>
              {item.sender?.name || 'Unknown User'}
            </Text>
            {item.sender?.username && (
              <Text style={styles.followRequestUsername}>
                @{item.sender.username}
              </Text>
            )}
            <Text style={styles.followRequestTime}>
              {getTimeAgo(item.createdAt)}
            </Text>
          </View>
        </View>
        <View style={styles.followRequestActions}>
          <TouchableOpacity
            style={styles.acceptButton}
            onPress={() => handleFollowRequest(item.id, 'accept')}
          >
            <Text style={styles.acceptButtonText}>Accept</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.declineButton}
            onPress={() => handleFollowRequest(item.id, 'decline')}
          >
            <Text style={styles.declineButtonText}>Decline</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const renderNotification = ({ item }: { item: NotificationData }) => {
    const isNewFollower = item.type === 'new_follower';
    return (
      <TouchableOpacity
        style={[
          styles.notificationItem,
          isNewFollower && styles.notificationItemCompact
        ]}
        onPress={() => handleNotificationPress(item)}
      >
        <View style={styles.iconContainer}>
          {isNewFollower && item.sender?.image ? (
            <Image source={{ uri: item.sender.image }} style={{ width: 36, height: 36, borderRadius: 18 }} />
          ) : (
            <Text style={styles.notificationIcon}>
              {getNotificationIcon(item.type)}
            </Text>
          )}
        </View>
        
        <View style={styles.contentContainer}>
          <View style={styles.headerRow}>
            <Text style={styles.notificationTitle} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.timeAgo}>
              {getTimeAgo(item.createdAt)}
            </Text>
          </View>
          
          {!isNewFollower && item.message && (
            <Text style={styles.notificationMessage} numberOfLines={2}>
              {item.message}
            </Text>
          )}
          
          {!isNewFollower && item.sender?.image && (
            <Image 
              source={{ uri: item.sender.image }} 
              style={styles.senderAvatar}
            />
          )}
        </View>
        
        {/* unread indicator removed */}
      </TouchableOpacity>
    );
  };

  if (loading && notifications.length === 0 && followRequests.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#6D28D9" />
        <Text style={styles.loadingText}>Loading notifications...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#6D28D9"
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headerSpacer} />
          <View style={styles.titleContainer}>
            <Text style={styles.headerTitle}>Notifications</Text>
            <Text style={styles.headerSubtitle}>Follow requests and activity</Text>
          </View>
          <View style={styles.headerSpacer} />
        </View>

        {/* Follow Requests Section - Only show for private accounts (always visible even if empty) */}
        {userProfile?.isPrivateAccount && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Follow Requests</Text>
              {followRequests.length > 0 && (
                <Text style={styles.sectionCount}>{followRequests.length}</Text>
              )}
            </View>
            {followRequests.length === 0 ? (
              <View style={styles.emptySection}>
                <Text style={styles.emptySectionText}>No follow requests</Text>
              </View>
            ) : (
              <FlatList
                data={followRequests}
                renderItem={renderFollowRequest}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
              />
            )}
          </View>
        )}

        {/* Activity Section - always visible even if empty */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Activity</Text>
            <View style={styles.sectionHeaderRight}>
              {notifications.length > 0 && (
                <Text style={styles.sectionCount}>{notifications.length}</Text>
              )}
              {notifications.length > 0 && (
                <TouchableOpacity style={styles.sectionActionBtn} onPress={() => router.push('/notifications/all')}>
                  <Text style={styles.sectionActionText}>View all</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
          {notifications.length === 0 ? (
            <View style={styles.emptySection}>
              <Text style={styles.emptySectionText}>No activity yet</Text>
            </View>
          ) : (
            <FlatList
              data={notifications}
              renderItem={renderNotification}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              onEndReached={loadMore}
              onEndReachedThreshold={0.1}
              ListFooterComponent={() => (
                hasMore ? (
                  <ActivityIndicator 
                    size="small" 
                    color="#6D28D9" 
                    style={styles.loadingMore} 
                  />
                ) : null
              )}
            />
          )}
        </View>
      </ScrollView>
      <PostDetail
        postId={selectedPostId}
        visible={showPostDetail}
        onClose={() => {
          setShowPostDetail(false);
          setSelectedPostId(null);
        }}
      />
    </SafeAreaView>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    paddingTop: 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 20,
  },
  headerSpacer: {
    width: 40,
  },
  titleContainer: {
    alignItems: 'center',
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSubtitle: {
    marginTop: 2,
    fontSize: 13,
    color: '#9ca3af',
  },
  headerButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#333',
  },
  headerButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  loadingText: {
    color: '#9ca3af',
    marginTop: 10,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
    lineHeight: 22,
  },
  notificationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  notificationItemCompact: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  // unreadNotification style removed
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  notificationIcon: {
    fontSize: 20,
  },
  contentContainer: {
    flex: 1,
    position: 'relative',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  notificationTitle: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  timeAgo: {
    fontSize: 12,
    color: '#6b7280',
  },
  notificationMessage: {
    fontSize: 14,
    color: '#9ca3af',
    lineHeight: 18,
    marginTop: 2,
  },
  senderAvatar: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#1a1a1a',
  },
  // unreadDot removed
  loadingMore: {
    paddingVertical: 20,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  sectionCount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6D28D9',
    backgroundColor: '#121212',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 24,
    textAlign: 'center',
  },
  sectionHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionActionBtn: {
    marginLeft: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#333',
  },
  sectionActionText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  emptySection: {
    paddingHorizontal: 20,
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptySectionText: {
    fontSize: 16,
    color: '#6b7280',
    fontStyle: 'italic',
  },
  followRequestItem: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  followRequestContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  followRequestInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  followRequestAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  followRequestAvatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarPlaceholderText: {
    color: '#9ca3af',
    fontSize: 18,
    fontWeight: '600',
  },
  followRequestDetails: {
    flex: 1,
  },
  followRequestName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 2,
  },
  followRequestUsername: {
    fontSize: 14,
    color: '#9ca3af',
    marginBottom: 4,
  },
  followRequestTime: {
    fontSize: 12,
    color: '#6b7280',
  },
  followRequestActions: {
    flexDirection: 'row',
    gap: 8,
  },
  acceptButton: {
    backgroundColor: '#6D28D9',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
  },
  acceptButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  declineButton: {
    backgroundColor: '#111',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  declineButtonText: {
    color: '#9ca3af',
    fontSize: 14,
    fontWeight: '600',
  },
});