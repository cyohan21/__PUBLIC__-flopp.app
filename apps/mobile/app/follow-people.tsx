import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import friendService, { SearchUser } from './services/friendService';
import followService from './services/followService';

export default function FollowPeoplePage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState<SearchUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const performSearch = async (query: string) => {
    try { console.log('[FollowPeople][Search] query:', query); } catch {}
    if (query.trim().length < 2) {
      setUsers([]);
      setSearched(false);
      try { console.log('[FollowPeople][Search] too short (<2), cleared results'); } catch {}
      return;
    }
    setLoading(true);
    try {
      const results = await friendService.searchUsers(query.trim());
      try { console.log('[FollowPeople][Search] raw results:', { count: results?.length || 0, first: results?.[0] }); } catch {}

      // Enrich each result with live follow status so buttons reflect accurately
      const enriched = await Promise.all((results || []).map(async (u) => {
        try {
          const status = await followService.getFollowStatus(u.id);
          let friendshipStatus = u.friendshipStatus;
          if (status?.isFollowing) friendshipStatus = 'following' as any;
          else if (status?.hasRequestPending) friendshipStatus = 'requested' as any;
          const merged = { ...u, friendshipStatus } as SearchUser;
          try { console.log('[FollowPeople][Search] merged status', { id: u.id, friendshipStatus }); } catch {}
          return merged;
        } catch (e) {
          try { console.log('[FollowPeople][Search] status fetch failed for', u.id, e); } catch {}
          return u;
        }
      }));

      setUsers(enriched);
      setSearched(true);
    } catch (e) {
      try { console.log('[FollowPeople][Search] error:', e); } catch {}
      Alert.alert('Error', 'Failed to search users');
      setUsers([]);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (text: string) => {
    try { console.log('[FollowPeople][Input] text:', text); } catch {}
    setSearchQuery(text);
    const t = setTimeout(() => performSearch(text), 400) as unknown as number;
    return () => clearTimeout(t as any);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#6D28D9" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Find People</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <MaterialCommunityIcons name="magnify" size={20} color="#9ca3af" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name or username..."
            placeholderTextColor="#9ca3af"
            value={searchQuery}
            onChangeText={handleChange}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => { setSearchQuery(''); setUsers([]); setSearched(false); }} style={styles.clearButton}>
              <MaterialCommunityIcons name="close-circle" size={20} color="#9ca3af" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <MaterialCommunityIcons name="dots-horizontal" size={50} color="#6D28D9" />
            <Text style={styles.loadingText}>Searching...</Text>
          </View>
        ) : users.length > 0 ? (
          users.map((u) => (
            <TouchableOpacity
              key={u.id}
              style={styles.userItem}
              onPress={() => {
                try { console.log('[FollowPeople] Navigating to profile (object route)', { id: u.id, status: u.friendshipStatus, name: u.name }); } catch {}
                router.push({ pathname: '/profile/[userId]', params: { userId: u.id, status: u.friendshipStatus, name: u.name } } as any)
              }}
            >
              <View style={styles.userInfo}>
                <View style={styles.avatarPlaceholder}>
                  <MaterialCommunityIcons name="account" size={32} color="#6D28D9" />
                </View>
                <View style={styles.userDetails}>
                  <Text style={styles.userName}>{u.name}</Text>
                  <Text style={styles.userUsername}>@{u.username}</Text>
                </View>
              </View>
              {u.friendshipStatus === 'friends' || u.friendshipStatus === 'mutual' || u.friendshipStatus === 'following' ? (
                <View style={[styles.addButton, styles.friendsButton]}>
                  <MaterialCommunityIcons name="check" size={20} color="#10b981" />
                  <Text style={[styles.addButtonText, styles.friendsText]}>Following</Text>
                </View>
              ) : u.friendshipStatus === 'request_sent' || u.friendshipStatus === 'requested' ? (
                <View style={[styles.addButton, styles.requestSentButton]}>
                  <MaterialCommunityIcons name="clock-outline" size={20} color="#9ca3af" />
                  <Text style={[styles.addButtonText, styles.requestSentText]}>Follow requested</Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.addButton}
                  onPress={async () => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    try {
                      const resp = await followService.followUser(u.id);
                      if (resp.status === 'following') {
                        Alert.alert('Following', `You are now following ${u.name}`);
                        setUsers(prev => prev.map(x => x.id === u.id ? { ...x, friendshipStatus: 'following' } as any : x));
                      } else if (resp.status === 'pending') {
                        Alert.alert('Follow Request Sent', `Follow request sent to ${u.name}`);
                        setUsers(prev => prev.map(x => x.id === u.id ? { ...x, friendshipStatus: 'request_sent' } as any : x));
                      }
                    } catch (e) {
                      Alert.alert('Error', 'Failed to follow');
                    }
                  }}
                >
                  <MaterialCommunityIcons name="account-plus" size={20} color="#fff" />
                  <Text style={styles.addButtonText}>Follow</Text>
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          ))
        ) : (
          <View style={styles.noResults}>
            <MaterialCommunityIcons name="account-search" size={80} color="#666" />
            <Text style={styles.noResultsTitle}>
              {searched && searchQuery ? 'No users found' : 'Search to find people'}
            </Text>
            <Text style={styles.noResultsSubtitle}>
              {searched && searchQuery ? 'Try a different name or username' : 'Enter a name or username to find people'}
            </Text>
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
  searchContainer: { paddingHorizontal: 20, paddingVertical: 16 },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1a1a1a', borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 1, borderColor: '#333' },
  searchIcon: { marginRight: 12 },
  searchInput: { flex: 1, fontSize: 16, color: '#fff', padding: 0 },
  clearButton: { marginLeft: 8 },
  scrollView: { flex: 1, paddingHorizontal: 20 },
  userItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#1a1a1a' },
  userInfo: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  avatarPlaceholder: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#333', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  userDetails: { flex: 1 },
  userName: { fontSize: 16, fontWeight: '600', color: '#fff', marginBottom: 2 },
  userUsername: { fontSize: 14, color: '#9ca3af' },
  addButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#6D28D9', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, gap: 6 },
  addButtonText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  requestSentButton: { backgroundColor: '#333', borderWidth: 1, borderColor: '#10b981' },
  requestSentText: { color: '#10b981' },
  friendsButton: { backgroundColor: '#333', borderWidth: 1, borderColor: '#10b981' },
  friendsText: { color: '#10b981' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 60 },
  loadingText: { fontSize: 16, color: '#9ca3af', marginTop: 16 },
  noResults: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 60 },
  noResultsTitle: { fontSize: 20, fontWeight: '600', color: '#fff', marginTop: 16, marginBottom: 8 },
  noResultsSubtitle: { fontSize: 16, color: '#9ca3af', textAlign: 'center', lineHeight: 22, paddingHorizontal: 40 },
});
