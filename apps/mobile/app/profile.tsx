import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import chatService from './services/chatService';
import friendService, { User } from './services/friendService';
import followService from './services/followService';
import { getPosts } from './services/postService';
import PostItem from './components/feed/PostItem';
import PostDetail from './components/profile/PostDetail';

export default function ProfilePage() {
  const router = useRouter();
  const { userId, username, name } = useLocalSearchParams();
  const [loading, setLoading] = useState(false);
  const [friendshipStatus, setFriendshipStatus] = useState<
    'none' | 'friends' | 'request_sent' | 'request_received' |
    'following' | 'mutual' | 'requested' | 'requested_from'
  >('none');
  const [mutualFriends, setMutualFriends] = useState<User[]>([]);
  const [mutualFriendsCount, setMutualFriendsCount] = useState(0);
  const [totalFriendsCount, setTotalFriendsCount] = useState(0);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [posts, setPosts] = useState<any[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [showPostDetail, setShowPostDetail] = useState(false);

  useEffect(() => {
    if (userId && typeof userId === 'string') {
      loadProfileData();
    }
  }, [userId]);

  const loadProfileData = async () => {
    if (!userId || typeof userId !== 'string') return;
    
    try {
      // Load friendship status
      const status = await friendService.getFriendshipStatus(userId);
      setFriendshipStatus(status);

      // Load mutual friends
      const mutualData = await friendService.getMutualFriends(userId);
      setMutualFriends(mutualData.mutualFriends);
      setMutualFriendsCount(mutualData.mutualCount);
      setTotalFriendsCount(mutualData.totalFriendCount);

      // Load follow counts
      try {
        const counts = await followService.getCounts(userId);
        setFollowersCount(counts.followers);
        setFollowingCount(counts.following);
      } catch (e) {
        setFollowersCount(0);
        setFollowingCount(0);
      }

      // Load user's posts
      setPostsLoading(true);
      const postsResponse = await getPosts(1, 20, userId);
      if (postsResponse.success && postsResponse.posts) {
        setPosts(postsResponse.posts);
      } else {
        setPosts([]);
      }
      setPostsLoading(false);
    } catch (error) {
      console.error('Error loading profile data:', error);
      setPostsLoading(false);
    }
  };

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleSendMessage = async () => {
    if (!userId || typeof userId !== 'string') return;
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLoading(true);
    
    try {
      // Create or get conversation
      const conversation = await chatService.createOrGetConversation(userId);
      
      // Navigate to chat
      router.push(`/chat-conversation?id=${conversation._id}&name=${encodeURIComponent(name as string || 'Chat')}`);
    } catch (error) {
      console.error('Error creating conversation:', error);
      Alert.alert('Error', 'Failed to start conversation');
    } finally {
      setLoading(false);
    }
  };

  const handlePostPress = (postId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedPostId(postId);
    setShowPostDetail(true);
  };

  const handleLikeChange = (postId: string, isLiked: boolean, likeCount: number) => {
    setPosts(prev => prev.map(p => p._id === postId ? { ...p, isLikedByCurrentUser: isLiked, likeCount } : p));
  };

  const handleFriendsPress = () => {
    console.log('Friends count pressed!', { userId, name }); // Debug log
    if (!userId || typeof userId !== 'string' || !name) {
      console.log('Missing required data:', { userId, name });
      return;
    }
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/user-friends?userId=${encodeURIComponent(userId)}&userName=${encodeURIComponent(name as string)}`);
  };

  const handleRemoveFriend = async () => {
    if (!userId || typeof userId !== 'string') return;
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    Alert.alert(
      'Remove Friend',
      `Are you sure you want to remove ${name} from your friends?`,
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await friendService.removeFriend(userId);
              setFriendshipStatus('none');
              Alert.alert('Friend Removed', `${name} has been removed from your friends list.`);
            } catch (error) {
              console.error('Error removing friend:', error);
              Alert.alert('Error', 'Failed to remove friend');
            }
          }
        }
      ]
    );
  };

  const handleAddFriend = async () => {
    if (!userId || typeof userId !== 'string') return;
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    try {
      const resp = await followService.followUser(userId);
      if (resp.status === 'following') {
        setFriendshipStatus('following');
      } else {
        setFriendshipStatus('requested');
      }
      Alert.alert(resp.status === 'following' ? 'Following' : 'Follow Request Sent',
        resp.status === 'following' ? `You are now following ${name}` : `Follow request sent to ${name}`);
    } catch (error) {
      console.error('Error sending friend request:', error);
      Alert.alert('Error', 'Failed to follow');
    }
  };

  const renderFriendActionButton = () => {
    switch (friendshipStatus) {
      case 'friends':
      case 'mutual':
        return (
          <TouchableOpacity style={styles.removeButton} onPress={handleRemoveFriend}>
            <MaterialCommunityIcons name="account-minus" size={20} color="#ef4444" />
            <Text style={styles.removeButtonText}>Remove Friend</Text>
          </TouchableOpacity>
        );
      case 'request_sent':
      case 'requested':
        return (
          <View style={styles.pendingButton}>
            <MaterialCommunityIcons name="clock-outline" size={20} color="#9ca3af" />
            <Text style={styles.pendingButtonText}>Follow requested</Text>
          </View>
        );
      case 'request_received':
      case 'requested_from':
        return (
          <TouchableOpacity 
            style={styles.respondButton} 
            onPress={() => router.push('/friend-requests')}
          >
            <MaterialCommunityIcons name="account-clock" size={20} color="#fff" />
            <Text style={styles.respondButtonText}>Approve in requests</Text>
          </TouchableOpacity>
        );
      case 'following':
        return (
          <View style={styles.pendingButton}>
            <MaterialCommunityIcons name="check" size={20} color="#9ca3af" />
            <Text style={styles.pendingButtonText}>Following</Text>
          </View>
        );
      default:
        return (
          <TouchableOpacity style={styles.addButton} onPress={handleAddFriend}>
            <MaterialCommunityIcons name="account-plus" size={20} color="#10b981" />
            <Text style={styles.addButtonText}>Follow</Text>
          </TouchableOpacity>
        );
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#6D28D9" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile Info */}
        <View style={styles.profileSection}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <MaterialCommunityIcons name="account" size={80} color="#6D28D9" />
            </View>
            <View style={styles.onlineIndicator} />
          </View>
          
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.username}>@{username}</Text>
          
          {/* Stats: Followers, Following, Friends */}
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{followersCount}</Text>
              <Text style={styles.statLabel}>Followers</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{followingCount}</Text>
              <Text style={styles.statLabel}>Following</Text>
            </View>
            <TouchableOpacity 
              style={styles.clickableStatItem} 
              onPress={handleFriendsPress}
              activeOpacity={0.7}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPressIn={() => console.log('Touch detected!')}
            >
              <Text style={styles.statNumber}>{totalFriendsCount}</Text>
              <Text style={[styles.statLabel, styles.clickableStatLabel]}>Friends</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionSection}>
          <TouchableOpacity 
            style={styles.messageButton} 
            onPress={handleSendMessage}
            disabled={loading}
          >
            <MaterialCommunityIcons name="message" size={20} color="#fff" />
            <Text style={styles.messageButtonText}>
              {loading ? 'Loading...' : 'Message'}
            </Text>
          </TouchableOpacity>

          {renderFriendActionButton()}
        </View>

        {/* About Section */}
        <View style={styles.aboutSection}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.aboutItem}>
            <MaterialCommunityIcons name="map-marker" size={20} color="#9ca3af" />
            <Text style={styles.aboutText}>Lives in San Francisco, CA</Text>
          </View>
          <View style={styles.aboutItem}>
            <MaterialCommunityIcons name="calendar" size={20} color="#9ca3af" />
            <Text style={styles.aboutText}>Joined December 2024</Text>
          </View>
          <View style={styles.aboutItem}>
            <MaterialCommunityIcons name="heart" size={20} color="#9ca3af" />
            <Text style={styles.aboutText}>Loves photography and hiking</Text>
          </View>
        </View>

        {/* Mutual Friends */}
        {mutualFriendsCount > 0 && (
          <View style={styles.mutualSection}>
            <Text style={styles.sectionTitle}>Mutual Friends</Text>
            <View style={styles.mutualFriends}>
              {mutualFriends.slice(0, 6).map((friend) => (
                <TouchableOpacity
                  key={friend.id}
                  style={styles.mutualFriend}
                  onPress={() => router.push(`/profile/${friend.id}`)}
                >
                  <View style={styles.mutualAvatar}>
                    <MaterialCommunityIcons name="account" size={24} color="#6D28D9" />
                  </View>
                  <Text style={styles.mutualName}>{friend.name.split(' ')[0]}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.mutualCount}>
              {mutualFriendsCount} mutual friend{mutualFriendsCount !== 1 ? 's' : ''}
            </Text>
          </View>
        )}

        {/* Posts Section */}
        <View style={styles.postsSection}>
          <Text style={styles.sectionTitle}>Posts</Text>
          {postsLoading ? (
            <Text style={styles.loadingPostsText}>Loading posts...</Text>
          ) : posts.length === 0 ? (
            <View style={styles.emptyPostsContainer}>
              <MaterialCommunityIcons name="post-outline" size={48} color="#666" />
              <Text style={styles.emptyPostsText}>No posts yet</Text>
            </View>
          ) : (
            <View style={styles.postsList}>
              {posts.map(post => (
                <PostItem
                  key={post._id}
                  post={post}
                  onPostPress={handlePostPress}
                  onUserPress={() => {}}
                  onLikeChange={handleLikeChange}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Post Detail Modal */}
      <PostDetail
        postId={selectedPostId}
        visible={showPostDetail}
        onClose={() => {
          setShowPostDetail(false);
          setSelectedPostId(null);
        }}
      />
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
    borderBottomWidth: 1,
    borderBottomColor: '#333',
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
  content: {
    flex: 1,
  },
  profileSection: {
    alignItems: 'center',
    paddingVertical: 30,
    paddingHorizontal: 20,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 20,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#10b981',
    borderWidth: 4,
    borderColor: '#000',
  },
  name: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  username: {
    fontSize: 18,
    color: '#9ca3af',
    marginBottom: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: 40,
  },
  statItem: {
    alignItems: 'center',
  },
  clickableStatItem: {
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    minWidth: 60,
  },
  clickableStatLabel: {
    color: '#6D28D9',
    textDecorationLine: 'underline',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
  },
  statLabel: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 4,
  },
  actionSection: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 30,
  },
  messageButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6D28D9',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  messageButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  removeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#333',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ef4444',
    gap: 8,
  },
  removeButtonText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '600',
  },
  addButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#333',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#10b981',
    gap: 8,
  },
  addButtonText: {
    color: '#10b981',
    fontSize: 16,
    fontWeight: '600',
  },
  aboutSection: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 16,
  },
  aboutItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  aboutText: {
    fontSize: 16,
    color: '#9ca3af',
  },
  mutualSection: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  mutualFriends: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  mutualFriend: {
    alignItems: 'center',
  },
  mutualAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  mutualName: {
    fontSize: 12,
    color: '#9ca3af',
    textAlign: 'center',
  },
  mutualCount: {
    fontSize: 14,
    color: '#6D28D9',
    fontWeight: '500',
  },
  postsSection: {
    paddingHorizontal: 0,
    paddingTop: 10,
    paddingBottom: 20,
  },
  loadingPostsText: {
    color: '#9ca3af',
    paddingHorizontal: 20,
  },
  emptyPostsContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  emptyPostsText: {
    color: '#666',
    fontSize: 16,
    marginTop: 8,
  },
  postsList: {
  },
  pendingButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#333',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#9ca3af',
    gap: 8,
  },
  pendingButtonText: {
    color: '#9ca3af',
    fontSize: 16,
    fontWeight: '600',
  },
  respondButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#6D28D9',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  respondButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});