import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, Animated } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { voteOnPoll } from '../../services/postService';

export interface PollOption {
  id: string;
  text: string;
  voteCount: number;
  percentage: number;
  hasUserVoted: boolean;
}

export interface PollData {
  question: string;
  options: PollOption[];
  totalVotes: number;
  allowMultipleVotes: boolean;
  expiresAt?: string;
  hasExpired: boolean;
}

interface PollDisplayProps {
  postId: string;
  poll: PollData;
  onPollUpdate: (updatedPoll: PollData) => void;
  showResultsAlways?: boolean;
}

export default function PollDisplay({ postId, poll, onPollUpdate, showResultsAlways = false }: PollDisplayProps) {
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [isVoting, setIsVoting] = useState(false);
  const [pendingOptionId, setPendingOptionId] = useState<string | null>(null);
  
  // Animation values for poll bars (keep for results animation)
  const barAnimations = useRef<{ [key: string]: Animated.Value }>({}).current;

  // Initialize animations for each option
  useEffect(() => {
    poll.options.forEach(option => {
      if (!barAnimations[option.id]) {
        barAnimations[option.id] = new Animated.Value(0);
      }
    });
  }, [poll.options]);

  // Sync local selection with server-voted options whenever poll changes
  useEffect(() => {
    const currentVotes = poll.options
      .filter(option => option.hasUserVoted)
      .map(option => option.id);
    setSelectedOptions(currentVotes);
  }, [poll]);

  // Animate bars when poll data changes or when always showing results (detail)
  useEffect(() => {
    const hasUserVoted = poll.options.some(option => option.hasUserVoted);
    const showBars = hasUserVoted || poll.hasExpired || showResultsAlways;
    if (showBars) {
      poll.options.forEach((option, index) => {
        // Stagger the animation for each bar
        setTimeout(() => {
          Animated.spring(barAnimations[option.id], {
            toValue: option.percentage,
            useNativeDriver: false,
            tension: 80,
            friction: 8,
          }).start();
        }, index * 100);
      });
    }
  }, [poll, showResultsAlways]);

  const hasUserVoted = poll.options.some(option => option.hasUserVoted);
  const showResults = hasUserVoted || poll.hasExpired;
  const canVote = !poll.hasExpired && !isVoting;

  const handleOptionPress = (optionId: string) => {
    if (!canVote) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (poll.allowMultipleVotes) {
      // For multiple votes: allow toggling any option
      setSelectedOptions(prev => (prev.includes(optionId) ? prev.filter(id => id !== optionId) : [...prev, optionId]));
      return;
    }

    // Single choice – do not change local selection until server responds; update all at once
    setPendingOptionId(optionId);
    handleVote([optionId]);
  };

  const handleVote = async (optionIds: string[]) => {
    if (!canVote) return;
    
    // Allow empty array for removing all votes in multiple vote polls
    if (optionIds.length === 0 && !poll.allowMultipleVotes) return;

    setIsVoting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      const result = await voteOnPoll(postId, optionIds);
      
      if (result.success && result.poll) {
        // Update local state immediately
        onPollUpdate(result.poll);
        // Update selected options to match the new vote state
        const newVotes = result.poll.options
          .filter(option => option.hasUserVoted)
          .map(option => option.id);
        setSelectedOptions(newVotes);
      } else {
        throw new Error(result.error || 'Failed to vote');
      }
    } catch (error) {
      console.error('Error voting on poll:', error);
      Alert.alert('Error', 'Failed to submit vote. Please try again.');
    } finally {
      setIsVoting(false);
      setPendingOptionId(null);
    }
  };

  const getTimeUntilExpiry = (): string => {
    if (!poll.expiresAt) return '';
    
    const now = new Date();
    const expiry = new Date(poll.expiresAt);
    const diffMs = expiry.getTime() - now.getTime();
    
    if (diffMs <= 0) return 'Expired';
    
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffDays > 0) {
      return `${diffDays} day${diffDays !== 1 ? 's' : ''} left`;
    } else if (diffHours > 0) {
      return `${diffHours} hour${diffHours !== 1 ? 's' : ''} left`;
    } else {
      const diffMinutes = Math.floor(diffMs / (1000 * 60));
      return `${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} left`;
    }
  };

  return (
    <View style={styles.container}>
      {/* Question */}
      <Text style={styles.question}>{poll.question}</Text>

      {/* Options */}
      <View style={styles.optionsContainer}>
        {poll.options.map((option) => {
          const isSelected = selectedOptions.includes(option.id);
          // In results view, rely solely on server state; in selection (multi-vote) view, use local selection
          const votedVisual = showResults ? option.hasUserVoted : isSelected;

          return (
            <TouchableOpacity
              key={option.id}
              style={[
                styles.optionButton,
                (showResults ? styles.optionButtonResults : null),
                (votedVisual ? styles.optionButtonVoted : null),
                (!showResults && isSelected ? styles.optionButtonSelected : null),
                (!canVote ? styles.optionButtonDisabled : null)
              ]}
              onPress={() => handleOptionPress(option.id)}
              disabled={!canVote}
            >
              <View style={styles.optionContent}>
                <Text style={[
                  styles.optionText,
                  (votedVisual ? styles.optionTextVoted : null),
                  (!showResults && isSelected ? styles.optionTextSelected : null)
                ]}>
                  {option.text}
                </Text>
                
                <View style={styles.optionStats}>
                  {showResults && (
                    <>
                      <Text style={styles.optionVoteCount}>
                        {option.voteCount}
                      </Text>
                      <Text style={styles.optionPercentage}>
                        {option.percentage}%
                      </Text>
                    </>
                  )}
                  {votedVisual && (
                    <MaterialCommunityIcons 
                      name="check" 
                      size={16} 
                      color={isSelected ? "#10b981" : "#6D28D9"} 
                    />
                  )}
                </View>
              </View>
              
              {showResults && (
                <View 
                  style={[styles.optionBar, { width: `${option.percentage}%` }]} 
                />
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Vote Button for Multiple Choice */}
      {poll.allowMultipleVotes && canVote && (() => {
        const currentVotes = poll.options
          .filter(option => option.hasUserVoted)
          .map(option => option.id);
        const hasChanges = JSON.stringify(selectedOptions.sort()) !== JSON.stringify(currentVotes.sort());
        
        return hasChanges && (
          <TouchableOpacity
            style={[styles.voteButton, isVoting && styles.voteButtonDisabled]}
            onPress={() => handleVote(selectedOptions)}
            disabled={isVoting}
          >
            <Text style={styles.voteButtonText}>
              {isVoting ? 'Updating...' : selectedOptions.length > 0 ? `Update Vote (${selectedOptions.length})` : 'Remove Votes'}
            </Text>
          </TouchableOpacity>
        );
      })()}

      {/* Poll Stats */}
      <View style={styles.statsContainer}>
        <Text style={styles.statsText}>
          {poll.totalVotes} vote{poll.totalVotes !== 1 ? 's' : ''}
        </Text>
        {poll.allowMultipleVotes && (
          <Text style={styles.statsText}>• Multiple votes allowed</Text>
        )}
        {poll.expiresAt && (
          <Text style={[styles.statsText, poll.hasExpired && styles.expiredText]}>
            • {getTimeUntilExpiry()}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 12,
    padding: 16,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  question: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
    lineHeight: 22,
  },
  optionsContainer: {
    gap: 8,
    marginBottom: 12,
  },
  optionButton: {
    position: 'relative',
    backgroundColor: '#333',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#444',
    overflow: 'hidden',
  },
  optionButtonResults: {
    backgroundColor: '#2a2a2a',
  },
  optionButtonVoted: {
    borderColor: '#6D28D9',
    backgroundColor: '#2a1f3d',
  },
  optionButtonSelected: {
    borderColor: '#6D28D9',
    backgroundColor: '#2a1f3d',
  },
  optionButtonDisabled: {
    opacity: 0.6,
  },
  optionContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 2,
  },
  optionText: {
    fontSize: 14,
    color: '#fff',
    flex: 1,
    marginRight: 8,
  },
  optionTextVoted: {
    fontWeight: '600',
    color: '#fff',
  },
  optionTextSelected: {
    color: '#fff',
    fontWeight: '500',
  },
  optionStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  optionVoteCount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9ca3af',
    minWidth: 20,
    textAlign: 'right',
  },
  optionPercentage: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  optionBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    backgroundColor: 'rgba(109, 40, 217, 0.2)',
    zIndex: 1,
  },
  voteButton: {
    backgroundColor: '#6D28D9',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  voteButtonDisabled: {
    backgroundColor: '#444',
  },
  voteButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  statsText: {
    fontSize: 12,
    color: '#9ca3af',
  },
  expiredText: {
    color: '#ef4444',
  },
});