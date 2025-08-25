import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, TextInput, RefreshControl, Alert, Modal } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import friendService, { Friend } from '../../services/friendService';
import UserProfile from '../../components/profile/UserProfile';
import CircularLoader from '../../components/common/CircularLoader';

export default function FriendsScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showUserProfile, setShowUserProfile] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [menuVisible, setMenuVisible] = useState(false);
  const [selectedFriendName, setSelectedFriendName] = useState<string | null>(null);
  const [hasInitiallyLoaded, setHasInitiallyLoaded] = useState(false);
  const [lastLoadTime, setLastLoadTime] = useState<number>(0);



  const loadData = async (forceReload = false) => {
    // Cache for 5 minutes unless force reload
    const now = Date.now();
    const cacheExpiry = 5 * 60 * 1000; // 5 minutes in milliseconds
    
    if (!forceReload && hasInitiallyLoaded && (now - lastLoadTime) < cacheExpiry) {
      return; // Use cached data
    }

    setLoading(!hasInitiallyLoaded); // Only show loading spinner on first load
    try {
      const mutuals = await friendService.getFriends();
      setFriends(mutuals);
      setHasInitiallyLoaded(true);
      setLastLoadTime(now);
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'Failed to load friends data');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData(true); // Force reload when manually refreshing
    setRefreshing(false);
  };

  useEffect(() => {
    loadData(true);
  }, []);

  // Only reload when coming back from friend-related actions
  useFocusEffect(
    useCallback(() => {
      // Check if we need to reload based on navigation state
      // Always force reload on focus to keep community accurate
      loadData(true);
      return () => {};
    }, [hasInitiallyLoaded])
  );



  // Removed inbox/notifications UI and handlers

  const handleFriendPress = (friend: Friend) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/profile/${friend.id}`);
  };

  const openFriendMenu = (friend: Friend) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedUserId(friend.id);
    setSelectedFriendName(friend.name);
    setMenuVisible(true);
  };

  const handleRemoveFriend = async () => {
    if (!selectedUserId) return;
    try {
      await friendService.removeFriend(selectedUserId);
      setFriends(prev => prev.filter(f => f.id !== selectedUserId));
      setMenuVisible(false);
      setSelectedFriendName(null);
      // Invalidate cache after removing friend
      setLastLoadTime(0);
    } catch (error) {
      console.error('Error removing friend:', error);
      Alert.alert('Error', 'Failed to remove friend');
    }
  };

  const confirmRemoveFriend = () => {
    Alert.alert(
      'Remove Friend',
      selectedFriendName ? `Are you sure you want to remove ${selectedFriendName}?` : 'Are you sure you want to remove this friend?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: handleRemoveFriend,
        },
      ]
    );
  };

  const handleAddFriend = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    // Navigate to find & follow people screen
    router.push('/follow-people');
  };

  // Filter friends based on search query
  const filteredFriends = friends.filter(friend => 
    friend.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    friend.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <View style={styles.container}>
      {/* Header without left inbox icon */}
      <View style={styles.header}>
        <View style={styles.headerSpacer} />
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Community</Text>
          <Text style={styles.friendCount}>
            {filteredFriends.length} friend{filteredFriends.length === 1 ? '' : 's'}
          </Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={handleAddFriend}>
          <MaterialCommunityIcons name="magnify" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Search bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <MaterialCommunityIcons name="magnify" size={20} color="#9ca3af" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search friends..."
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
      </View>

      {/* Friends list */}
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
            <Text style={styles.loadingText}>Loading friends...</Text>
          </View>
        ) : filteredFriends.length > 0 ? (
          filteredFriends.map((friend) => (
          <TouchableOpacity
            key={friend.id}
            style={styles.friendItem}
            onPress={() => handleFriendPress(friend)}
          >
            <View style={styles.friendInfo}>
              <View style={styles.avatarContainer}>
                {friend.image ? (
                  <Image source={{ uri: friend.image }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <MaterialCommunityIcons name="account" size={32} color="#6D28D9" />
                  </View>
                )}
                {/* Remove online indicator for now as we don't track online status */}
              </View>
              <View style={styles.friendDetails}>
                <Text style={styles.friendName}>{friend.name}</Text>
                <Text style={styles.friendUsername}>@{friend.username}</Text>
                {friend.mutualFriendsCount > 0 && (
                  <Text style={styles.mutualFriends}>
                    {friend.mutualFriendsCount} mutual friend{friend.mutualFriendsCount !== 1 ? 's' : ''}
                  </Text>
                )}
              </View>
            </View>
            <TouchableOpacity onPress={() => openFriendMenu(friend)} style={styles.moreButton}>
              <MaterialCommunityIcons name="dots-vertical" size={22} color="#9ca3af" />
            </TouchableOpacity>
          </TouchableOpacity>
          ))
        ) : (
          <View style={styles.noResults}>
            <MaterialCommunityIcons name="account-search" size={80} color="#666" />
            <Text style={styles.noResultsTitle}>
              {searchQuery ? 'No friends found' : loading ? 'Loading...' : 'No friends yet'}
            </Text>
            <Text style={styles.noResultsSubtitle}>
              {searchQuery ? 
                'Try searching with a different name or username' :
                'Add friends to see them here'
              }
            </Text>
          </View>
        )}
      </ScrollView>

      {/* User Profile Modal */}
      {/* Inline modal removed; routed screen handles profile view */}

      {/* Friend Options Bottom Sheet */}
      <Modal
        visible={menuVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setMenuVisible(false)}
      >
        <TouchableOpacity style={styles.sheetOverlay} activeOpacity={1} onPress={() => setMenuVisible(false)}>
          <View style={styles.sheetContainer}>
            <View style={styles.sheetHandle} />
            <TouchableOpacity style={[styles.sheetOption, styles.sheetOptionDelete]} onPress={confirmRemoveFriend}>
              <MaterialCommunityIcons name="account-minus" size={20} color="#ef4444" />
              <Text style={styles.sheetOptionDeleteText}>Remove friend</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.sheetOption} onPress={() => setMenuVisible(false)}>
              <Text style={styles.sheetOptionText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 80,
    paddingBottom: 20,
  },
  headerSpacer: {
    width: 40, // Same width as inbox button to center the title
  },
  titleContainer: {
    alignItems: 'center',
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  friendCount: {
    fontSize: 14,
    color: '#9ca3af',
  },
  inboxButton: {
    position: 'relative',
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#333',
  },
  redDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#ef4444',
    borderWidth: 2,
    borderColor: '#000',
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
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  friendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1a1a1a',
  },
  moreButton: {
    paddingLeft: 12,
    paddingVertical: 6,
  },
  friendInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 16,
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
  friendDetails: {
    flex: 1,
  },
  friendName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 2,
  },
  friendUsername: {
    fontSize: 14,
    color: '#9ca3af',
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
  addButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#333',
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
  mutualFriends: {
    fontSize: 12,
    color: '#6D28D9',
    marginTop: 2,
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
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