import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
} from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from './contexts/authContext';

interface WalkthroughProps {
  onComplete?: () => void;
  isRewatch?: boolean; // If true, user is re-watching from settings
}

export default function WalkthroughScreen({ onComplete, isRewatch = false }: WalkthroughProps) {
  const [currentPage, setCurrentPage] = useState(0);
  const router = useRouter();
  const { markWalkthroughSeen } = useAuth();

  const totalPages = 6;
  const progressPercentage = ((currentPage + 1) / totalPages) * 100;

  const pages = [
    // Page 1: App Overview
    {
      title: "Welcome to Flopp!",
      subtitle: "Your social media platform to connect and share",
      content: (
        <View style={styles.pageContent}>
          <View style={styles.iconGrid}>
            <View style={styles.iconItem}>
              <View style={[styles.iconCircle, { backgroundColor: '#333' }]}>
                <Feather name="home" size={24} color="#6D28D9" />
              </View>
              <Text style={styles.iconLabel}>Home</Text>
              <Text style={styles.iconDesc}>Your social feed</Text>
            </View>
            
            <View style={styles.iconItem}>
              <View style={[styles.iconCircle, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="account-group" size={24} color="#6D28D9" />
              </View>
              <Text style={styles.iconLabel}>Friends</Text>
              <Text style={styles.iconDesc}>Manage connections</Text>
            </View>
            
            <View style={styles.iconItem}>
              <View style={[styles.iconCircle, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="plus" size={24} color="#6D28D9" />
              </View>
              <Text style={styles.iconLabel}>Post</Text>
              <Text style={styles.iconDesc}>Share your thoughts</Text>
            </View>
            
            <View style={styles.iconItem}>
              <View style={[styles.iconCircle, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="bell" size={24} color="#6D28D9" />
              </View>
              <Text style={styles.iconLabel}>Notifications</Text>
              <Text style={styles.iconDesc}>Stay updated</Text>
            </View>

            <View style={styles.iconItem}>
              <View style={[styles.iconCircle, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="account-circle" size={24} color="#6D28D9" />
              </View>
              <Text style={styles.iconLabel}>Profile</Text>
              <Text style={styles.iconDesc}>Your personal space</Text>
            </View>
          </View>
          
          <Text style={styles.pageDescription}>
            Navigate between these sections using the tabs at the bottom of your screen.
          </Text>
        </View>
      )
    },
    
    // Page 2: Dual Feed System
    {
      title: "Two Feeds, One App",
      subtitle: "Discover content from friends and the community",
      content: (
        <View style={styles.pageContent}>
          <View style={styles.featureGrid}>
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="account-group" size={20} color="#6D28D9" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>My Friends Feed</Text>
                <Text style={styles.featureDesc}>Posts only from your friends</Text>
              </View>
            </View>
            
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="earth" size={20} color="#6D28D9" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>Main Feed</Text>
                <Text style={styles.featureDesc}>Posts from the entire community</Text>
              </View>
            </View>
            
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="eye-off" size={20} color="#6D28D9" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>Smart Filtering</Text>
                <Text style={styles.featureDesc}>Posts disappear once you've seen them</Text>
              </View>
            </View>
            
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="heart" size={20} color="#6D28D9" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>Like & Engage</Text>
                <Text style={styles.featureDesc}>Show appreciation for content you enjoy</Text>
              </View>
            </View>
          </View>
          
          <Text style={styles.pageDescription}>
            Switch between "My Friends" and "Main" feeds using the tabs at the top of your home screen. Posts automatically disappear once you've viewed them to keep your feed fresh.
          </Text>
        </View>
      )
    },
    
    // Page 3: Creating Posts & Polls
    {
      title: "Share Your Thoughts",
      subtitle: "Create posts, polls, and engage with your community",
      content: (
        <View style={styles.pageContent}>
          <View style={styles.featureGrid}>
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="plus-circle" size={20} color="#6D28D9" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>Create Posts</Text>
                <Text style={styles.featureDesc}>Share text updates with your followers</Text>
              </View>
            </View>
            
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="camera" size={20} color="#6D28D9" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>Add Media</Text>
                <Text style={styles.featureDesc}>Include photos in your posts</Text>
              </View>
            </View>
            
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="poll" size={20} color="#6D28D9" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>Create Polls</Text>
                <Text style={styles.featureDesc}>Ask questions and get community feedback</Text>
              </View>
            </View>
            
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="pencil" size={20} color="#6D28D9" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>Edit Posts</Text>
                <Text style={styles.featureDesc}>Update your posts anytime</Text>
              </View>
            </View>
          </View>
          
          <Text style={styles.pageDescription}>
            Tap the plus button to create new posts. Add polls to engage your community and get instant feedback on questions that matter to you.
          </Text>
        </View>
      )
    },
    
    // Page 4: Chat & Messaging
    {
      title: "Stay Connected",
      subtitle: "Chat with friends and start conversations",
      content: (
        <View style={styles.pageContent}>
          <View style={styles.featureGrid}>
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="message" size={20} color="#6D28D9" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>Direct Messages</Text>
                <Text style={styles.featureDesc}>Chat privately with your friends</Text>
              </View>
            </View>
            
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="plus-circle" size={20} color="#6D28D9" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>Start New Chat</Text>
                <Text style={styles.featureDesc}>Begin conversations with anyone</Text>
              </View>
            </View>
            
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="check-all" size={20} color="#6D28D9" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>Read Receipts</Text>
                <Text style={styles.featureDesc}>See when messages are delivered and read</Text>
              </View>
            </View>
            
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="account-multiple" size={20} color="#6D28D9" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>Friend Requests</Text>
                <Text style={styles.featureDesc}>Manage incoming friend requests</Text>
              </View>
            </View>
          </View>
          
          <Text style={styles.pageDescription}>
            Use the chat icon to start conversations. If you're friends, messages go directly to their inbox. If not, they'll receive a chat request first.
          </Text>
        </View>
      )
    },
    
    // Page 5: Advanced Features
    {
      title: "Advanced Features",
      subtitle: "Bookmark, feedback, and more",
      content: (
        <View style={styles.pageContent}>
          <View style={styles.featureGrid}>
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="bookmark" size={20} color="#6D28D9" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>Bookmark Posts</Text>
                <Text style={styles.featureDesc}>Save posts to read later</Text>
              </View>
            </View>
            
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="comment-multiple" size={20} color="#6D28D9" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>Comment & Discuss</Text>
                <Text style={styles.featureDesc}>Join conversations with friends</Text>
              </View>
            </View>
            
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="lightbulb" size={20} color="#6D28D9" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>Feedback Board</Text>
                <Text style={styles.featureDesc}>Share ideas and report issues</Text>
              </View>
            </View>
            
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="account-search" size={20} color="#6D28D9" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>View Profiles</Text>
                <Text style={styles.featureDesc}>Explore friend profiles and their posts</Text>
              </View>
            </View>
          </View>
          
          <Text style={styles.pageDescription}>
            Bookmark posts you want to revisit, leave comments to engage with content, and use the feedback board to help improve the app.
          </Text>
        </View>
      )
    },
    
    // Page 6: Getting Started
    {
      title: "You're All Set!",
      subtitle: "Start exploring and connecting",
      content: (
        <View style={styles.pageContent}>
          <View style={styles.featureGrid}>
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="rocket" size={20} color="#6D28D9" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>Create Your First Post</Text>
                <Text style={styles.featureDesc}>Share something with the community</Text>
              </View>
            </View>
            
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="account-search" size={20} color="#6D28D9" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>Find Friends</Text>
                <Text style={styles.featureDesc}>Connect with people you know</Text>
              </View>
            </View>
            
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="message" size={20} color="#6D28D9" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>Start Chatting</Text>
                <Text style={styles.featureDesc}>Begin conversations with friends</Text>
              </View>
            </View>
            
            <View style={styles.featureItem}>
              <View style={[styles.featureIcon, { backgroundColor: '#333' }]}>
                <MaterialCommunityIcons name="cog" size={20} color="#6D28D9" />
              </View>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>Customize Profile</Text>
                <Text style={styles.featureDesc}>Update your profile information</Text>
              </View>
            </View>
          </View>
          
          <Text style={styles.pageDescription}>
            Welcome to Flopp! Start by creating your first post, finding friends to connect with, or exploring the different feeds. You can always return to this walkthrough from your Profile settings.
          </Text>
        </View>
      )
    }
  ];

  const handleNext = () => {
    if (currentPage < totalPages - 1) {
      setCurrentPage(currentPage + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrevious = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleComplete = async () => {
    try {
      if (onComplete) {
        onComplete();
      } else if (isRewatch) {
        await markWalkthroughSeen();
        router.back();
      } else {
        await markWalkthroughSeen();
        router.replace('/(protected)/home/friends');
      }
    } catch (error) {
      console.error('Error completing walkthrough:', error);
      Alert.alert('Error', 'Failed to complete walkthrough. Please try again.');
      
      if (onComplete) {
        onComplete();
      } else if (isRewatch) {
        await markWalkthroughSeen();
        router.back();
      } else {
        await markWalkthroughSeen();
        router.replace('/(protected)/home/friends');
      }
    }
  };



  return (
    <View style={styles.container}>
             {/* Header with progress bar */}
       <View style={styles.header}>
         <View style={styles.progressContainer}>
           <View style={styles.progressBar}>
             <View style={[styles.progressFill, { width: `${progressPercentage}%` }]} />
           </View>
           <Text style={styles.progressText}>{currentPage + 1} of {totalPages}</Text>
         </View>
       </View>

      {/* Page content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>{pages[currentPage].title}</Text>
        <Text style={styles.subtitle}>{pages[currentPage].subtitle}</Text>
        {pages[currentPage].content}
      </ScrollView>

      {/* Navigation buttons */}
      <View style={styles.footer}>
        <TouchableOpacity 
          onPress={handlePrevious}
          style={[styles.navButton, styles.secondaryButton]}
          disabled={currentPage === 0}
        >
          <Text style={[styles.navButtonText, styles.secondaryButtonText, currentPage === 0 && styles.disabledText]}>
            Previous
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={handleNext}
          style={[styles.navButton, styles.primaryButton]}
        >
          <Text style={[styles.navButtonText, styles.primaryButtonText]}>
            {currentPage === totalPages - 1 ? 'Get Started' : 'Next'}
          </Text>
        </TouchableOpacity>
      </View>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  progressContainer: {
    flex: 1,
    marginRight: 20,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#333',
    borderRadius: 2,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#6D28D9',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 12,
    color: '#999',
  },
  skipButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  skipText: {
    fontSize: 16,
    color: '#6D28D9',
    fontWeight: '500',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    marginBottom: 32,
  },
  pageContent: {
    flex: 1,
  },
  
  // Page 1: Icon grid
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  iconItem: {
    width: '45%',
    alignItems: 'center',
    marginBottom: 24,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  iconDesc: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
  
  // Feature lists
  featureList: {
    marginBottom: 24,
  },
  featureGrid: {
    marginBottom: 24,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 4,
  },
  featureDesc: {
    fontSize: 14,
    color: '#999',
  },
  
  // Page 3: Swipe demo
  swipeDemo: {
    alignItems: 'center',
    marginBottom: 32,
  },
  swipeCard: {
    width: 280,
    height: 160,
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  swipeCardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 8,
  },
  swipeCardAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 4,
  },
  swipeCardDate: {
    fontSize: 14,
    color: '#999',
  },
  categoryRow: {
    flexDirection: 'row',
    gap: 12,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '500',
  },
  instructionList: {
    marginBottom: 24,
  },
  instructionItem: {
    fontSize: 14,
    color: '#fff',
    marginBottom: 8,
    lineHeight: 20,
  },
  
  // Page 4: Analytics demo
  analyticsDemo: {
    alignItems: 'center',
    marginBottom: 32,
  },
  chartContainer: {
    alignItems: 'center',
  },
  donutChart: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 12,
    borderColor: '#ff4444',
    borderTopColor: '#4caf50',
    borderRightColor: '#4caf50',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  chartLabel: {
    fontSize: 12,
    color: '#999',
  },
  chartValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  chartLegend: {
    alignItems: 'flex-start',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  legendText: {
    fontSize: 14,
    color: '#fff',
  },
  
  // Common
  pageDescription: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    lineHeight: 20,
  },
  
  // Footer navigation
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingBottom: 40,
  },
  navButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    marginHorizontal: 8,
  },
  primaryButton: {
    backgroundColor: '#6D28D9',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#333',
  },
  navButtonText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  primaryButtonText: {
    color: '#fff',
  },
  secondaryButtonText: {
    color: '#fff',
  },
  disabledText: {
    color: '#555',
  },
});