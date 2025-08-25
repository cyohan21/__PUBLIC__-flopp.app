import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Alert
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import bookmarkService from '../../services/bookmarkService';
import PostItem from '../feed/PostItem';
import PostDetail from './PostDetail';
import * as Haptics from 'expo-haptics';

interface BookmarksScreenProps {
  onClose: () => void;
}

export default function BookmarksScreen({ onClose }: BookmarksScreenProps) {
  const [bookmarkedPosts, setBookmarkedPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showPostDetail, setShowPostDetail] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);

  const fetchBookmarkedPosts = async () => {
    try {
      setLoading(true);
      const response = await bookmarkService.getBookmarkedPosts(1, 50); // Get more posts at once
      if (response.success && response.posts) {
        setBookmarkedPosts(response.posts);
      } else {
        Alert.alert('Error', response.error || 'Failed to fetch bookmarked posts');
      }
    } catch (error) {
      console.error('Error fetching bookmarked posts:', error);
      Alert.alert('Error', 'Failed to fetch bookmarked posts');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchBookmarkedPosts();
    setRefreshing(false);
  };

  const handlePostPress = (postId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedPostId(postId);
    setShowPostDetail(true);
  };

  const handleLikeChange = (postId: string, isLiked: boolean, likeCount: number) => {
    setBookmarkedPosts(prev => 
      prev.map(p => p._id === postId ? { ...p, isLikedByCurrentUser: isLiked, likeCount } : p)
    );
  };

  // Remove post from bookmarks when it gets unbookmarked
  const handleBookmarkRemove = (postId: string) => {
    setBookmarkedPosts(prev => prev.filter(p => p._id !== postId));
  };

  useEffect(() => {
    fetchBookmarkedPosts();
  }, []);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={onClose}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Bookmarks</Text>
        <View style={styles.headerRight} />
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading bookmarks...</Text>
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
          {bookmarkedPosts.length === 0 ? (
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons name="bookmark-outline" size={64} color="#666" />
              <Text style={styles.emptyText}>No bookmarks yet</Text>
              <Text style={styles.emptySubtext}>
                Bookmark posts you want to view later by tapping the bookmark icon
              </Text>
            </View>
          ) : (
            <View style={styles.postsContainer}>
              {bookmarkedPosts.map((post) => (
                <PostItem
                  key={post._id}
                  post={post}
                  onPostPress={handlePostPress}
                  onUserPress={() => {}} // Could implement user profile navigation
                  onLikeChange={handleLikeChange}
                />
              ))}
            </View>
          )}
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
    paddingBottom: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingVertical: 60,
  },
  emptyText: {
    color: '#666',
    fontSize: 20,
    fontWeight: '500',
    marginTop: 20,
    textAlign: 'center',
  },
  emptySubtext: {
    color: '#444',
    fontSize: 16,
    marginTop: 12,
    textAlign: 'center',
    lineHeight: 22,
  },
  postsContainer: {
    paddingTop: 8,
  },
});