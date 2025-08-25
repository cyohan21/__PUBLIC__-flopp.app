import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Image,
  RefreshControl,
  Alert,
  TextInput
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/authContext';
import { getPosts } from '../../services/postService';
import friendService from '../../services/friendService';
import followService from '../../services/followService';
import { getUserById, getUserByUsername } from '../../services/userService';
import PostDetail from './PostDetail';
import * as Haptics from 'expo-haptics';
import reportService from '../../services/reportService';
import PostItem from '../feed/PostItem';
import chatService from '../../services/chatService';
import { useRouter } from 'expo-router';

interface UserProfileProps {
  userId: string | null;
  visible: boolean;
  onClose: () => void;
  hideFriendActions?: boolean;
  onDismiss?: () => void;
  renderAsScreen?: boolean;
  initialStatusHint?: string;
  initialNameHint?: string;
}

interface User {
  id: string;
  name: string;
  username?: string;
  phoneNumber?: string;
  email?: string;
  image?: string;
}

export default function UserProfile({ userId, visible, onClose, hideFriendActions = false, onDismiss, renderAsScreen = false, initialStatusHint, initialNameHint }: UserProfileProps) {
  const { user: currentUser } = useAuth();
  const router = useRouter();
  
  const [user, setUser] = useState<User | null>(null);
  const [userPosts, setUserPosts] = useState<any[]>([]);
  const [followersCount, setFollowersCount] = useState<number>(0);
  const [followingCount, setFollowingCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showPostDetail, setShowPostDetail] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [friendshipStatus, setFriendshipStatus] = useState<'none' | 'friends' | 'request_sent' | 'request_received' | 'following'>(() => {
    const s = (initialStatusHint || '').toLowerCase();
    if (s === 'requested' || s === 'request_sent') return 'request_sent';
    if (s === 'following' || s === 'friends' || s === 'mutual') return 'following';
    return 'none';
  });
  const [sendingRequest, setSendingRequest] = useState(false);
  const [reportMenuVisible, setReportMenuVisible] = useState(false);
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [reportReason, setReportReason] = useState<string>('');
  const [reportDetails, setReportDetails] = useState<string>('');

  const formatPhoneNumber = (phoneNumber?: string) => {
    if (!phoneNumber) return '';
    
    const cleaned = phoneNumber.replace(/\D/g, '');
    const digits = cleaned.startsWith('1') && cleaned.length === 11 ? cleaned.slice(1) : cleaned;
    
    if (digits.length === 10) {
      return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
    }
    
    return phoneNumber;
  };

  const fetchUserData = async () => {
    if (!userId) return;
    
    try {
      setLoading(true);
      
      // Try to fetch user info - first try as userId, then as username
      let userResponse = await getUserById(userId);
      
      // If that fails, try as username
      if (!userResponse.success) {
        userResponse = await getUserByUsername(userId);
      }
      
      if (userResponse.success && userResponse.user) {
        setUser(userResponse.user);
      } else {
        console.log('Could not fetch user info:', userResponse.error);
        setUser({ id: userId, name: initialNameHint || 'User', username: undefined });
      }
      
      // Fetch user posts - use the actual user ID if we got it from username lookup
      const actualUserId = userResponse.success && userResponse.user ? userResponse.user.id : userId;
      
      const postsResponse = await getPosts(1, 20, actualUserId);
      if (postsResponse.success && postsResponse.posts) {
        setUserPosts(postsResponse.posts);
        
        // If we didn't get user info from the API, try to get it from the first post
        if (!userResponse.success && postsResponse.posts.length > 0) {
          setUser(postsResponse.posts[0].user);
        }
      } else {
        setUserPosts([]);
      }

      // Fetch follow counts and follow status
      if (actualUserId !== currentUser?.id) {
        try {
          const [counts, followStatus] = await Promise.all([
            followService.getCounts(actualUserId),
            followService.getFollowStatus(actualUserId)
          ]);
          try { console.log('[UserProfile] fetched follow', { counts, followStatus }); } catch {}
          setFollowersCount(counts.followers);
          setFollowingCount(counts.following);
          
          // Set friendship status based on follow status
          if (followStatus.isFollowing) {
            setFriendshipStatus('following');
          } else if (followStatus.hasRequestPending) {
            setFriendshipStatus('request_sent');
          } else {
            setFriendshipStatus('none');
          }
        } catch (err) {
          console.log('Could not fetch follow counts/status:', err);
          setFollowersCount(0);
          setFollowingCount(0);
          setFriendshipStatus('none');
        }
      } else {
        const counts = await followService.getCounts();
        setFollowersCount(counts.followers);
        setFollowingCount(counts.following);
      }
      
    } catch (error) {
      console.error('Error fetching user data:', error);
      Alert.alert('Error', 'Failed to load user profile');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchUserData();
    setRefreshing(false);
  };

  const handlePostPress = (post: any) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedPostId(post._id);
    setShowPostDetail(true);
  };

  const handleLikeChange = (postId: string, isLiked: boolean, likeCount: number) => {
    setUserPosts(prev => prev.map(p => p._id === postId ? { ...p, isLikedByCurrentUser: isLiked, likeCount } : p));
  };

  const handleFriendAction = async () => {
    if (!user || user.id === currentUser?.id) return;

    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      
      if (friendshipStatus === 'none') {
        setSendingRequest(true);
        try {
          const resp = await followService.followUser(user.id);
          if (resp.status === 'following') {
            setFriendshipStatus('following');
            // Update followers count
            setFollowersCount(prev => prev + 1);
          } else if (resp.status === 'pending') {
            setFriendshipStatus('request_sent');
          }
        } finally {
          setSendingRequest(false);
        }
      } else if (friendshipStatus === 'following') {
        // Unfollow user
        try {
          await followService.unfollowUser(user.id);
          setFriendshipStatus('none');
          setFollowersCount(prev => Math.max(0, prev - 1));
        } catch (error) {
          console.error('Error unfollowing user:', error);
          Alert.alert('Error', 'Failed to unfollow user');
        }
      } else if (friendshipStatus === 'friends') {
        // Message friend
        const conversation = await chatService.createOrGetConversation(user.id);
        router.push(`/chat-conversation?id=${conversation._id}&name=${encodeURIComponent(user?.name || 'Chat')}`);
      } else if (friendshipStatus === 'request_received') {
        // Accept friend request (you'd need to implement this in friendService)
        // For now, just show an alert
        Alert.alert('Info', 'Please go to follow requests to accept this request.');
      }
    } catch (error) {
      console.error('Error with friend action:', error);
      Alert.alert('Error', 'Failed to perform action');
      setSendingRequest(false);
    }
  };

  const getFriendButtonText = () => {
    switch (friendshipStatus) {
      case 'friends':
        return 'Message';
      case 'request_sent':
        return 'Follow requested';
      case 'following':
        return 'Following';
      case 'request_received':
        return 'Approve in requests';
      default:
        return 'Follow';
    }
  };

  const getFriendButtonStyle = () => {
    if (friendshipStatus === 'friends') return styles.messageFriendButton;
    if (friendshipStatus === 'request_sent' || friendshipStatus === 'following') return styles.requestSentButton;
    return styles.addFriendButton;
  };

  const handleFriendsPress = () => {
    if (!user) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/user-friends?userId=${user.id}&userName=${encodeURIComponent(user.name || 'User')}`);
  };

  useEffect(() => {
    try { console.log('[UserProfile] mount/update', { visible, userId, initialStatusHint, initialNameHint }); } catch {}
    if (visible && userId) {
      // apply initial hints immediately
      if (initialNameHint && !user) {
        setUser(prev => prev || { id: userId!, name: initialNameHint, username: undefined });
      }
      const s = (initialStatusHint || '').toLowerCase();
      if (s) {
        if (s === 'requested' || s === 'request_sent') setFriendshipStatus('request_sent');
        else if (s === 'following' || s === 'friends' || s === 'mutual') setFriendshipStatus('following');
        else setFriendshipStatus('none');
      }
      fetchUserData();
    }
  }, [visible, userId]);

  // Reset state when modal closes
  useEffect(() => {
    if (!visible) {
      setUser(null);
      setUserPosts([]);
      setFollowersCount(0);
      setFollowingCount(0);
      setLoading(true);
      setFriendshipStatus('none');
    }
  }, [visible]);

  // Don't show for current user - redirect to profile tab instead
  if (userId === currentUser?.id) {
    return null;
  }

  const body = (
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={onClose}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Profile</Text>
          <TouchableOpacity style={styles.menuButton} onPress={() => { setReportMenuVisible(true) }}>
            <MaterialCommunityIcons name="dots-vertical" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading profile...</Text>
          </View>
        ) : (
          <ScrollView 
            contentContainerStyle={styles.scrollContainer}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="#6D28D9"
                colors={["#6D28D9"]}
              />
            }
          >
            <View style={styles.innerContainer}>
              {/* Profile Picture */}
              <View style={styles.profilePictureContainer}>
                <View style={styles.profilePicture}>
                  {user?.image ? (
                    <Image 
                      source={{ uri: user.image }} 
                      style={styles.profileImage}
                    />
                  ) : (
                    <MaterialCommunityIcons name="account" size={60} color="#6D28D9" />
                  )}
                </View>
              </View>

              {/* User Info */}
              <View style={styles.userInfoSection}>
                <Text style={styles.userName}>{user?.name || 'User Name'}</Text>
                <Text style={styles.userEmail}>
                  {user?.username ? `@${user.username}` : formatPhoneNumber(user?.phoneNumber)}
                </Text>
              </View>

              {/* Friend Action Button (hidden when invoked from friends screen) */}
              {!hideFriendActions && userId !== currentUser?.id && (
                <TouchableOpacity 
                  style={getFriendButtonStyle()}
                  onPress={handleFriendAction}
                  disabled={friendshipStatus === 'request_sent' || sendingRequest}
                >
                  <MaterialCommunityIcons 
                    name={friendshipStatus === 'friends' ? 'message' : (friendshipStatus === 'request_sent' ? 'clock-outline' : 'account-plus')} 
                    size={20} 
                    color={friendshipStatus === 'request_sent' ? '#9ca3af' : '#fff'} 
                  />
                  <Text style={styles.friendButtonText}>{getFriendButtonText()}</Text>
                </TouchableOpacity>
              )}

              {/* Profile Stats: Posts, Followers, Following */}
              <View style={styles.statsSection}>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>{userPosts.length}</Text>
                  <Text style={styles.statLabel}>Posts</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>{followersCount}</Text>
                  <Text style={styles.statLabel}>Followers</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>{followingCount}</Text>
                  <Text style={styles.statLabel}>Following</Text>
                </View>
              </View>

              

              {/* Posts Section */}
              <View style={styles.postsSection}>
                <View style={styles.postsSectionHeader}>
                  <Text style={styles.postsSectionTitle}>Posts</Text>
                </View>
                
                {userPosts.length === 0 ? (
                  <View style={styles.emptyContainer}>
                    <MaterialCommunityIcons name="post-outline" size={48} color="#666" />
                    <Text style={styles.emptyText}>No posts yet</Text>
                    <Text style={styles.emptySubtext}>This user hasn't shared any posts.</Text>
                  </View>
                ) : (
                  <View>
                    {userPosts.map((post) => (
                      <PostItem
                        key={post._id}
                        post={post}
                        onPostPress={(id) => handlePostPress({ _id: id })}
                        onUserPress={() => {}}
                        onLikeChange={handleLikeChange}
                        friendIds={new Set()}
                      />
                    ))}
                  </View>
                )}
              </View>
            </View>
          </ScrollView>
        )}

        {/* Post Detail Modal */}
        <PostDetail 
          postId={selectedPostId}
          visible={showPostDetail}
          onClose={() => {
            setShowPostDetail(false);
            setSelectedPostId(null);
          }}
        />
        {/* Report menu (bottom sheet) */}
        <Modal
          visible={reportMenuVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setReportMenuVisible(false)}
        >
          <TouchableOpacity style={styles.sheetOverlay} activeOpacity={1} onPress={() => setReportMenuVisible(false)}>
            <View style={styles.sheetContainer}>
              <View style={styles.sheetHandle} />
              <TouchableOpacity
                style={styles.sheetOption}
                onPress={async () => {
                  setReportMenuVisible(false);
                  await new Promise(r => setTimeout(r, 120));
                  setReportModalVisible(true);
                }}
              >
                <MaterialCommunityIcons name="flag-outline" size={20} color="#ef4444" />
                <Text style={styles.sheetOptionDeleteText}>Report profile</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.sheetOption} onPress={() => setReportMenuVisible(false)}>
                <Text style={styles.sheetOptionText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

        {/* Report modal (bottom sheet) */}
        <Modal
          visible={reportModalVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setReportModalVisible(false)}
        >
          <TouchableOpacity style={styles.sheetOverlay} activeOpacity={1} onPress={() => setReportModalVisible(false)}>
            <View style={styles.reportContainer}>
              <View style={styles.sheetHandle} />
              <Text style={styles.reportTitle}>Report profile</Text>
              {[
                'Spam',
                'Harassment or bullying',
                'Hate speech',
                'Sexual content involving minors',
                'Graphic violence',
                'False information',
                'Illegal activity',
                'Impersonation / Deepfake',
                'Other',
              ].map((reason) => (
                <TouchableOpacity
                  key={reason}
                  style={styles.reasonItem}
                  onPress={() => setReportReason(reason)}
                  activeOpacity={0.8}
                >
                  <MaterialCommunityIcons
                    name={reportReason === reason ? 'radiobox-marked' : 'radiobox-blank'}
                    size={20}
                    color={reportReason === reason ? '#6D28D9' : '#666'}
                  />
                  <Text style={styles.reasonText}>{reason}</Text>
                </TouchableOpacity>
              ))}
              <TextInput
                style={styles.reportTextarea}
                placeholder="Add details..."
                placeholderTextColor="#666"
                value={reportDetails}
                onChangeText={setReportDetails}
                multiline
                maxLength={400}
              />
              <View style={styles.reportActions}>
                <TouchableOpacity style={[styles.reportBtn, styles.reportCancel]} onPress={() => setReportModalVisible(false)}>
                  <Text style={styles.reportCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.reportBtn, styles.reportSubmit, !reportReason && { opacity: 0.5 }]}
                  onPress={async () => {
                    if (!reportReason) return;
                    if (reportReason.toLowerCase() === 'other' && !reportDetails.trim()) {
                      Alert.alert('Details required', 'Please provide details for Other.');
                      return;
                    }
                    try {
                      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      const resp = await reportService.submitReport(reportReason, reportDetails.trim());
                      if (!resp.success) throw new Error(resp.error || 'Failed to submit');
                      Alert.alert('Thanks', 'Your report has been submitted.');
                      setReportModalVisible(false);
                      setReportReason('');
                      setReportDetails('');
                    } catch (e: any) {
                      Alert.alert('Error', e?.message || 'Failed to submit report');
                    }
                  }}
                >
                  <Text style={styles.reportSubmitText}>Submit</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableOpacity>
        </Modal>

      </View>
  );

  if (renderAsScreen) {
    return body;
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
      onDismiss={onDismiss}
    >
      {body}

      {/* Report menu (bottom sheet) */}
      <Modal
        visible={reportMenuVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setReportMenuVisible(false)}
      >
        <TouchableOpacity style={styles.sheetOverlay} activeOpacity={1} onPress={() => setReportMenuVisible(false)}>
          <View style={styles.sheetContainer}>
            <View style={styles.sheetHandle} />
            <TouchableOpacity
              style={styles.sheetOption}
              onPress={async () => {
                try { console.log('[DEBUG][UserProfile] Report profile menu item pressed!') } catch {}; Alert.alert('[DEBUG]', 'Report profile menu item pressed!');
                setReportMenuVisible(false);
                await new Promise(r => setTimeout(r, 120));
                setReportModalVisible(true);
                try { console.log('[DEBUG][UserProfile] Report modal should now be visible') } catch {}
              }}
            >
              <MaterialCommunityIcons name="flag-outline" size={20} color="#ef4444" />
              <Text style={styles.sheetOptionDeleteText}>Report profile</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.sheetOption} onPress={() => setReportMenuVisible(false)}>
              <Text style={styles.sheetOptionText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Report modal (bottom sheet) */}
      <Modal
        visible={reportModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setReportModalVisible(false)}
      >
        <TouchableOpacity style={styles.sheetOverlay} activeOpacity={1} onPress={() => setReportModalVisible(false)}>
          <View style={styles.reportContainer}>
            <View style={styles.sheetHandle} />
            <Text style={styles.reportTitle}>Report profile</Text>
            {[
              'Spam',
              'Harassment or bullying',
              'Hate speech',
              'Sexual content involving minors',
              'Graphic violence',
              'False information',
              'Illegal activity',
              'Impersonation / Deepfake',
              'Other',
            ].map((reason) => (
              <TouchableOpacity
                key={reason}
                style={styles.reasonItem}
                onPress={() => setReportReason(reason)}
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons
                  name={reportReason === reason ? 'radiobox-marked' : 'radiobox-blank'}
                  size={20}
                  color={reportReason === reason ? '#6D28D9' : '#666'}
                />
                <Text style={styles.reasonText}>{reason}</Text>
              </TouchableOpacity>
            ))}
            <TextInput
              style={styles.reportTextarea}
              placeholder={reportReason.toLowerCase() === 'other' ? 'Add details' : 'Add details (optional)'}
              placeholderTextColor="#666"
              value={reportDetails}
              onChangeText={setReportDetails}
              multiline
              maxLength={400}
            />
            <View style={styles.reportActions}>
              <TouchableOpacity style={[styles.reportBtn, styles.reportCancel]} onPress={() => setReportModalVisible(false)}>
                <Text style={styles.reportCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.reportBtn, styles.reportSubmit, !reportReason && { opacity: 0.5 }]}
                onPress={async () => {
                  if (!reportReason) return;
                  if (reportReason.toLowerCase() === 'other' && !reportDetails.trim()) {
                    Alert.alert('Details required', 'Please provide details for Other.');
                    return;
                  }
                  try {
                    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    const resp = await reportService.submitReport(reportReason, reportDetails.trim());
                    if (!resp.success) throw new Error(resp.error || 'Failed to submit');
                    Alert.alert('Thanks', 'Your report has been submitted.');
                  } catch (e: any) {
                    Alert.alert('Error', e?.message || 'Failed to submit report');
                  } finally {
                    setReportModalVisible(false);
                    setReportReason('');
                    setReportDetails('');
                  }
                }}
                disabled={!reportReason}
              >
                <Text style={styles.reportSubmitText}>Submit</Text>
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
      </Modal>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 50,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  headerRight: {
    width: 40,
  },
  menuButton: {
    padding: 6,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#666',
    fontSize: 16,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingTop: 20,
    paddingBottom: 20,
    backgroundColor: '#000'
  },
  innerContainer: {
    width: '100%',
    alignItems: 'center',
  },
  profilePictureContainer: {
    position: 'relative',
    marginBottom: 20,
  },
  profilePicture: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 60,
  },
  userInfoSection: {
    alignItems: 'center',
    marginBottom: 30,
  },
  userName: {
    fontSize: 24,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 5,
  },
  userEmail: {
    fontSize: 16,
    color: '#9ca3af',
  },
  statsSection: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    borderRadius: 999,
    paddingVertical: 12,
    paddingHorizontal: 30,
    marginBottom: 30,
    width: '90%',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#6D28D9',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 14,
    color: '#9ca3af',
  },
  statDivider: {
    width: 1,
    backgroundColor: '#444',
    marginHorizontal: 10,
  },
  addFriendButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6D28D9',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    marginBottom: 30,
  },
  messageFriendButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6D28D9',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    marginBottom: 30,
  },
  requestSentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#333',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: '#555',
  },
  friendButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  postsSection: {
    width: '100%',
    paddingHorizontal: 0,
    marginTop: 0,
  },
  postsSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  postsSectionTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#fff',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    color: '#666',
    fontSize: 18,
    fontWeight: '500',
    marginTop: 16,
  },
  emptySubtext: {
    color: '#444',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  postsGrid: {},
  postCard: {},
  postImage: {},
  postTextOnly: {},
  postOverlay: {},
  postStats: {},
  postStat: {},
  postStatText: {},
  multiMediaIndicator: {},
  multiMediaText: {},
  // New styles for report menu
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#111',
    paddingTop: 8,
    paddingBottom: 20,
    paddingHorizontal: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#333',
    marginBottom: 8,
  },
  sheetOption: {
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  sheetOptionDeleteText: {
    color: '#ef4444',
    fontSize: 16,
    marginLeft: 10,
    fontWeight: '600',
  },
  sheetOptionText: {
    color: '#fff',
    fontSize: 16,
  },
  reportContainer: {
    backgroundColor: '#111',
    paddingTop: 8,
    paddingBottom: 20,
    paddingHorizontal: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  reportTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 10,
    textAlign: 'center',
  },
  reasonItem: {
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  reasonText: {
    color: '#ddd',
    fontSize: 14,
    marginLeft: 10,
  },
  reportTextarea: {
    marginTop: 12,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#fff',
    minHeight: 90,
    textAlignVertical: 'top',
  },
  reportActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 12,
  },
  reportBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  reportCancel: {
    backgroundColor: '#111',
    borderColor: '#333',
  },
  reportCancelText: {
    color: '#ccc',
    fontSize: 14,
    fontWeight: '600',
  },
  reportSubmit: {
    backgroundColor: '#6D28D9',
    borderColor: '#6D28D9',
  },
  reportSubmitText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
});