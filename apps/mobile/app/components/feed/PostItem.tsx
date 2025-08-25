import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Alert
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/authContext';
import feedService, { Post } from '../../services/feedService';
import bookmarkService from '../../services/bookmarkService';
import * as Haptics from 'expo-haptics';
import PollDisplay, { PollData } from '../post/PollDisplay';
import { usePolls } from '../../contexts/pollContext';

interface PostItemProps {
  post: Post;
  onPostPress?: (postId: string) => void;
  onUserPress?: (userId: string) => void;
  onLikeChange?: (postId: string, isLiked: boolean, likeCount: number) => void;
  friendIds?: Set<string>;
}

export default function PostItem({ 
  post, 
  onPostPress, 
  onUserPress,
  onLikeChange,
  friendIds = new Set()
}: PostItemProps) {
  const { user } = useAuth();
  const { getPoll, setPoll } = usePolls();
  const [isLiked, setIsLiked] = useState(post.isLikedByCurrentUser || false);
  const [likeCount, setLikeCount] = useState(post.likeCount || 0);
  const [isLiking, setIsLiking] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(post.isBookmarkedByCurrentUser || false);
  const [isBookmarking, setIsBookmarking] = useState(false);

  // Check if the post author is a friend
  const isAuthorFriend = friendIds.has(post.user?.id || post.userId);

  // Extract and track optional poll data if present on the post payload
  const initialPoll: PollData | undefined = (post as any)?.poll as PollData | undefined;
  const [pollData, setPollData] = useState<PollData | undefined>(getPoll(post._id) || initialPoll);

  // Keep context and local state in sync
  React.useEffect(() => {
    if (pollData) setPoll(post._id, pollData);
  }, [post._id, pollData]);

  // Pull in updates from context (e.g., votes made in PostDetail)
  React.useEffect(() => {
    const latest = getPoll(post._id);
    if (latest && latest !== pollData) {
      setPollData(latest);
    }
  }, [getPoll, post._id]);

  // Helper function to check if post has a valid poll
  const hasValidPoll = () => {
    return !!(
      pollData &&
      typeof pollData === 'object' &&
      pollData.question &&
      pollData.question.trim().length > 0 &&
      Array.isArray(pollData.options) &&
      pollData.options.length >= 2
    );
  };

  const handleLike = async () => {
    if (!user || isLiking) return;

    try {
      setIsLiking(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      
      // Optimistic update
      const newIsLiked = !isLiked;
      const newLikeCount = isLiked ? likeCount - 1 : likeCount + 1;
      setIsLiked(newIsLiked);
      setLikeCount(newLikeCount);
      
      const response = await feedService.toggleLike(post._id);
      if (response.success) {
        setIsLiked(response.isLiked);
        setLikeCount(response.likeCount);
        onLikeChange?.(post._id, response.isLiked, response.likeCount);
      } else {
        // Revert optimistic update on failure
        setIsLiked(!newIsLiked);
        setLikeCount(newIsLiked ? likeCount - 1 : likeCount + 1);
        Alert.alert('Error', 'Failed to toggle like');
      }
    } catch (error) {
      // Revert optimistic update on failure
      setIsLiked(!isLiked);
      setLikeCount(isLiked ? likeCount - 1 : likeCount + 1);
      console.error('Error toggling like:', error);
    } finally {
      setIsLiking(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffHours < 1) {
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      return `${diffMinutes}m`;
    } else if (diffHours < 24) {
      return `${diffHours}h`;
    } else if (diffDays < 7) {
      return `${diffDays}d`;
    } else {
      return date.toLocaleDateString();
    }
  };

  const handleBookmark = async () => {
    if (!user || isBookmarking) return;

    try {
      setIsBookmarking(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      
      // Optimistic update
      const newIsBookmarked = !isBookmarked;
      setIsBookmarked(newIsBookmarked);
      
      const response = await bookmarkService.toggleBookmark(post._id);
      if (response.success) {
        setIsBookmarked(response.isBookmarked || false);
      } else {
        // Revert optimistic update on failure
        setIsBookmarked(!newIsBookmarked);
        Alert.alert('Error', 'Failed to toggle bookmark');
      }
    } catch (error) {
      // Revert optimistic update on failure
      setIsBookmarked(!isBookmarked);
      console.error('Error toggling bookmark:', error);
    } finally {
      setIsBookmarking(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* User Info (above card) */}
      <View style={styles.userSection}>
        <TouchableOpacity 
          style={styles.userInfo}
          onPress={() => onUserPress?.(post.userId)}
          activeOpacity={0.7}
        >
          <View style={styles.profilePicture}>
            {(() => {
              const isCurrentUsersPost = post.user?.id && user?.id && post.user.id === user.id;
              const avatarUrl = (isCurrentUsersPost && user?.image) ? user.image : (post.user?.image || undefined);
              return avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={styles.profileImage} />
              ) : (
                <MaterialCommunityIcons name="account" size={32} color="#6D28D9" />
              );
            })()}
          </View>
          <View style={styles.userDetails}>
            <View style={styles.userNameRow}>
              <Text style={styles.userName}>{post.user.name}</Text>
              {isAuthorFriend && (
                <Text style={styles.friendsIndicator}>friends</Text>
              )}
            </View>
            <Text style={styles.userHandle}>
              {post.user.username ? `@${post.user.username}` : 'User'} • {formatDate(post.createdAt)}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Post Card */}
      <TouchableOpacity style={styles.postCard} activeOpacity={0.7} onPress={() => onPostPress?.(post._id)}>
        {/* Post Content */}
        <View style={styles.contentIndented}>
          {post.text && (
            <Text style={styles.postText}>
              {post.text}
              {post.updatedAt && post.updatedAt !== post.createdAt && (
                <Text style={styles.postEdited}> · edited</Text>
              )}
            </Text>
          )}

          {/* Poll Display */}
          {hasValidPoll() && pollData && (
            <PollDisplay
              postId={post._id}
              poll={pollData}
              onPollUpdate={(updatedPoll) => {
                setPollData(updatedPoll);
              }}
            />
          )}

          {/* Post Media */}
          {post.mediaUrls && post.mediaUrls.length > 0 && (
            post.mediaUrls.length === 1 ? (
              <View style={styles.mediaFullBleed}>
                <Image
                  source={{ uri: post.mediaUrls[0] }}
                  style={styles.mediaImageSingle}
                  resizeMode="cover"
                />
              </View>
            ) : (
              <View style={styles.mediaFullBleed}>
                <ScrollView horizontal style={styles.mediaContainer} showsHorizontalScrollIndicator={false}>
                  {post.mediaUrls.map((url, index) => (
                    <Image 
                      key={index}
                      source={{ uri: url }} 
                      style={[styles.mediaImage, index === post.mediaUrls.length - 1 && styles.mediaImageLast]}
                      resizeMode="cover"
                    />
                  ))}
                </ScrollView>
              </View>
            )
          )}
        </View>

        {/* Actions */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={handleLike}
            disabled={isLiking}
          >
            <MaterialCommunityIcons 
              name={isLiked ? "heart" : "heart-outline"} 
              size={20} 
              color={isLiked ? "#ef4444" : "#666"} 
            />
            <Text style={[styles.actionText, isLiked && styles.likedText]}>
              {likeCount}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => onPostPress?.(post._id)}
          >
            <View style={styles.iconCircle}>
              <MaterialCommunityIcons name="comment-outline" size={16} color="#ccc" />
            </View>
            <Text style={styles.actionText}>{post.commentCount || 0}</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionButton}
            onPress={handleBookmark}
            disabled={isBookmarking}
          >
            <MaterialCommunityIcons 
              name={isBookmarked ? "bookmark" : "bookmark-outline"} 
              size={20} 
              color={isBookmarked ? "#6D28D9" : "#666"} 
            />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 8,
  },
  postCard: {
    backgroundColor: 'transparent',
    borderRadius: 12,
    padding: 0,
  },
  userSection: {
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profilePicture: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    overflow: 'hidden',
  },
  profileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
  },
  userDetails: {
    flex: 1,
  },
  userNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  userName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  friendsIndicator: {
    color: '#6D28D9',
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 6,
  },
  userHandle: {
    color: '#666',
    fontSize: 14,
  },
  postText: {
    color: '#fff',
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 6,
  },
  postEdited: {
    color: '#666',
    fontSize: 12,
  },
  mediaContainer: {
    marginBottom: 6,
  },
  mediaFullBleed: {
    marginHorizontal: 0,
  },
  mediaImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginRight: 8,
  },
  mediaImageLast: {
    marginRight: 0,
  },
  mediaImageSingle: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    marginBottom: 6,
  },
  actionsContainer: {
    flexDirection: 'row',
    paddingTop: 6,
  },
  contentIndented: {
    marginLeft: 0,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
    paddingVertical: 4,
  },
  iconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionText: {
    color: '#666',
    fontSize: 14,
    marginLeft: 6,
    fontWeight: '500',
  },
  likedText: {
    color: '#ef4444',
  },
});