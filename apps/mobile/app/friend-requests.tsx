import React, { useState, useEffect , useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert, RefreshControl } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import friendService, { FriendRequest } from './services/friendService';
import followService from './services/followService';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function FriendRequestsPage() {
  const router = useRouter();
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [newFollowers, setNewFollowers] = useState<{ id: string; name: string; username: string; image?: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadFriendRequests = async () => {
    try {
      const requests = await friendService.getFriendRequests('received');
      setFriendRequests(requests);
      const followers = await followRequest<any[]>('/followers?onlyUnreciprocated=1').catch(() => []);
      setNewFollowers(Array.isArray(followers) ? followers : []);
    } catch (error) {
      console.error('Error loading friend requests:', error);
      Alert.alert('Error', 'Failed to load friend requests');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFriendRequests();
  };

  useEffect(() => {
    loadFriendRequests();
  }, []);

  // Refresh data when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      if (!loading) {
        loadFriendRequests();
      }
      // Mark followers as seen
      (async () => { try { await AsyncStorage.setItem('activity_seen_followers', 'true'); } catch {} })();
      return () => {};
    }, [loading])
  );

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleAcceptRequest = async (requestId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    const request = friendRequests.find(req => req.id === requestId);
    if (!request) return;

    try {
      await friendService.respondToFriendRequest(requestId, 'accept');
      // Remove from requests list immediately without alert
      setFriendRequests(prev => prev.filter(req => req.id !== requestId));
      // Navigate back to friends list to trigger focus reload (optional UX)
      // router.back();
    } catch (error) {
      console.error('Error accepting friend request:', error);
      Alert.alert('Error', 'Failed to accept friend request');
    }
  };

  const handleDeclineRequest = async (requestId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    const request = friendRequests.find(req => req.id === requestId);
    if (!request) return;

    Alert.alert(
      'Decline Follow Request',
      `Decline ${request.sender?.name}'s follow request?`,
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
              await friendService.respondToFriendRequest(requestId, 'decline');
              setFriendRequests(prev => prev.filter(req => req.id !== requestId));
            } catch (error) {
              console.error('Error declining friend request:', error);
              Alert.alert('Error', 'Failed to decline friend request');
            }
          }
        }
      ]
    );
  };

  const handleViewProfile = (request: FriendRequest) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (request.sender) router.push(`/profile/${request.sender.id}`);
  };

  const formatTimeAgo = (createdAt: string) => {
    const now = new Date();
    const created = new Date(createdAt);
    const diffInHours = Math.floor((now.getTime() - created.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;
    
    const diffInWeeks = Math.floor(diffInDays / 7);
    return `${diffInWeeks}w ago`;
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#6D28D9" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Activity</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Initial loader - avoid flicker by not rendering content until first load completes */}
      {loading && !refreshing ? (
        <View style={[styles.scrollView, styles.loadingContainer]}>
          <MaterialCommunityIcons name="dots-horizontal" size={50} color="#6D28D9" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      ) : (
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
        {/* Follow Requests section header */}
        <TouchableOpacity
          style={styles.sectionHeader}
          onPress={() => router.push('/follow-requests-list')}
          activeOpacity={0.8}
        >
          <View style={styles.sectionLeft}>
            <MaterialCommunityIcons name="account-clock" size={20} color="#9ca3af" />
            <Text style={styles.sectionTitle}>Follow requests</Text>
          </View>
          <View style={styles.sectionRight}>
            {friendRequests.length > 0 && (
              <View style={styles.sectionBadge}>
                <Text style={styles.sectionBadgeText}>{friendRequests.length}</Text>
              </View>
            )}
            <MaterialCommunityIcons name="chevron-right" size={22} color="#9ca3af" />
          </View>
        </TouchableOpacity>

        {/* New followers (public follow confirmations + follow back) */}
        {newFollowers.length > 0 && (
          <View style={{ marginTop: 8 }}>
            {newFollowers.map((u) => (
              <View key={u.id} style={styles.activityItem}>
                <View style={styles.activityRow}>
                  <View style={styles.activityLeft}>
                    <View style={styles.avatarContainer}>
                      {u.image ? (
                        <Image source={{ uri: u.image }} style={styles.avatarSmall} />
                      ) : (
                        <View style={styles.avatarPlaceholderSmall}>
                          <MaterialCommunityIcons name="account" size={20} color="#6D28D9" />
                        </View>
                      )}
                    </View>
                    <View style={styles.activityTextCol}>
                      <Text style={styles.activityNameLine}>
                        <Text style={styles.activityName}>{u.name} </Text>
                        <Text style={styles.activityMuted}>@{u.username}</Text>
                      </Text>
                      <Text style={styles.activitySubtitle}>follows you</Text>
                    </View>
                  </View>
                  <TouchableOpacity 
                    style={styles.followBackBtn}
                    onPress={async () => {
                      try {
                        await followService.followUser(u.id);
                        // Show inline following state instead of removing immediately
                        setNewFollowers(prev => prev.map(n => n.id === u.id ? { ...n, __following: true } as any : n));
                      } catch (e) {
                        Alert.alert('Error', 'Failed to follow back');
                      }
                    }}
                    disabled={(u as any).__following}
                  >
                    <Text style={(u as any).__following ? styles.followingText : styles.followBackText}>
                      {(u as any).__following ? 'Following' : 'Follow back'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Empty state */}
        {!loading && newFollowers.length === 0 && (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="inbox-outline" size={80} color="#666" />
            <Text style={styles.emptyTitle}>No Follow Activity</Text>
            <Text style={styles.emptySubtitle}>New follow requests and new followers will appear here.</Text>
          </View>
        )}
      </ScrollView>
      )}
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
    alignItems: 'center',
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
  userName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 2,
  },
  userUsername: {
    fontSize: 14,
    color: '#9ca3af',
    marginBottom: 4,
  },
  mutualFriends: {
    fontSize: 12,
    color: '#6D28D9',
  },
  timeAgo: {
    fontSize: 12,
    color: '#666',
    marginLeft: 8,
  },
  activityLine: {
    color: '#ddd',
    fontSize: 14,
    marginTop: 8,
  },
  activityName: {
    color: '#fff',
    fontWeight: '700',
  },
  activityItem: {
    backgroundColor: '#111',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#1f1f1f',
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  activityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  avatarSmall: { width: 36, height: 36, borderRadius: 18 },
  avatarPlaceholderSmall: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#222', alignItems: 'center', justifyContent: 'center' },
  activityTextCol: { flexDirection: 'column', flex: 1 },
  activityNameLine: { color: '#fff', fontSize: 14 },
  activityMuted: { color: '#888', fontSize: 12 },
  activitySubtitle: { color: '#bbb', fontSize: 12, marginTop: 2 },
  followBackBtn: { backgroundColor: '#6D28D9', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  followBackText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  followingText: { color: '#9ca3af', fontSize: 12, fontWeight: '700' },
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
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#1a1a1a', marginBottom: 8 },
  sectionLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sectionTitle: { color: '#ddd', fontSize: 14, fontWeight: '600' },
  sectionRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionBadge: { backgroundColor: '#6D28D9', minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  sectionBadgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
});