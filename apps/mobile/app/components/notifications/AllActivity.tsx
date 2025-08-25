import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, RefreshControl, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BackButton from '../common/BackButton';

const API_BASE_URL = 'https://server.flopp.app/api';

interface NotificationData {
  id: string;
  type: 'follow_request' | 'like' | 'comment' | 'mention' | 'new_follower';
  title: string;
  message?: string;
  isRead: boolean;
  createdAt: string;
  sender?: {
    id: string;
    name: string;
    image?: string;
    username?: string;
  };
  postId?: string;
  data?: string;
}

interface Props { onBack?: () => void }

export default function AllActivity({ onBack }: Props) {
  const router = useRouter();
  const [items, setItems] = useState<NotificationData[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const getAuthToken = async (): Promise<string | null> => AsyncStorage.getItem('authToken');

  const fetchPage = async (pageNum: number, append: boolean) => {
    try {
      const token = await getAuthToken();
      if (!token) return;
      const resp = await fetch(`${API_BASE_URL}/notifications?page=${pageNum}&limit=20`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await resp.json();
      if (data.success) {
        const list: NotificationData[] = data.notifications.filter((n: NotificationData) => n.type !== 'follow_request');
        setItems(prev => append ? [...prev, ...list] : list);
        setHasMore(data.pagination.hasMore);
        setPage(pageNum);
      }
    } catch {}
    finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchPage(1, false);
  };

  useEffect(() => { fetchPage(1, false); }, []);

  const getIcon = (type: string) => {
    switch (type) {
      case 'new_follower': return '✅';
      case 'like': return '❤️';
      case 'comment': return '💬';
      case 'mention': return '🔔';
      default: return '📢';
    }
  };

  const getTimeAgo = (dateString: string) => {
    const now = new Date();
    const d = new Date(dateString);
    const diff = Math.floor((now.getTime() - d.getTime()) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 2592000) return `${Math.floor(diff / 86400)}d ago`;
    return d.toLocaleDateString();
  };

  const handlePress = (n: NotificationData) => {
    switch (n.type) {
      case 'like':
      case 'comment':
      case 'mention':
        if (n.postId) router.push(`/post/${n.postId}`);
        break;
      case 'new_follower':
        if (n.sender?.id) router.push(`/profile/${n.sender.id}`);
        break;
      case 'follow_request':
        router.push('/follow-requests-list');
        break;
      default:
        break;
    }
  };

  const renderItem = ({ item }: { item: NotificationData }) => (
    <TouchableOpacity style={styles.item} onPress={() => handlePress(item)}>
      <View style={styles.iconBox}><Text style={{ fontSize: 18 }}>{getIcon(item.type)}</Text></View>
      <View style={{ flex: 1 }}>
        <View style={styles.rowTop}>
          <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
          <Text style={styles.time}>{getTimeAgo(item.createdAt)}</Text>
        </View>
        {item.message ? <Text style={styles.msg} numberOfLines={2}>{item.message}</Text> : null}
      </View>
      {item.sender?.image ? (
        <Image source={{ uri: item.sender.image }} style={styles.avatar} />
      ) : null}
    </TouchableOpacity>
  );

  if (loading && items.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <BackButton onPress={() => (onBack ? onBack() : router.back())} size={26} />
          <Text style={styles.headerTitle}>All activity</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.center}><ActivityIndicator color="#6D28D9" /></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <BackButton onPress={() => (onBack ? onBack() : router.back())} size={26} />
        <Text style={styles.headerTitle}>All activity</Text>
        <View style={{ width: 40 }} />
      </View>
      {items.length === 0 ? (
        <View style={styles.center}><Text style={{ color: '#9ca3af' }}>No activity yet</Text></View>
      ) : (
        <FlatList
          data={items}
          renderItem={renderItem}
          keyExtractor={(i) => i.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6D28D9" />}
          onEndReached={() => hasMore && fetchPage(page + 1, true)}
          onEndReachedThreshold={0.2}
          ListFooterComponent={() => hasMore ? (<ActivityIndicator color="#6D28D9" style={{ paddingVertical: 16 }} />) : null}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: 50, paddingBottom: 16,
  },
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: '800', textAlign: 'center', flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  item: {
    flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 20, paddingVertical: 16,
    borderBottomWidth: 1, borderBottomColor: '#1a1a1a',
  },
  iconBox: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#1a1a1a', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  rowTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  title: { color: '#fff', fontSize: 16, fontWeight: '600', flex: 1, marginRight: 8 },
  time: { color: '#6b7280', fontSize: 12 },
  msg: { color: '#9ca3af', fontSize: 14, marginTop: 2 },
  avatar: { width: 24, height: 24, borderRadius: 12, marginLeft: 8 },
});
