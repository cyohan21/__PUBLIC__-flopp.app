import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  RefreshControl, 
  Alert 
} from 'react-native';
import { useRouter } from 'expo-router';
import PostItem from '../../components/feed/PostItem';
import PostDetail from '../../components/profile/PostDetail';
import UserProfile from '../../components/profile/UserProfile';
import feedService, { Post } from '../../services/feedService';
import friendService from '../../services/friendService';
import { useAuth } from '../../contexts/authContext';
import { useFriendsFeed } from '../../contexts/friendsFeedContext';
import CircularLoader from '../../components/common/CircularLoader';

export default function FeedTab() {
  const router = useRouter();
  const { user } = useAuth();
  const { loadSeenPostIds, markPostsSeen } = useFriendsFeed();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(true);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [showPostDetail, setShowPostDetail] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [showUserProfile, setShowUserProfile] = useState(false);
  const [friendIdSet, setFriendIdSet] = useState<Set<string>>(new Set());

  const loadFriendIds = async () => {
    try {
      const friends = await friendService.getFriends();
      const ids = new Set(friends.map(f => f.id));
      setFriendIdSet(ids);
      return ids;
    } catch (e) {
      return new Set<string>();
    }
  };

  const processPosts = (incoming: Post[], seenPostIds: Set<string>) => {
    const filtered = incoming.filter(p => {
      const authorId = (p.user && p.user.id) ? p.user.id : p.userId;
      
      // Exclude posts authored by current user from main feed
      if (authorId === user?.id) {
        return false;
      }
      
      // Exclude posts authored by friends from main feed
      if (friendIdSet.has(authorId)) {
        return false;
      }
      
      // Exclude posts already seen
      if (seenPostIds.has(p._id)) {
        return false;
      }
      
      return true;
    });
    
    // Ensure most recent first
    return filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  };

  const fetchFeed = async (page: number = 1, isRefresh: boolean = false) => {
    try {
      if (page === 1) {
        setLoading(!isRefresh);
        if (isRefresh) setRefreshing(true);
      } else {
        setLoadingMore(true);
      }

      // Load seen post IDs for filtering
      const seenPostIds = user?.id ? await loadSeenPostIds(user.id) : new Set<string>();

      const response = await feedService.getMainFeed(page, 20);
      
      if (response.success) {
        if (page === 1) {
          // Reset and process first page
          const firstPage = processPosts(response.posts, seenPostIds);
          setPosts(firstPage);
        } else {
          // Process new page and merge, then keep globally sorted by newest
          const nextChunk = processPosts(response.posts, seenPostIds);
          setPosts(prev => {
            const merged = [...prev, ...nextChunk];
            return merged.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          });
        }
        setCurrentPage(page);
        setHasNextPage(response.pagination.hasNextPage);
      } else {
        Alert.alert('Error', 'Failed to load feed');
      }
    } catch (error) {
      console.error('Error fetching feed:', error);
      Alert.alert('Error', 'Failed to load feed');
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  };

  const handleRefresh = () => {
    // Reload friends then refresh feed to ensure correct filtering
    loadFriendIds().then(() => fetchFeed(1, true));
  };

  const handleLoadMore = () => {
    if (!loadingMore && hasNextPage) {
      fetchFeed(currentPage + 1);
    }
  };

  const handlePostPress = (postId: string) => {
    setSelectedPostId(postId);
    setShowPostDetail(true);
    
    // Mark post as seen when opened
    if (user?.id) {
      markPostsSeen(user.id, [postId]);
    }
  };

  const handleUserPress = (userId: string) => {
    router.push(`/profile/${userId}`);
  };

  const handleLikeChange = (postId: string, isLiked: boolean, likeCount: number) => {
    setPosts(prev => prev.map(post => 
      post._id === postId 
        ? { ...post, isLikedByCurrentUser: isLiked, likeCount }
        : post
    ));
  };

  const renderPost = ({ item }: { item: Post }) => (
    <PostItem
      post={item}
      onPostPress={handlePostPress}
      onUserPress={handleUserPress}
      onLikeChange={handleLikeChange}
      friendIds={friendIdSet}
    />
  );

  const renderFooter = () => {
    if (loadingMore) {
      return (
        <View style={styles.footerLoader}>
          <CircularLoader size="small" />
          <Text style={styles.loadingText}>Loading more posts...</Text>
        </View>
      );
    }
    
    if (!hasNextPage && posts.length > 0) {
      return (
        <View style={styles.endMessage}>
          <Text style={styles.endMessageText}>You've seen all posts! 🎉</Text>
          <Text style={styles.endMessageSubtext}>Pull down to refresh for new content</Text>
        </View>
      );
    }
    
    return null;
  };

  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={styles.centerContent}>
          <CircularLoader size="large" />
          <Text style={styles.loadingText}>Loading feed...</Text>
        </View>
      );
    }
    
    return (
      <View style={styles.centerContent}>
        <Text style={styles.emptyTitle}>You finished your feed</Text>
        <Text style={styles.emptySubtitle}>Nice.</Text>
        <Text style={styles.emptyDescription}>
          Pull down to refresh, or come back later to see what's new.
        </Text>
      </View>
    );
  };

  useEffect(() => {
    (async () => {
      await loadFriendIds();
      await fetchFeed(1, false);
    })();
  }, []);

  return (
    <View style={styles.container}>
      <FlatList
        data={posts}
        renderItem={renderPost}
        keyExtractor={(item) => item._id}
        style={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#6D28D9"
            colors={["#6D28D9"]}
          />
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={renderEmpty}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={posts.length === 0 ? styles.emptyContainer : undefined}
      />

      {/* Post Detail Modal */}
      <PostDetail
        postId={selectedPostId}
        visible={showPostDetail}
        onClose={() => {
          setShowPostDetail(false);
          setSelectedPostId(null);
        }}
      />

      {/* User Profile Modal */}
      <UserProfile
        userId={selectedUserId}
        visible={showUserProfile}
        onClose={() => {
          setShowUserProfile(false);
          setSelectedUserId(null);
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
  list: {
    flex: 1,
  },
  emptyContainer: {
    flexGrow: 1,
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  loadingText: {
    color: '#666',
    fontSize: 16,
    marginTop: 12,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#6D28D9',
    marginBottom: 16,
  },
  emptyDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
  footerLoader: {
    padding: 20,
    alignItems: 'center',
  },
  endMessage: {
    padding: 20,
    alignItems: 'center',
  },
  endMessageText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 4,
  },
  endMessageSubtext: {
    color: '#666',
    fontSize: 14,
  },
});