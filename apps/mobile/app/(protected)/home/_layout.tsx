import React, { useState, useRef, useEffect , useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Dimensions, Alert, Modal } from "react-native";
import PagerView from "react-native-pager-view";
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import FeedTab from "./feed";
import MapTab from "./friends";
import chatService from "../../services/chatService";
import { useFriendsFeed } from "../../contexts/friendsFeedContext";
import FeedbackBoard from "../../components/common/FeedbackBoard";
import { PollProvider } from "../../contexts/pollContext";

export default function HomeLayout() {
  const [activeTab, setActiveTab] = useState(1); // 0 for map, 1 for feed
  const pagerRef = useRef<PagerView>(null);
  const router = useRouter();
  const [hasUnopened, setHasUnopened] = useState(false);
  const { hasUnseenFriendsPosts } = useFriendsFeed();
  const [showFeedback, setShowFeedback] = useState(false);

  const handleChatPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/chat');
  };

  useEffect(() => {
    const loadIndicators = async () => {
      try {
        const has = await chatService.hasUnread();
        setHasUnopened(!!has);
      } catch (e) {
        setHasUnopened(false);
      }
    };
    loadIndicators();
  }, []);

  // Refresh indicator when screen regains focus
  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      (async () => {
        try {
          const has = await chatService.hasUnread();
          if (mounted) setHasUnopened(!!has);
        } catch (e) {
          if (mounted) setHasUnopened(false);
        }
      })();
      return () => { mounted = false };
    }, [])
  );

  const handleTabPress = (index: number) => {
    setActiveTab(index);
    pagerRef.current?.setPage(index);
  };

  const handlePageSelected = (e: any) => {
    const newTab = e.nativeEvent.position;
    setActiveTab(newTab);
  };

  // Removed activeTab updates during scroll to avoid flicker when pressing tabs

  return (
    <PollProvider>
    <View style={styles.container}>
      {/* Custom Header with BeReal-style tabs */}
      <View style={styles.header}>
        {/* Header with tab navigation and chat icon aligned */}
        <View style={styles.headerTop}>
          {/* Feedback icon to the left of tabs */}
          <TouchableOpacity style={styles.feedbackButton} onPress={() => setShowFeedback(true)}>
            <MaterialCommunityIcons name="message-plus" size={22} color="#6D28D9" />
          </TouchableOpacity>
          <View style={styles.tabHeader}>
            <TouchableOpacity onPress={() => handleTabPress(0)}>
              <Text style={[
                styles.tabText,
                activeTab === 0 ? styles.activeTabText : styles.inactiveTabText
              ]}>
                Map
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleTabPress(1)}>
              <View style={{ position: 'relative', alignItems: 'center' }}>
                <Text style={[
                  styles.tabText, 
                  activeTab === 1 ? styles.activeTabText : styles.inactiveTabText
                ]}>
                  Feed
                </Text>
                {hasUnseenFriendsPosts && (
                  <View style={styles.friendsDot} />
                )}
              </View>
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.chatButton} onPress={handleChatPress}>
            <MaterialCommunityIcons name="chat" size={24} color="#fff" />
            {hasUnopened && <View style={styles.chatDot} />}
          </TouchableOpacity>
        </View>
      </View>
      
      {/* Swipeable Tab Content */}
      <PagerView
        ref={pagerRef}
        style={styles.content}
        initialPage={1}
        onPageSelected={handlePageSelected}
      >
        <View key="0" style={styles.page}>
          <MapTab />
        </View>
        <View key="1" style={styles.page}>
          <FeedTab />
        </View>
      </PagerView>

      {/* Feedback Board Modal */}
      <Modal
        visible={showFeedback}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setShowFeedback(false)}
      >
        <FeedbackBoard onClose={() => setShowFeedback(false)} />
      </Modal>
    </View>
    </PollProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#000',
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  feedbackButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#111',
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spacer: {
    flex: 1,
  },
  chatButton: {
    padding: 8,
    borderRadius: 20,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatDot: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#ef4444',
    borderWidth: 2,
    borderColor: '#000',
    zIndex: 2,
  },
  friendsDot: {
    position: 'absolute',
    top: -6,
    right: -14,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ef4444',
  },
  tabHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 40,
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  tabText: {
    fontSize: 18,
  },
  activeTabText: {
    fontWeight: '600',
    color: '#fff',
  },
  inactiveTabText: {
    fontWeight: '400',
    color: '#666',
  },
  content: {
    flex: 1,
  },
  page: {
    flex: 1,
  },
});