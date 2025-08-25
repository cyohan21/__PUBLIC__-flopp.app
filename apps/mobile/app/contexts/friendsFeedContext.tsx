import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

type FriendsFeedContextValue = {
  hasUnseenFriendsPosts: boolean;
  setHasUnseenFriendsPosts: (value: boolean) => void;
  loadSeenPostIds: (userId: string) => Promise<Set<string>>;
  markPostsSeen: (userId: string, postIds: string[]) => Promise<void>;
};

const FriendsFeedContext = createContext<FriendsFeedContextValue | undefined>(undefined);

const storageKeyForUser = (userId: string) => `friends_seen_posts_${userId}`;

export const FriendsFeedProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [hasUnseenFriendsPosts, setHasUnseenFriendsPosts] = useState(false);

  const loadSeenPostIds = async (userId: string) => {
    try {
      const key = storageKeyForUser(userId);
      const raw = await AsyncStorage.getItem(key);
      if (!raw) {
        return new Set<string>();
      }
      const arr: string[] = JSON.parse(raw);
      const result = new Set<string>(Array.isArray(arr) ? arr : []);
      return result;
    } catch (error) {
      console.error('Error loading seen post IDs:', error);
      return new Set<string>();
    }
  };

  const markPostsSeen = async (userId: string, postIds: string[]) => {
    try {
      if (!userId || postIds.length === 0) return;
      const key = storageKeyForUser(userId);
      const current = await loadSeenPostIds(userId);
      let changed = false;
      postIds.forEach(id => {
        if (id && !current.has(id)) {
          current.add(id);
          changed = true;
        }
      });
      if (changed) {
        await AsyncStorage.setItem(key, JSON.stringify(Array.from(current)));
      }
    } catch {
      // ignore
    }
  };

  const value = useMemo(() => ({
    hasUnseenFriendsPosts,
    setHasUnseenFriendsPosts,
    loadSeenPostIds,
    markPostsSeen,
  }), [hasUnseenFriendsPosts]);

  return (
    <FriendsFeedContext.Provider value={value}>
      {children}
    </FriendsFeedContext.Provider>
  );
};

export const useFriendsFeed = () => {
  const ctx = useContext(FriendsFeedContext);
  if (!ctx) throw new Error('useFriendsFeed must be used within FriendsFeedProvider');
  return ctx;
};


