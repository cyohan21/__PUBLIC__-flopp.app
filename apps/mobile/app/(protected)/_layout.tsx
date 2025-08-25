import { router, Tabs } from "expo-router";
import { useAuth } from "../contexts/authContext"
import { FriendsFeedProvider, useFriendsFeed } from "../contexts/friendsFeedContext";
import { PollProvider } from "../contexts/pollContext";
import { useEffect, useState } from "react"
import { View, Modal, Text, TouchableOpacity, ScrollView, StyleSheet } from "react-native"
import AsyncStorage from '@react-native-async-storage/async-storage'
import CircularLoader from "../components/common/CircularLoader"
import { MaterialCommunityIcons } from '@expo/vector-icons'
import PostScreen from "./post";

function TabsInner() {
    const {isAuthenticated, loading } = useAuth()
    const [showPostModal, setShowPostModal] = useState(false)
    const [showAgreementModal, setShowAgreementModal] = useState(false)
    const [agreementLoaded, setAgreementLoaded] = useState(false)
    const [hasAgreed, setHasAgreed] = useState(false)

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.replace('/')
    }
  }, [isAuthenticated, loading])

  useEffect(() => {
    (async () => {
      try {
        const v = await AsyncStorage.getItem('postingGuidelinesAcceptedV1')
        setHasAgreed(v === 'true')
      } catch {}
      setAgreementLoaded(true)
    })()
  }, [])

  // Block rendering of protected UI when loading or unauthenticated to avoid flash
  if (loading || !isAuthenticated) {
    return (
      <View style={{flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#000'}}>
        <CircularLoader size="large" />
      </View>
    )
  }

  return (
    <>
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: '#6D28D9', // Purple color for selected tab
      tabBarInactiveTintColor: '#666', // Gray color for unselected tabs
      tabBarStyle: {
        backgroundColor: '#000', // Black background for tab bar
        borderTopColor: 'transparent',
        borderTopWidth: 0,
        elevation: 0,
        shadowOpacity: 0,
        paddingBottom: 10, // Add spacing to bottom of tab bar
        height: 90, // Increase tab bar height to accommodate spacing
      },
    }}>
  <Tabs.Screen
    name="home"
    options={{
      title: "",
      tabBarIcon: ({ color, size }) => (
        <MaterialCommunityIcons name="home" color={color} size={size} />
      ),
    }}
  />
  <Tabs.Screen
    name="friends/index"
    options={{
      title: "",
      tabBarIcon: ({ color, size }) => (
        <MaterialCommunityIcons name="account-group" color={color} size={size} />
      ),
    }}
  />
  <Tabs.Screen
    name="post/index"
    options={{
      title: "",
      tabBarIcon: ({ color, size, focused }) => (
        <View style={{
          backgroundColor: focused ? '#6D28D9' : '#333',
          borderRadius: 25,
          width: 50,
          height: 50,
          justifyContent: 'center',
          alignItems: 'center',
          marginTop: 15,
        }}>
          <MaterialCommunityIcons 
            name="plus" 
            color={focused ? '#fff' : '#999'} 
            size={28} 
          />
        </View>
      ),
    }}
    listeners={{
      tabPress: (e) => {
        e.preventDefault();
        ;(async () => {
          try {
            const v = await AsyncStorage.getItem('postingGuidelinesAcceptedV1')
            const accepted = v === 'true' || hasAgreed
            if (accepted) {
              setShowPostModal(true)
            } else {
              setShowAgreementModal(true)
            }
          } catch {
            // if storage fails, still show agreement
            setShowAgreementModal(true)
          }
        })()
      },
    }}
  />
  <Tabs.Screen
    name="notifications/index"
    options={{
      title: "",
      tabBarIcon: ({ color, size }) => (
        <MaterialCommunityIcons name="bell" color={color} size={size} />
      ),
    }}
  />
  <Tabs.Screen
    name="profile/index"
    options={{
      title: "",
      tabBarIcon: ({ color, size }) => (
        <MaterialCommunityIcons name="account-circle" color={color} size={size} />
      ),
    }}
  />
    </Tabs>
    
    {/* Post Modal */}
    <Modal
      visible={showPostModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setShowPostModal(false)}
    >
      <PostScreen onClose={() => setShowPostModal(false)} />
    </Modal>

    {/* First-time Posting Agreement */}
    <Modal
      visible={showAgreementModal}
      animationType="slide"
      transparent
      onRequestClose={() => setShowAgreementModal(false)}
    >
      <View style={styles.agreeOverlay}>
        <View style={styles.agreeCard}>
          <View style={styles.agreeCenter}>
            <Text style={styles.agreeTitle}>Posting Rules</Text>
            <ScrollView style={styles.agreeScroll} showsVerticalScrollIndicator={false}>
            <Text style={styles.agreeSection}>Privacy & Doxxing</Text>
            <Text style={styles.agreeItem}>• I won’t post private info (home/work/school addresses, phone/email, IDs, license plates, medical/financial details).</Text>
            <Text style={styles.agreeItem}>• No targeting or publishing someone’s real-time location.</Text>

            <Text style={styles.agreeSection}>Location Safety (Map posts)</Text>
            <Text style={styles.agreeItem}>• If this post is public + has media, I won’t pin homes or exact private locations. I agree pins may be fuzzed/snapped to a nearby place for safety.</Text>

            <Text style={styles.agreeSection}>Respect & Safety</Text>
            <Text style={styles.agreeItem}>• No harassment, bullying, threats, or hate. No sexual content involving minors. No graphic violence.</Text>

            <Text style={styles.agreeSection}>Legality</Text>
            <Text style={styles.agreeItem}>• No illegal activity or instructions to do harm. No buying/selling regulated goods or services.</Text>

            <Text style={styles.agreeSection}>Rights & Authenticity</Text>
            <Text style={styles.agreeItem}>• I own the rights to this content (or have permission). No copyright/trademark violations. No impersonation or misleading deepfakes. I agree this post is public.</Text>

            <Text style={styles.agreeSection}>Truth & Promotions</Text>
            <Text style={styles.agreeItem}>• No false statements that can harm someone’s reputation. If this is paid/sponsored, I’ll mark it as Ad/Sponsored.</Text>
            </ScrollView>

            <View style={styles.agreeButtons}>
              <TouchableOpacity
                style={[styles.agreeBtn, styles.agreeCancelBtn]}
                onPress={() => setShowAgreementModal(false)}
              >
                <Text style={styles.agreeCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.agreeBtn, styles.agreeConfirmBtn]}
                onPress={async () => {
                  try {
                    await AsyncStorage.setItem('postingGuidelinesAcceptedV1', 'true')
                    setHasAgreed(true)
                  } catch {}
                  setShowAgreementModal(false)
                  setShowPostModal(true)
                }}
              >
                <Text style={styles.agreeConfirmText}>I Agree</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  </>
  )
}

// Removed special FriendsTabIcon; indicator now lives in Home tab header

export default function ProtectedTabsLayout() {
  return (
    <FriendsFeedProvider>
      <PollProvider>
        <TabsInner />
      </PollProvider>
    </FriendsFeedProvider>
  );
}

const styles = StyleSheet.create({
  agreeOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
    alignItems: 'stretch',
  },
  agreeCard: {
    width: '100%',
    backgroundColor: '#0d0d0d',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 8,
    borderTopWidth: 1,
    borderColor: '#222',
  },
  agreeCenter: {
    justifyContent: 'center',
  },
  agreeTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 18,
  },
  agreeScroll: {
    maxHeight: '70%',
    alignSelf: 'stretch',
    marginHorizontal: 4,
    marginBottom: 20,
  },
  agreeSection: {
    color: '#6D28D9',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 8,
  },
  agreeItem: {
    color: '#ddd',
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 10,
  },
  agreeButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  agreeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  agreeCancelBtn: {
    borderColor: '#333',
    backgroundColor: '#111',
  },
  agreeConfirmBtn: {
    borderColor: '#6D28D9',
    backgroundColor: '#6D28D9',
  },
  agreeCancelText: {
    color: '#ccc',
    fontSize: 14,
    fontWeight: '600',
  },
  agreeConfirmText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
})