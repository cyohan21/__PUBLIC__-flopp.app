import React, { useEffect } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '../contexts/authContext';
import UserProfile from '../components/profile/UserProfile';

export default function ProfileByIdScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ userId?: string; status?: string; name?: string }>();
  const userId = params?.userId;
  const status = params?.status;
  const name = params?.name;
  const { user: currentUser } = useAuth();

  useEffect(() => {
    try { console.log('[ProfileById] params', { userId, status, name }); } catch {}
    if (userId && currentUser?.id && userId === currentUser.id) {
      router.replace('/(protected)/profile');
    }
  }, [userId, currentUser?.id]);

  if (!userId || (currentUser?.id && userId === currentUser.id)) {
    return null;
  }

  return (
    <UserProfile
      userId={String(userId)}
      visible={true}
      onClose={() => router.back()}
      onDismiss={() => router.back()}
      renderAsScreen
      // Pass initial status hint so the button reflects search list state immediately
      initialStatusHint={typeof status === 'string' ? status : undefined}
      initialNameHint={typeof name === 'string' ? name : undefined}
    />
  );
}


