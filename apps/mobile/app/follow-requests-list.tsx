import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert, RefreshControl } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import friendService, { FriendRequest } from './services/friendService';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function FollowRequestsListPage() {
  const router = useRouter();
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadFriendRequests = async () => {
    try {
      const requests = await friendService.getFriendRequests('received');
      setFriendRequests(requests);
    } catch (error) {
      console.error('Error loading follow requests:', error);
      Alert.alert('Error', 'Failed to load follow requests');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { 
    loadFriendRequests();
    // Mark requests as seen when opening this screen
    (async () => { try { await AsyncStorage.setItem('activity_seen_requests', 'true'); } catch {} })();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFriendRequests();
  };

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
      setFriendRequests(prev => prev.filter(req => req.id !== requestId));
    } catch (error) {
      console.error('Error accepting follow request:', error);
      Alert.alert('Error', 'Failed to accept follow request');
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
        { text: 'Cancel', style: 'cancel' },
        { text: 'Decline', style: 'destructive', onPress: async () => {
          try {
            await friendService.respondToFriendRequest(requestId, 'decline');
            setFriendRequests(prev => prev.filter(req => req.id !== requestId));
          } catch (error) {
            console.error('Error declining follow request:', error);
            Alert.alert('Error', 'Failed to decline follow request');
          }
        } }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#6D28D9" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Follow Requests</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6D28D9" />}
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <MaterialCommunityIcons name="dots-horizontal" size={50} color="#6D28D9" />
            <Text style={styles.loadingText}>Loading...</Text>
          </View>
        ) : friendRequests.length > 0 ? (
          friendRequests.map((request) => (
            <View key={request.id} style={styles.requestItem}>
              <View style={styles.userInfo}>
                <View style={styles.avatarContainer}>
                  {request.sender?.image ? (
                    <Image source={{ uri: request.sender.image }} style={styles.avatar} />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <MaterialCommunityIcons name="account" size={36} color="#6D28D9" />
                    </View>
                  )}
                </View>
                <View style={styles.userDetails}>
                  <Text style={styles.userName}>{request.sender?.name || 'Unknown User'}</Text>
                  <Text style={styles.userUsername}>@{request.sender?.username || 'unknown'}</Text>
                </View>
              </View>
              <View style={styles.actionButtons}>
                <TouchableOpacity style={styles.declineButton} onPress={() => handleDeclineRequest(request.id)}>
                  <Text style={styles.declineButtonText}>Decline</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.acceptButton} onPress={() => handleAcceptRequest(request.id)}>
                  <Text style={styles.acceptButtonText}>Accept</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="inbox-outline" size={80} color="#666" />
            <Text style={styles.emptyTitle}>No Follow Requests</Text>
            <Text style={styles.emptySubtitle}>New follow requests will appear here.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 60, paddingBottom: 20, borderBottomWidth: 1, borderBottomColor: '#333' },
  backButton: { padding: 8, borderRadius: 20, backgroundColor: '#333' },
  headerTitle: { fontSize: 20, fontWeight: '600', color: '#fff' },
  headerSpacer: { width: 40 },
  scrollView: { flex: 1, paddingHorizontal: 20 },
  requestItem: { backgroundColor: '#1a1a1a', borderRadius: 12, padding: 16, marginVertical: 8, borderWidth: 1, borderColor: '#333' },
  userInfo: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  avatarContainer: { marginRight: 16 },
  avatar: { width: 60, height: 60, borderRadius: 30 },
  avatarPlaceholder: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#333', justifyContent: 'center', alignItems: 'center' },
  userDetails: { flex: 1 },
  userName: { fontSize: 18, fontWeight: '600', color: '#fff', marginBottom: 2 },
  userUsername: { fontSize: 14, color: '#9ca3af', marginBottom: 4 },
  actionButtons: { flexDirection: 'row', gap: 12 },
  declineButton: { flex: 1, paddingVertical: 12, borderRadius: 8, backgroundColor: '#333', alignItems: 'center', borderWidth: 1, borderColor: '#666' },
  declineButtonText: { color: '#fff', fontSize: 16, fontWeight: '500' },
  acceptButton: { flex: 1, paddingVertical: 12, borderRadius: 8, backgroundColor: '#6D28D9', alignItems: 'center' },
  acceptButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 100 },
  emptyTitle: { fontSize: 24, fontWeight: '600', color: '#fff', marginTop: 20, marginBottom: 8 },
  emptySubtitle: { fontSize: 16, color: '#9ca3af', textAlign: 'center', lineHeight: 22, paddingHorizontal: 40 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 100 },
  loadingText: { fontSize: 16, color: '#9ca3af', marginTop: 16 },
});


