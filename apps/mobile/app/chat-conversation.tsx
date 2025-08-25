import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  TextInput, 
  Alert,
  KeyboardAvoidingView,
  Platform,
  Keyboard
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import chatService, { Message } from './services/chatService';
import { setCurrentConversationId } from './contexts/chatViewStore';
import CircularLoader from './components/common/CircularLoader';

// Mock messages for randomuser133 conversation
const mockRandomUser133Messages: Message[] = [
  {
    _id: 'msg1',
    conversationId: 'randomuser133',
    senderId: 'randomuser133',
    text: 'Hey! How are you doing?',
    createdAt: new Date(Date.now() - 600000).toISOString(), // 10 min ago
    readByIds: []
  },
  {
    _id: 'msg2',
    conversationId: 'randomuser133',
    senderId: 'user1', // Current user
    text: "I'm doing great! Thanks for asking.",
    createdAt: new Date(Date.now() - 540000).toISOString(), // 9 min ago
    readByIds: []
  },
  {
    _id: 'msg3',
    conversationId: 'randomuser133',
    senderId: 'randomuser133',
    text: "That's awesome! Want to hang out sometime?",
    createdAt: new Date(Date.now() - 480000).toISOString(), // 8 min ago
    readByIds: []
  },
  {
    _id: 'msg4',
    conversationId: 'randomuser133',
    senderId: 'user1',
    text: "Sure! I'd love to.",
    createdAt: new Date(Date.now() - 420000).toISOString(), // 7 min ago
    readByIds: []
  },
  {
    _id: 'msg5',
    conversationId: 'randomuser133',
    senderId: 'randomuser133',
    text: 'Perfect! How about this weekend?',
    createdAt: new Date(Date.now() - 300000).toISOString(), // 5 min ago
    readByIds: []
  }
];

export default function ChatConversationPage() {
  const router = useRouter();
  const { id: conversationId, name } = useLocalSearchParams();
  const scrollViewRef = useRef<ScrollView>(null);
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [cachedMessages, setCachedMessages] = useState<{ [key: string]: Message[] }>({});

  useEffect(() => {
    const getCurrentUser = async () => {
      const userInfo = await AsyncStorage.getItem('userInfo');
      if (userInfo) {
        const user = JSON.parse(userInfo);
        setCurrentUserId(user.id);
      }
    };
    getCurrentUser();
  }, []);

  const loadMessages = async (forceRefresh: boolean = false) => {
    if (!conversationId || typeof conversationId !== 'string') return;
    
    const cacheKey = conversationId;
    
    // Use cached data if available, unless force refresh
    if (!forceRefresh && cachedMessages[cacheKey]) {
      setMessages(cachedMessages[cacheKey]);
      setLoading(false);
      return;
    }
    
    try {
      // Use mock data for randomuser133 conversation
      if (conversationId === 'randomuser133') {
        const messages = [...mockRandomUser133Messages];
        setMessages(messages);
        setCachedMessages(prev => ({ ...prev, [cacheKey]: messages }));
      } else {
        const { items: messageList } = await chatService.getMessages(conversationId);
        // Reverse to show newest at bottom
        const messages = messageList.reverse();
        setMessages(messages);
        
        // Cache the messages
        setCachedMessages(prev => ({ ...prev, [cacheKey]: messages }));
        
        // Mark conversation as read
        await chatService.markConversationAsRead(conversationId);
      }
    } catch (error) {
      console.error('Error loading messages:', error);
      // For randomuser133, fall back to mock data on error
      if (conversationId === 'randomuser133') {
        const messages = [...mockRandomUser133Messages];
        setMessages(messages);
        setCachedMessages(prev => ({ ...prev, [cacheKey]: messages }));
      } else {
        // If we have cached data, use it even if stale
        if (cachedMessages[cacheKey]) {
          setMessages(cachedMessages[cacheKey]);
        } else {
          Alert.alert('Error', 'Failed to load messages');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (conversationId) {
      setCurrentConversationId(String(conversationId));
      loadMessages();
    }
    return () => {
      setCurrentConversationId(null);
    }
  }, [conversationId]);

  useEffect(() => {
    // Scroll to bottom when messages change
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages]);

  const handleBack = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !conversationId || typeof conversationId !== 'string' || sending) return;
    
    setSending(true);
    const messageText = newMessage.trim();
    setNewMessage(''); // Clear input immediately for better UX
    Keyboard.dismiss();

    try {
      // Handle mock conversation for randomuser133
      if (conversationId === 'randomuser133') {
        const newMockMessage: Message = {
          _id: `msg${Date.now()}`,
          conversationId: conversationId,
          senderId: currentUserId || 'user1',
          text: messageText,
          createdAt: new Date().toISOString(),
          readByIds: []
        };
        const updatedMessages = [...messages, newMockMessage];
        setMessages(updatedMessages);
        
        // Update cache with new message
        setCachedMessages(prev => ({ ...prev, [conversationId]: updatedMessages }));
        
        // Simulate randomuser133 reply after a short delay
        setTimeout(() => {
          const replies = [
            "That sounds great!",
            "I agree!",
            "Interesting point 🤔",
            "Let me think about that",
            "Thanks for sharing!"
          ];
          const randomReply = replies[Math.floor(Math.random() * replies.length)];
          
          const replyMessage: Message = {
            _id: `reply${Date.now()}`,
            conversationId: conversationId,
            senderId: 'randomuser133',
            text: randomReply,
            createdAt: new Date().toISOString(),
            readByIds: []
          };
          const updatedMessagesWithReply = [...updatedMessages, replyMessage];
          setMessages(updatedMessagesWithReply);
          
          // Update cache with reply
          setCachedMessages(prev => ({ ...prev, [conversationId]: updatedMessagesWithReply }));
          }, 2000);
      } else {
        const sentMessage = await chatService.sendMessage(conversationId, messageText);
        const updatedMessages = [...messages, sentMessage];
        setMessages(updatedMessages);
        
        // Update cache with new message
        setCachedMessages(prev => ({ ...prev, [conversationId]: updatedMessages }));
      }
    } catch (error) {
      console.error('Error sending message:', error);
      // For randomuser133, still add the message locally
      if (conversationId === 'randomuser133') {
        const newMockMessage: Message = {
          _id: `msg${Date.now()}`,
          conversationId: conversationId,
          senderId: currentUserId || 'user1',
          text: messageText,
          createdAt: new Date().toISOString(),
          readByIds: []
        };
        setMessages(prev => [...prev, newMockMessage]);
      } else {
        Alert.alert('Error', 'Failed to send message');
        setNewMessage(messageText); // Restore message if failed
      }
    } finally {
      setSending(false);
    }
  };

  const formatMessageTime = (createdAt: string) => {
    const date = new Date(createdAt);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  };

  const lastMyMessageId = React.useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].senderId === currentUserId) return messages[i]._id;
    }
    return null;
  }, [messages, currentUserId]);

  const renderMessage = (message: Message, index: number) => {
    const isMyMessage = message.senderId === currentUserId;
    const previousMessage = index > 0 ? messages[index - 1] : null;
    const showTime = !previousMessage || 
      new Date(message.createdAt).getTime() - new Date(previousMessage.createdAt).getTime() > 5 * 60 * 1000; // 5 minutes
    const othersHaveRead = (message.readByIds || []).some((id) => id !== currentUserId);
    const showReceipt = isMyMessage && message._id === lastMyMessageId;

    return (
      <View key={message._id} style={styles.messageContainer}>
        {showTime && (
          <Text style={styles.messageTime}>
            {formatMessageTime(message.createdAt)}
          </Text>
        )}
        <View style={[
          styles.messageBubble,
          isMyMessage ? styles.myMessage : styles.otherMessage
        ]}>
          <Text style={[
            styles.messageText,
            isMyMessage ? styles.myMessageText : styles.otherMessageText
          ]}>
            {message.text}
          </Text>
        </View>
        {showReceipt && (
          <View style={styles.receiptRow}>
            <Text style={[styles.receiptText, othersHaveRead ? styles.receiptRead : styles.receiptDelivered]}>
              {othersHaveRead ? 'Read' : 'Delivered'}
            </Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <MaterialCommunityIcons name="arrow-left" size={24} color="#6D28D9" />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {typeof name === 'string' ? decodeURIComponent(name) : 'Chat'}
          </Text>
          <Text style={styles.headerSubtitle}>
            {loading ? 'Loading...' : `${messages.length} messages`}
          </Text>
        </View>
        <TouchableOpacity style={styles.moreButton}>
          <MaterialCommunityIcons name="dots-vertical" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Messages */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.messagesContainer}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <CircularLoader size="large" />
            <Text style={styles.loadingText}>Loading messages...</Text>
          </View>
        ) : messages.length === 0 ? (
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons name="chat-outline" size={80} color="#666" />
            <Text style={styles.emptyTitle}>Start the conversation</Text>
            <Text style={styles.emptySubtitle}>
              Send a message to begin chatting
            </Text>
          </View>
        ) : (
          messages.map((message, index) => renderMessage(message, index))
        )}
      </ScrollView>

      {/* Message Input */}
      <View style={styles.inputContainer}>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.textInput}
            placeholder="Type a message..."
            placeholderTextColor="#9ca3af"
            value={newMessage}
            onChangeText={setNewMessage}
            multiline
            maxLength={1000}
            editable={!sending}
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              (!newMessage.trim() || sending) && styles.sendButtonDisabled
            ]}
            onPress={handleSendMessage}
            disabled={!newMessage.trim() || sending}
          >
            <MaterialCommunityIcons 
              name={sending ? "dots-horizontal" : "send"} 
              size={20} 
              color={(!newMessage.trim() || sending) ? "#666" : "#fff"} 
            />
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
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
  headerInfo: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#9ca3af',
  },
  moreButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#333',
  },
  messagesContainer: {
    flex: 1,
    paddingHorizontal: 20,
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
  emptyContainer: {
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
  },
  messageContainer: {
    marginVertical: 2,
  },
  receiptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
    alignSelf: 'flex-end',
    paddingRight: 6,
  },
  receiptText: {
    fontSize: 11,
  },
  receiptDelivered: {
    color: '#9ca3af',
  },
  receiptRead: {
    color: '#3B82F6',
  },
  messageTime: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginVertical: 10,
  },
  messageBubble: {
    maxWidth: '80%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    marginVertical: 2,
  },
  myMessage: {
    backgroundColor: '#6D28D9',
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  otherMessage: {
    backgroundColor: '#333',
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  myMessageText: {
    color: '#fff',
  },
  otherMessageText: {
    color: '#fff',
  },
  inputContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#000',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#1a1a1a',
    borderRadius: 25,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#fff',
    maxHeight: 100,
    paddingVertical: 8,
    paddingRight: 12,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#6D28D9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#333',
  },
});