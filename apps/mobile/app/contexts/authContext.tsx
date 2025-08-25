import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";
import { OneSignal } from 'react-native-onesignal';

export type UserType = {
  id: string;
  name: string;
  email?: string;
  phoneNumber?: string;
  phoneNumberVerified?: boolean;
  emailVerified?: boolean;
  username?: string;
  usernameChangedAt?: string;
  isPrivateAccount?: boolean;
  image?: string;
  createdAt?: string;
};

type AuthContextType = {
  user: UserType | null;
  isAuthenticated: boolean;
  loading: boolean;
  hasSeenWalkthrough: boolean;
  login: (token: string, userData: UserType) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (patch: Partial<UserType>) => Promise<void>;
  markWalkthroughSeen: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export function AuthProvider({children, onLoginSuccess}: {children: React.ReactNode, onLoginSuccess?: () => void}) {
  const [user, setUser] = useState<UserType | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [hasSeenWalkthrough, setHasSeenWalkthrough] = useState(false);

  const checkAuthStatus = async () => {
    try {
      console.log('Checking auth status...')
      const token = await AsyncStorage.getItem('authToken');
      const userInfo = await AsyncStorage.getItem('userInfo');
      const walkthroughSeen = await AsyncStorage.getItem('hasSeenWalkthrough');
      
      console.log('Initial check - Token exists:', !!token, 'UserInfo exists:', !!userInfo, 'Walkthrough seen:', !!walkthroughSeen)
      
      if (token && userInfo) {
        const parsedUser = JSON.parse(userInfo);
        console.log('Setting authenticated user:', parsedUser.name)
        setUser(parsedUser);
        setHasSeenWalkthrough(!!walkthroughSeen);
        // Only set authenticated after all checks are complete
        setIsAuthenticated(true);
      } else {
        console.log('No valid auth data found')
        setIsAuthenticated(false);
        setUser(null);
        setHasSeenWalkthrough(false);
      }
    } catch (error) {
      console.error('Error checking auth status:', error);
      setIsAuthenticated(false);
      setUser(null);
      setHasSeenWalkthrough(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuthStatus()
  }, [])

  const login = async (token: string, userData: UserType) => {
    try {
      await AsyncStorage.setItem('authToken', token);
      await AsyncStorage.setItem('userInfo', JSON.stringify(userData));
      setUser(userData);
      
      // Check if user has seen walkthrough before
      const walkthroughSeen = await AsyncStorage.getItem('hasSeenWalkthrough');
      setHasSeenWalkthrough(!!walkthroughSeen);
      
      // Set authenticated after all data is set
      setIsAuthenticated(true);
      
      // Push notifications: request permission and associate external user id
      try {
        await OneSignal.Notifications.requestPermission(true);
        await OneSignal.login(userData.id);
        console.log('[OneSignal][Login] set external user id:', userData.id);
      } catch (e) {
        console.warn('[OneSignal][Login] setup failed:', e);
      }
      
      onLoginSuccess?.();
    } catch (error) {
      console.error('Error during login:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      // Immediately clear auth state to hide protected screens
      setUser(null);
      setIsAuthenticated(false);
      setLoading(true);
      try {
        await OneSignal.logout();
        console.log('[OneSignal][Logout] cleared external user id');
      } catch (e) {
        console.warn('[OneSignal][Logout] failed to clear external user id:', e);
      }
      
      // Clear all auth-related data in background
      await AsyncStorage.multiRemove([
        'authToken',
        'userInfo',
        'loginPhone',
        'loginEmail'
      ])
      
      // Add small delay for smooth transition
      await new Promise(resolve => setTimeout(resolve, 200));
      
    } catch (error) {
      console.error('Error during logout:', error);
      // Even if there's an error, ensure auth state is cleared
      await AsyncStorage.multiRemove([
        'authToken',
        'userInfo',
        'loginPhone',
        'loginEmail'
      ])
      setUser(null);
      setIsAuthenticated(false);
    } finally {
      setLoading(false);
    }
  };

  const updateUser = async (patch: Partial<UserType>) => {
    setUser(prev => {
      const next = { ...(prev || {} as UserType), ...patch } as UserType;
      // persist
      AsyncStorage.setItem('userInfo', JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const markWalkthroughSeen = async () => {
    try {
      await AsyncStorage.setItem('hasSeenWalkthrough', 'true');
      setHasSeenWalkthrough(true);
      
      // Clear seen posts for new users so they can see all posts
      if (user?.id) {
        const seenPostsKey = `friends_seen_posts_${user.id}`;
        await AsyncStorage.removeItem(seenPostsKey);
        console.log(`Cleared seen posts for new user: ${user.id}`);
      }
    } catch (error) {
      console.error('Error marking walkthrough as seen:', error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated, loading, hasSeenWalkthrough, login, logout, updateUser, markWalkthroughSeen }}>
      {children}
    </AuthContext.Provider>
  );
}