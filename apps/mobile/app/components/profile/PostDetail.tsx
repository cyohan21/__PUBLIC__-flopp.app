import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  Alert,
  RefreshControl,
  Modal
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
// Removed friend/message UI and associated services to match feed styling
import { useAuth } from '../../contexts/authContext';
import { getPostById, toggleLike, addComment, updateComment, deleteComment, deletePost, updatePostText } from '../../services/postService';
import bookmarkService from '../../services/bookmarkService';
import * as Haptics from 'expo-haptics';
import reportService from '../../services/reportService';
import friendService, { SearchUser, Friend } from '../../services/friendService';
import UserProfile from './UserProfile';
import PollDisplay from '../post/PollDisplay';
import { usePolls } from '../../contexts/pollContext';

interface Comment {
  _id: string;
  userId: string;
  text: string;
  createdAt: string;
  updatedAt?: string;
  user?: {
    id: string;
    name: string;
    username?: string;
  };
}

interface PollOption {
  id: string;
  text: string;
  voteCount: number;
  percentage: number;
  hasUserVoted: boolean;
}

interface PollData {
  question: string;
  options: PollOption[];
  totalVotes: number;
  allowMultipleVotes: boolean;
  expiresAt?: string;
  hasExpired: boolean;
}

interface Post {
  _id: string;
  userId: string;
  text: string;
  mediaUrls: string[];
  poll?: PollData; // Optional poll data
  createdAt: string;
  updatedAt?: string;
  likeCount: number;
  commentCount: number;
  comments: Comment[];
  likes: string[];
  user?: {
    id: string;
    name: string;
    username?: string;
  };
  isLikedByCurrentUser?: boolean;
  isBookmarkedByCurrentUser?: boolean;
}

interface PostDetailProps {
  postId: string | null;
  visible: boolean;
  onClose: () => void;
}

export default function PostDetail({ postId, visible, onClose }: PostDetailProps) {
  const { user } = useAuth();
  const router = useRouter();
  const { getPoll, setPoll } = usePolls();
  
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isBookmarking, setIsBookmarking] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [deletingPost, setDeletingPost] = useState(false);
  const [reportMenuVisible, setReportMenuVisible] = useState(false);
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [reportReason, setReportReason] = useState<string>('');
  const [reportDetails, setReportDetails] = useState<string>('');
  const [menuVisible, setMenuVisible] = useState(false);
  const [editPostVisible, setEditPostVisible] = useState(false);
  const [editPostText, setEditPostText] = useState('');
  const [originalPostText, setOriginalPostText] = useState('');
  // Friend actions removed on detail screen
  const [commentMentionQuery, setCommentMentionQuery] = useState('');
  const [commentMentionStartIndex, setCommentMentionStartIndex] = useState<number | null>(null);
  const [commentMentionResults, setCommentMentionResults] = useState<SearchUser[]>([]);
  const [commentMentionLoading, setCommentMentionLoading] = useState(false);
  const [showMentionSheet, setShowMentionSheet] = useState(false);
  const [addCommentHeight, setAddCommentHeight] = useState(0);
  const [addCommentY, setAddCommentY] = useState(0);
  const commentMentionDebounceRef = React.useRef<any>(null);
  const friendsCacheRef = React.useRef<SearchUser[] | null>(null);
  const [showUserProfile, setShowUserProfile] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const fetchPost = async () => {
    if (!postId) return;
    
    try {
      setLoading(true);
      const response = await getPostById(postId);
      if (response.success && response.post) {
        // Prefer global poll state to ensure consistency with feed/profile
        const existingPoll = getPoll(response.post._id);
        const postObj = existingPoll ? { ...response.post, poll: existingPoll } : response.post;
        setPost(postObj as any);
        setIsLiked(response.post.isLikedByCurrentUser || false);
        setLikeCount(response.post.likeCount || 0);
        setIsBookmarked(response.post.isBookmarkedByCurrentUser || false);
      } else {
        Alert.alert('Error', 'Post not found');
        onClose();
      }
    } catch (error) {
      console.error('Error fetching post:', error);
      Alert.alert('Error', 'Failed to load post');
      onClose();
    } finally {
      setLoading(false);
    }
  };

  // Friend actions removed on detail screen

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchPost();
    setRefreshing(false);
  };

  const handleLike = async () => {
    if (!post || !user) return;

    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      
      // Optimistic update
      const newIsLiked = !isLiked;
      const newLikeCount = isLiked ? likeCount - 1 : likeCount + 1;
      setIsLiked(newIsLiked);
      setLikeCount(newLikeCount);
      
      const response = await toggleLike(post._id);
      if (response.success) {
        setIsLiked(response.isLiked || false);
        setLikeCount(response.likeCount || 0);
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
    }
  };

  const handleBookmark = async () => {
    if (!post || !user || isBookmarking) return;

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

  const handleAddComment = async () => {
    if (!post || !user || !commentText.trim()) return;

    try {
      setSubmittingComment(true);
      const response = await addComment(post._id, commentText.trim());
      
      if (response.success && response.comment) {
        // Add new comment to the post
        setPost(prev => prev ? {
          ...prev,
          comments: [...prev.comments, response.comment],
          commentCount: prev.commentCount + 1
        } : null);
        setCommentText('');
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } else {
        Alert.alert('Error', 'Failed to add comment');
      }
    } catch (error) {
      console.error('Error adding comment:', error);
      Alert.alert('Error', 'Failed to add comment');
    } finally {
      setSubmittingComment(false);
    }
  };

  // Build contextual mention candidates: author + commenters
  const getContextMentionUsers = (): SearchUser[] => {
    if (!post) return [];
    const list: SearchUser[] = [];
    if (post.user?.id && post.user?.username) {
      list.push({
        id: post.user.id,
        name: post.user.name || 'User',
        username: post.user.username,
        image: undefined,
        createdAt: '',
        friendshipStatus: 'none',
        mutualFriendsCount: 0,
      } as SearchUser);
    }
    (post.comments || []).forEach((c) => {
      if (c.user?.id && c.user?.username) {
        list.push({
          id: c.user.id,
          name: c.user.name || 'User',
          username: c.user.username,
          image: undefined,
          createdAt: '',
          friendshipStatus: 'none',
          mutualFriendsCount: 0,
        } as SearchUser);
      }
    });
    const seen = new Set<string>();
    const deduped: SearchUser[] = [];
    for (const u of list) {
      if (!seen.has(u.id)) { seen.add(u.id); deduped.push(u); }
    }
    return deduped;
  };

  const handleCommentTextChange = (text: string) => {
    setCommentText(text);
    const lastAt = text.lastIndexOf('@');
    const lastSpace = Math.max(text.lastIndexOf(' '), text.lastIndexOf('\n'));
    const isToken = lastAt > -1 && lastAt >= lastSpace;
    const token = isToken ? text.substring(lastAt + 1) : '';
    if (isToken) {
      setCommentMentionStartIndex(lastAt);
      setCommentMentionQuery(token);
      setShowMentionSheet(true);
      // Immediately populate with context + friends if token is empty
      if (token.length === 0) {
        const context = getContextMentionUsers();
        if (friendsCacheRef.current && friendsCacheRef.current.length > 0) {
          const byId = new Map<string, SearchUser>();
          [...context, ...friendsCacheRef.current].forEach(u => { byId.set(u.id, u); });
          setCommentMentionResults(Array.from(byId.values()));
        } else {
          (async () => {
            try {
              setCommentMentionLoading(true);
              const friends = await friendService.getFriends();
              const mapped: SearchUser[] = (friends || []).map(f => ({
                id: f.id,
                name: f.name,
                username: f.username,
                image: f.image,
                createdAt: f.createdAt,
                friendshipStatus: 'friends',
                mutualFriendsCount: f.mutualFriendsCount,
              }));
              friendsCacheRef.current = mapped;
              const byId = new Map<string, SearchUser>();
              [...context, ...mapped].forEach(u => { byId.set(u.id, u); });
              setCommentMentionResults(Array.from(byId.values()));
            } catch (e) {
              setCommentMentionResults(context);
            } finally {
              setCommentMentionLoading(false);
            }
          })();
        }
      }
    } else {
      setCommentMentionStartIndex(null);
      setCommentMentionQuery('');
      setCommentMentionResults([]);
      setShowMentionSheet(false);
    }
  };

  React.useEffect(() => {
    const fetchSuggestions = async () => {
      try {
        setCommentMentionLoading(true);
        const q = commentMentionQuery.trim().toLowerCase();

        // Ensure friends cache is loaded once
        if (!friendsCacheRef.current) {
          try {
            const friends = await friendService.getFriends();
            friendsCacheRef.current = (friends || []).map(f => ({
              id: f.id,
              name: f.name,
              username: f.username,
              image: f.image,
              createdAt: f.createdAt,
              friendshipStatus: 'friends',
              mutualFriendsCount: f.mutualFriendsCount,
            }));
          } catch {
            friendsCacheRef.current = [];
          }
        }

        const base = friendsCacheRef.current || [];
        const context = getContextMentionUsers();
        const localPool = (() => {
          const byId = new Map<string, SearchUser>();
          [...context, ...base].forEach(u => { if (u?.id) byId.set(u.id, u); });
          return Array.from(byId.values());
        })();

        const localMatches = (() => {
          if (!q) return localPool;
          return localPool.filter(u => {
            const uname = (u.username || '').toLowerCase();
            const name = (u.name || '').toLowerCase();
            return uname.includes(q) || name.includes(q);
          }).sort((a, b) => {
            const au = (a.username || '').toLowerCase();
            const bu = (b.username || '').toLowerCase();
            const an = (a.name || '').toLowerCase();
            const bn = (b.name || '').toLowerCase();
            const aScore = au.startsWith(q) ? 4 : an.startsWith(q) ? 3 : au.includes(q) ? 2 : an.includes(q) ? 1 : 0;
            const bScore = bu.startsWith(q) ? 4 : bn.startsWith(q) ? 3 : bu.includes(q) ? 2 : bn.includes(q) ? 1 : 0;
            return bScore - aScore;
          });
        })();

        // For 2+ chars, try server search and merge with local
        let mergedResults = localMatches;
        if (q.length >= 2) {
          try {
            const remote = await friendService.searchUsers(q);
            const byId = new Map<string, SearchUser>();
            mergedResults.forEach(u => { if (u?.id) byId.set(u.id, u); });
            (remote || []).forEach(u => { if (u?.id) byId.set(u.id, u as SearchUser); });
            mergedResults = Array.from(byId.values());
          } catch {
            // ignore remote errors, keep local
          }
        }

        setCommentMentionResults(mergedResults);
      } catch (e) {
        // Do not blank out; keep previous list on error
      } finally {
        setCommentMentionLoading(false);
      }
    };

    if (commentMentionDebounceRef.current) clearTimeout(commentMentionDebounceRef.current);
    commentMentionDebounceRef.current = setTimeout(fetchSuggestions, 150);
    return () => commentMentionDebounceRef.current && clearTimeout(commentMentionDebounceRef.current);
  }, [commentMentionQuery]);

  const handleSelectCommentMention = (u: SearchUser) => {
    if (commentMentionStartIndex === null) return;
    const before = commentText.substring(0, commentMentionStartIndex);
    const after = commentText.substring(commentMentionStartIndex + 1 + commentMentionQuery.length);
    const insertion = `@${u.username} `;
    const next = `${before}${insertion}${after}`;
    setCommentText(next);
    setCommentMentionQuery('');
    setCommentMentionStartIndex(null);
    setCommentMentionResults([]);
    setShowMentionSheet(false);
  };

  const renderTextWithMentions = (text: string) => {
    const parts = text.split(/(@[a-zA-Z0-9_]+)/g);
    return parts.map((part, index) => {
      if (part.startsWith('@') && part.length > 1) {
        const username = part.substring(1);
        return (
          <Text
            key={`m-${index}`}
            style={{ color: '#6D28D9' }}
            onPress={() => {
              // Check if this is the current user's own mention
              if (user?.username === username) {
                // Navigate to their own profile
                onClose(); // Close the current modal first
                router.push('/profile');
              } else {
                // Show other user's profile in modal
                setSelectedUserId(username);
                setShowUserProfile(true);
              }
            }}
          >
            {part}
          </Text>
        );
      }
      return <Text key={`t-${index}`}>{part}</Text>;
    });
  };

  const renderCommentHighlight = (text: string) => {
    const parts = text.split(/(@[a-zA-Z0-9_]+)/g);
    return (
      <Text style={styles.commentHighlightText}>
        {parts.map((part, index) => {
          if (part.startsWith('@') && part.length > 1) {
            const username = part.substring(1);
            return (
              <Text 
                key={`hc-${index}`} 
                style={{ color: '#6D28D9' }}
                onPress={() => {
                  // Check if this is the current user's own mention
                  if (user?.username === username) {
                    // Navigate to their own profile
                    onClose(); // Close the current modal first
                    router.push('/profile');
                  } else {
                    // Show other user's profile in modal
                    setSelectedUserId(username);
                    setShowUserProfile(true);
                  }
                }}
              >
                {part}
              </Text>
            );
          }
          return (
            <Text key={`hc-${index}`} style={{ color: '#fff' }}>{part}</Text>
          );
        })}
      </Text>
    );
  };


  const canEditComment = (commentUserId: string) => {
    return !!user && commentUserId === user.id;
  };

  const canDeleteComment = (commentUserId: string) => {
    if (!user || !post) return false;
    return commentUserId === user.id || post.userId === user.id;
  };

  const handleCommentLongPress = (comment: Comment) => {
    if (!post) return;
    const allowEdit = canEditComment(comment.userId);
    const allowDelete = canDeleteComment(comment.userId);
    if (!allowEdit && !allowDelete) return;

    const buttons: { text: string; onPress?: () => void; style?: 'default' | 'cancel' | 'destructive' }[] = [];
    if (allowEdit) {
      buttons.push({
        text: 'Edit',
        onPress: () => {
          setEditingCommentId(comment._id);
          setEditingText(comment.text);
          setEditModalVisible(true);
        }
      });
    }
    if (allowDelete) {
      buttons.push({
        text: 'Delete',
        style: 'destructive',
        onPress: () => confirmDeleteComment(comment._id)
      });
    }
    buttons.push({ text: 'Cancel', style: 'cancel' });

    Alert.alert('Comment options', 'Choose an action', buttons);
  };

  const confirmDeleteComment = (commentId: string) => {
    Alert.alert(
      'Delete comment',
      'Are you sure you want to delete this comment?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => handleDeleteComment(commentId)
        }
      ]
    );
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      if (!post) return;
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const response = await deleteComment(post._id, commentId);
      if (response.success) {
        setPost(prev => prev ? {
          ...prev,
          comments: prev.comments.filter(c => c._id !== commentId),
          commentCount: typeof response.commentCount === 'number' ? response.commentCount : Math.max(0, prev.commentCount - 1)
        } : prev);
      } else {
        Alert.alert('Error', response.error || 'Failed to delete comment');
      }
    } catch (error) {
      console.error('Error deleting comment:', error);
      Alert.alert('Error', 'Failed to delete comment');
    }
  };

  const handleSaveEdit = async () => {
    if (!post || !editingCommentId) return;
    const trimmed = editingText.trim();
    if (!trimmed) {
      Alert.alert('Validation', 'Comment cannot be empty');
      return;
    }
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const response = await updateComment(post._id, editingCommentId, trimmed);
      if (response.success && response.comment) {
        setPost(prev => prev ? {
          ...prev,
          comments: prev.comments.map(c => 
            c._id === editingCommentId 
              ? { 
                  ...c, 
                  text: response.comment.text, 
                  updatedAt: response.comment.updatedAt
                }
              : c
          )
        } : prev);
        setEditModalVisible(false);
        setEditingCommentId(null);
        setEditingText('');
      } else {
        Alert.alert('Error', response.error || 'Failed to update comment');
      }
    } catch (error) {
      console.error('Error updating comment:', error);
      Alert.alert('Error', 'Failed to update comment');
    }
  };

  const canEditOrDeletePost = () => {
    return !!user && !!post && post.userId === user.id;
  };

  const openOwnerMenu = () => {
    if (!post || !canEditOrDeletePost()) return;
    setMenuVisible(true);
  };

  const handleDeletePost = async () => {
    if (!post) return;
    try {
      setDeletingPost(true);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      const resp = await deletePost(post._id);
      if (resp.success) {
        Alert.alert('Deleted', 'Your post has been deleted.');
        onClose();
      } else {
        Alert.alert('Error', resp.error || 'Failed to delete post');
      }
    } catch (error) {
      console.error('Error deleting post:', error);
      Alert.alert('Error', 'Failed to delete post');
    } finally {
      setDeletingPost(false);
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
      return `${diffMinutes}m ago`;
    } else if (diffHours < 24) {
      return `${diffHours}h ago`;
    } else if (diffDays < 7) {
      return `${diffDays}d ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  useEffect(() => {
    if (visible && postId) {
      fetchPost();
    }
  }, [visible, postId]);

  // Reset state when modal closes
  useEffect(() => {
    if (!visible) {
      setPost(null);
      setLoading(true);
      setCommentText('');
      setSubmittingComment(false);
    }
  }, [visible]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={onClose}
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Post</Text>
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.menuButton}
              onPress={() => {
                if (canEditOrDeletePost()) {
                  openOwnerMenu();
                } else {
                  setReportMenuVisible(true);
                }
              }}
              disabled={deletingPost}
            >
              <MaterialCommunityIcons name="dots-vertical" size={22} color={deletingPost ? '#555' : '#fff'} />
            </TouchableOpacity>
          </View>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading post...</Text>
          </View>
        ) : !post ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>Post not found</Text>
            <TouchableOpacity style={styles.errorButton} onPress={onClose}>
              <Text style={styles.errorButtonText}>Go Back</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView 
            style={styles.content}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="#6D28D9"
                colors={["#6D28D9"]}
              />
            }
          >
            {/* Post Content */}
            <View style={styles.postContainer}>
              {/* User Info */}
              <View style={styles.userSection}>
                <View style={styles.profilePicture}>
                  {(() => {
                    const isOwner = !!(post.user?.id && user?.id && post.user.id === user.id);
                    const avatarUrl = isOwner ? user?.image : undefined;
                    return avatarUrl ? (
                      <Image source={{ uri: avatarUrl }} style={{ width: '100%', height: '100%', borderRadius: 24 }} />
                    ) : (
                      <MaterialCommunityIcons name="account" size={40} color="#6D28D9" />
                    );
                  })()}
                </View>
                <View style={styles.userInfo}>
                  <Text style={styles.userName}>{post.user?.name ?? 'User'}</Text>
                  <Text style={styles.userHandle}>
                    {post.user?.username ? `@${post.user.username}` : 'User'}
                  </Text>
                </View>
                <Text style={styles.timestamp}>{formatDate(post.createdAt)}</Text>
              </View>

              {/* Friend Action removed on detail screen to match feed styling */}

              <View style={styles.contentIndented}> 
                {/* Post Text */}
                {post.text && (
                  <Text style={styles.postText}>
                    {renderTextWithMentions(post.text)}
                    {post.updatedAt && post.updatedAt !== post.createdAt && (
                      <Text style={styles.postEdited}> · edited</Text>
                    )}
                  </Text>
                )}

                {/* Poll Display */}
                {post.poll && post.poll.question && post.poll.options && post.poll.options.length >= 2 && (
                  <PollDisplay
                    postId={post._id}
                    poll={post.poll}
                    onPollUpdate={(updatedPoll) => {
                      setPoll(post._id, updatedPoll);
                      setPost(prev => prev ? { ...prev, poll: updatedPoll } : prev);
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

              {/* Like and Comment Actions */}
              <View style={styles.actionsContainer}>
                <TouchableOpacity 
                  style={styles.actionButton}
                  onPress={handleLike}
                >
                  <MaterialCommunityIcons 
                    name={isLiked ? "heart" : "heart-outline"} 
                    size={24} 
                    color={isLiked ? "#ef4444" : "#666"} 
                  />
                  <Text style={[styles.actionText, isLiked && styles.likedText]}>
                    {likeCount}
                  </Text>
                </TouchableOpacity>

                <View style={styles.actionButton}>
                  <View style={styles.iconCircle}>
                    <MaterialCommunityIcons name="comment-outline" size={18} color="#ccc" />
                  </View>
                  <Text style={styles.actionText}>{post.commentCount}</Text>
                </View>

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
            </View>

            {/* Comments Section */}
            <View style={styles.commentsSection}>
              <Text style={styles.commentsTitle}>Comments ({post.commentCount})</Text>
              
              {/* Add Comment */}
              <View style={styles.addCommentContainer}>
                <View style={styles.profilePictureSmall}>
                  {user?.image ? (
                    <Image source={{ uri: user.image }} style={{ width: '100%', height: '100%', borderRadius: 16 }} />
                  ) : (
                    <MaterialCommunityIcons name="account" size={24} color="#6D28D9" />
                  )}
                </View>
                <View
                  style={styles.commentInputContainer}
                  onLayout={(e) => {
                    setAddCommentHeight(e.nativeEvent.layout.height);
                    setAddCommentY(e.nativeEvent.layout.y);
                  }}
                >
                  <TextInput
                    style={styles.commentInput}
                    placeholder="Add a comment..."
                    placeholderTextColor="#666"
                    value={commentText}
                    onChangeText={handleCommentTextChange}
                    multiline
                    maxLength={300}
                  />
                  <TouchableOpacity 
                    style={[styles.submitButton, (!commentText.trim() || submittingComment) && styles.submitButtonDisabled]}
                    onPress={handleAddComment}
                    disabled={!commentText.trim() || submittingComment}
                  >
                    <Text style={[styles.submitButtonText, (!commentText.trim() || submittingComment) && styles.submitButtonTextDisabled]}>
                      {submittingComment ? 'Posting...' : 'Post'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Floating mention suggestions positioned below the @ text (overlay, does not push content) */}
              {showMentionSheet && (
                <View
                  pointerEvents="box-none"
                  style={{ position: 'absolute', left: 44, right: 16, top: addCommentY + addCommentHeight + 24, zIndex: 50 }}
                >
                  <View style={[styles.mentionList, { shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 6, shadowOffset: { width: 0, height: 4 }, elevation: 6 }] }>
                    {commentMentionLoading ? (
                      <Text style={styles.mentionHint}>Searching…</Text>
                    ) : commentMentionResults.length === 0 ? (
                      <Text style={styles.mentionHint}>No users yet. Keep typing to search everyone.</Text>
                    ) : (
                      commentMentionResults.map(u => (
                        <TouchableOpacity key={u.id} style={styles.mentionItem} onPress={() => handleSelectCommentMention(u)}>
                          <View style={styles.mentionAvatar}>
                            <MaterialCommunityIcons name="account" size={18} color="#6D28D9" />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.mentionName} numberOfLines={1}>{u.name}</Text>
                            <Text style={styles.mentionUsername} numberOfLines={1}>@{u.username}</Text>
                          </View>
                        </TouchableOpacity>
                      ))
                    )}
                  </View>
                </View>
              )}

              {/* Comments List */}
              {post.comments && post.comments.length > 0 ? (
                post.comments.map((comment, index) => (
                  <TouchableOpacity
                    key={comment._id || `comment-${index}-${comment.createdAt}`}
                    style={styles.commentItem}
                    onLongPress={() => handleCommentLongPress(comment)}
                    delayLongPress={300}
                    activeOpacity={0.8}
                  >
                    <View style={styles.profilePictureSmall}>
                      {comment.user?.id && user?.id && comment.user.id === user.id && user.image ? (
                        <Image source={{ uri: user.image }} style={{ width: '100%', height: '100%', borderRadius: 16 }} />
                      ) : (
                        <MaterialCommunityIcons name="account" size={24} color="#6D28D9" />
                      )}
                    </View>
                    <View style={styles.commentContent}>
                      <View style={styles.commentHeader}>
                        <Text style={styles.commentUserName}>{comment.user?.name ?? 'User'}</Text>
                        <Text style={styles.commentUserHandle}>
                          {comment.user?.username ? `@${comment.user.username}` : 'User'}
                        </Text>
                        <Text style={styles.commentTimestamp}>{formatDate(comment.createdAt)}</Text>
                      </View>
                      <View>
                        {renderCommentHighlight(comment.text)}
                        {comment.updatedAt && comment.updatedAt !== comment.createdAt && (
                          <Text style={styles.commentEdited}> · edited</Text>
                        )}
                      </View>
                    </View>
                  </TouchableOpacity>
                ))
              ) : (
                <View style={styles.noCommentsContainer}>
                  <MaterialCommunityIcons name="comment-outline" size={48} color="#666" />
                  <Text style={styles.noCommentsText}>No comments yet</Text>
                  <Text style={styles.noCommentsSubtext}>Be the first to comment!</Text>
                </View>
              )}
            </View>

            {/* Removed full-screen mention overlay sheet */}
          </ScrollView>
        )}
      </View>

      {/* Edit Comment Modal */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.editOverlay}>
          <View style={styles.editContainer}>
            <Text style={styles.editTitle}>Edit comment</Text>
            <TextInput
              style={styles.editInput}
              placeholder="Update your comment"
              placeholderTextColor="#666"
              value={editingText}
              onChangeText={setEditingText}
              multiline
              maxLength={300}
              autoFocus
            />
            <View style={styles.editActions}>
              <TouchableOpacity style={[styles.editButton, styles.editCancel]} onPress={() => setEditModalVisible(false)}>
                <Text style={styles.editCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.editButton, styles.editSave]} onPress={handleSaveEdit}>
                <Text style={styles.editSaveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Post Owner Menu (Bottom Sheet) */}
      <Modal
        visible={menuVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setMenuVisible(false)}
      >
        <TouchableOpacity style={styles.sheetOverlay} activeOpacity={1} onPress={() => setMenuVisible(false)}>
          <View style={styles.sheetContainer}>
            <View style={styles.sheetHandle} />
            <TouchableOpacity
              style={styles.sheetOption}
              onPress={async () => {
                setMenuVisible(false);
                await new Promise(r => setTimeout(r, 150));
                if (!post) return;
                setOriginalPostText(post.text || '');
                setEditPostText(post.text || '');
                setEditPostVisible(true);
              }}
            >
              <MaterialCommunityIcons name="pencil-outline" size={20} color="#fff" />
              <Text style={styles.sheetOptionText}>Edit post</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sheetOption, styles.sheetOptionDelete]}
              onPress={async () => {
                setMenuVisible(false);
                await new Promise(r => setTimeout(r, 150));
                handleDeletePost();
              }}
              disabled={deletingPost}
            >
              <MaterialCommunityIcons name="trash-can-outline" size={20} color="#ef4444" />
              <Text style={styles.sheetOptionDeleteText}>Delete post</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.sheetOption} onPress={() => setMenuVisible(false)}>
              <Text style={styles.sheetOptionText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Non-owner More Menu (Bottom Sheet) */}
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
              <Text style={styles.sheetOptionDeleteText}>Report post</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.sheetOption} onPress={() => setReportMenuVisible(false)}>
              <Text style={styles.sheetOptionText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Report Modal (Bottom Sheet) */}
      <Modal
        visible={reportModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setReportModalVisible(false)}
      >
        <TouchableOpacity style={styles.sheetOverlay} activeOpacity={1} onPress={() => setReportModalVisible(false)}>
          <View style={styles.reportContainer}>
            <View style={styles.sheetHandle} />
            <Text style={styles.reportTitle}>Report post</Text>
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

      {/* Edit Post Screen (full-screen, text only) */}
      <Modal
        visible={editPostVisible}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => {
          const changed = (editPostText || '').trim() !== (originalPostText || '').trim();
          if (changed) {
            Alert.alert(
              'Discard changes?',
              'You have unsaved changes. Are you sure you want to discard them?',
              [
                { text: 'Keep editing', style: 'cancel' },
                { text: 'Discard', style: 'destructive', onPress: () => setEditPostVisible(false) }
              ]
            );
          } else {
            setEditPostVisible(false);
          }
        }}
      >
        <View style={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => {
                const changed = (editPostText || '').trim() !== (originalPostText || '').trim();
                if (changed) {
                  Alert.alert(
                    'Discard changes?',
                    'You have unsaved changes. Are you sure you want to discard them?',
                    [
                      { text: 'Keep editing', style: 'cancel' },
                      { text: 'Discard', style: 'destructive', onPress: () => setEditPostVisible(false) }
                    ]
                  );
                } else {
                  setEditPostVisible(false);
                }
              }}
            >
              <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Edit Post</Text>
            <TouchableOpacity
              style={styles.menuButton}
              onPress={async () => {
                if (!post) return;
                const trimmed = (editPostText || '').trim();
                if (!trimmed) {
                  Alert.alert('Validation', 'Post text cannot be empty');
                  return;
                }
                if (trimmed.length > 300) {
                  Alert.alert('Validation', 'Post text cannot exceed 300 characters');
                  return;
                }
                try {
                  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  const resp = await updatePostText(post._id, trimmed);
                  if (resp.success && resp.post) {
                    setPost(prev => prev ? { ...prev, text: resp.post.text, updatedAt: resp.post.updatedAt } : prev);
                    Alert.alert('Success', 'Post edited.');
                    setEditPostVisible(false);
                  } else {
                    Alert.alert('Error', resp.error || 'Failed to update post');
                  }
                } catch (e) {
                  Alert.alert('Error', 'Failed to update post');
                }
              }}
            >
              <Text style={{ color: '#6D28D9', fontSize: 16, fontWeight: '600' }}>Save</Text>
            </TouchableOpacity>
          </View>

          {post ? (
            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
              {/* User */}
              <View style={styles.userSection}>
                <View style={styles.profilePicture}>
                  {user?.image ? (
                    <Image source={{ uri: user.image }} style={{ width: '100%', height: '100%', borderRadius: 24 }} />
                  ) : (
                    <MaterialCommunityIcons name="account" size={40} color="#6D28D9" />
                  )}
                </View>
                <View style={styles.userInfo}>
                  <Text style={styles.userName}>{post.user?.name ?? 'You'}</Text>
                  <Text style={styles.userHandle}>{post.user?.username ? `@${post.user.username}` : ''}</Text>
                </View>
              </View>

              {/* Text editor */}
              <View style={{ paddingHorizontal: 16 }}>
                <TextInput
                  style={{ color: '#fff', fontSize: 18, lineHeight: 26, minHeight: 140 }}
                  placeholder="Update your post"
                  placeholderTextColor="#666"
                  value={editPostText}
                  onChangeText={setEditPostText}
                  multiline
                  maxLength={300}
                  textAlignVertical="top"
                  autoFocus
                />
              </View>

              {/* Media preview (read-only) */}
              {post.mediaUrls && post.mediaUrls.length > 0 && (
                <View style={{ marginTop: 12, paddingHorizontal: 16 }}>
                  {post.mediaUrls.length === 1 ? (
                    <Image source={{ uri: post.mediaUrls[0] }} style={{ width: '100%', height: 240, borderRadius: 12 }} />
                  ) : (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      {post.mediaUrls.map((url, i) => (
                        <Image key={i} source={{ uri: url }} style={{ width: 160, height: 120, borderRadius: 12, marginRight: 10 }} />
                      ))}
                    </ScrollView>
                  )}
                </View>
              )}
            </ScrollView>
          ) : (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#666' }}>No post</Text>
            </View>
          )}
        </View>
      </Modal>

      {/* User Profile Modal */}
      <UserProfile
        userId={selectedUserId}
        visible={showUserProfile}
        onClose={() => {
          setShowUserProfile(false);
          setSelectedUserId(null);
        }}
      />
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
  reportContainer: {
    backgroundColor: '#0d0d0d',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderColor: '#222',
  },
  reportTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
    textAlign: 'center',
  },
  reasonItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
  },
  reasonText: {
    color: '#ddd',
    fontSize: 14,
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
  reportSubmit: {
    backgroundColor: '#6D28D9',
    borderColor: '#6D28D9',
  },
  reportCancelText: {
    color: '#ccc',
    fontSize: 14,
    fontWeight: '600',
  },
  reportSubmitText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  loadingText: {
    color: '#666',
    fontSize: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
    paddingHorizontal: 20,
  },
  errorText: {
    color: '#666',
    fontSize: 18,
    marginBottom: 20,
  },
  errorButton: {
    backgroundColor: '#6D28D9',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  errorButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  postContainer: {
    backgroundColor: 'transparent',
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 0,
    padding: 0,
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  profilePicture: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  userHandle: {
    color: '#666',
    fontSize: 14,
  },
  friendActionContainer: {
    marginTop: 8,
    marginBottom: 8,
    alignItems: 'flex-start',
  },
  friendActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6D28D9',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  messageFriendButton: {
    backgroundColor: '#6D28D9',
  },
  requestSentButton: {
    backgroundColor: '#333',
    borderWidth: 1,
    borderColor: '#555',
  },
  friendActionText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  friendActionTextMuted: {
    color: '#9ca3af',
  },
  timestamp: {
    color: '#666',
    fontSize: 12,
  },
  postText: {
    color: '#fff',
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 12,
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
  contentIndented: {
    marginLeft: 0,
  },
  actionsContainer: {
    flexDirection: 'row',
    paddingTop: 6,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 24,
  },
  actionText: {
    color: '#666',
    fontSize: 14,
    marginLeft: 6,
    fontWeight: '500',
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  likedText: {
    color: '#ef4444',
  },
  mentionList: {
    marginTop: 8,
    backgroundColor: '#0d0d0d',
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 12,
    overflow: 'hidden',
  },
  mentionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
    gap: 10,
  },
  mentionAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
  },
  mentionName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  mentionUsername: {
    color: '#9ca3af',
    fontSize: 12,
  },
  mentionHint: {
    color: '#9ca3af',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  commentsSection: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  commentsTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  addCommentContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    alignItems: 'flex-start',
  },
  profilePictureSmall: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  commentInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  commentInput: {
    flex: 1,
    backgroundColor: '#111',
    color: '#fff',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 8,
    maxHeight: 100,
    fontSize: 14,
  },
  submitButton: {
    backgroundColor: '#6D28D9',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
  },
  submitButtonDisabled: {
    backgroundColor: '#6D28D9',
    opacity: 0.5,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  submitButtonTextDisabled: {
    color: '#666',
  },
  commentItem: {
    flexDirection: 'row',
    marginBottom: 16,
    alignItems: 'flex-start',
  },
  commentContent: {
    flex: 1,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  commentUserName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginRight: 8,
  },
  commentTimestamp: {
    color: '#666',
    fontSize: 12,
  },
  commentEdited: {
    color: '#666',
    fontSize: 12,
  },
  commentUserHandle: {
    color: '#666',
    fontSize: 12,
    marginRight: 8,
  },
  commentText: {
    color: '#fff',
    fontSize: 14,
    lineHeight: 18,
  },
  commentHighlightText: {
    color: '#fff',
    fontSize: 14,
    lineHeight: 18,
  },
  noCommentsContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  noCommentsText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '500',
    marginTop: 12,
  },
  noCommentsSubtext: {
    color: '#444',
    fontSize: 14,
    marginTop: 4,
  },
  mentionSheetOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  mentionSheet: {
    backgroundColor: '#0d0d0d',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: 1,
    borderColor: '#222',
    maxHeight: '60%',
    paddingBottom: 12,
  },
  mentionSheetHeader: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
  },
  mentionSheetTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  mentionSheetSubtitle: {
    color: '#9ca3af',
    fontSize: 12,
    marginTop: 2,
  },
  mentionSheetList: {
    maxHeight: '100%',
  },
  editOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  editContainer: {
    width: '100%',
    backgroundColor: '#111',
    borderRadius: 12,
    padding: 16,
  },
  editTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  editInput: {
    minHeight: 80,
    maxHeight: 200,
    color: '#fff',
    backgroundColor: '#000',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    fontSize: 14,
  },
  editActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  editButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    marginLeft: 8,
  },
  editCancel: {
    backgroundColor: '#222',
  },
  editSave: {
    backgroundColor: '#6D28D9',
  },
  editCancelText: {
    color: '#ccc',
    fontSize: 14,
  },
  editSaveText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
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
  sheetOptionText: {
    color: '#fff',
    fontSize: 16,
  },
  sheetOptionDelete: {
    borderBottomWidth: 1,
    borderBottomColor: '#222',
  },
  sheetOptionDeleteText: {
    color: '#ef4444',
    fontSize: 16,
    marginLeft: 10,
    fontWeight: '600',
  },
});