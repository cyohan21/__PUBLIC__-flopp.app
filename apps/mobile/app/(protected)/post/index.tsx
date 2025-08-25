import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  TextInput, 
  ScrollView,
  Alert,
  Image
} from 'react-native';
import { Modal } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/authContext';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { checkDailyPostLimit, incrementDailyPostCount } from '../../services/postLimitService';
import { uploadMultipleMedia, MediaItem as FirebaseMediaItem } from '../../services/firebaseStorage';
import { createPost } from '../../services/postService';
// Removed GPS-based location in favor of manual picker
import friendService, { SearchUser } from '../../services/friendService';
import PollCreator, { PollData } from '../../components/post/PollCreator';

const MAX_CHARACTERS = 300;

interface MediaItem {
  uri: string;
  type: 'image' | 'video';
  duration?: number; // For videos
}

interface PostScreenProps {
  onClose?: () => void;
}

export default function PostScreen({ onClose }: PostScreenProps) {
  const { user } = useAuth();
  const [postText, setPostText] = useState('');
  const [selectedMedia, setSelectedMedia] = useState<MediaItem[]>([]);
  const [isPosting, setIsPosting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState('');
  const textInputRef = useRef<TextInput>(null);

  // Mention state
  const [showMentionList, setShowMentionList] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionStartIndex, setMentionStartIndex] = useState<number | null>(null);
  const [mentionResults, setMentionResults] = useState<SearchUser[]>([]);
  const [mentionLoading, setMentionLoading] = useState(false);
  const mentionDebounceRef = useRef<any>(null);

  // Post type state
  const [postType, setPostType] = useState<'regular' | 'poll'>('regular');
  const [pollData, setPollData] = useState<PollData | null>(null);
  
  // Save states for switching between post types
  const [savedRegularText, setSavedRegularText] = useState('');
  const [savedPollText, setSavedPollText] = useState('');

  const [postLocation, setPostLocation] = useState<{ latitude: number; longitude: number; name?: string } | null>(null);
  const [isLocationModalVisible, setLocationModalVisible] = useState(false);
  const [locationQuery, setLocationQuery] = useState('');

  type Place = { id: string; name: string; latitude: number; longitude: number };
  const [searchResults, setSearchResults] = useState<Place[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchAbortRef = useRef<AbortController | null>(null);

  const OTTAWA_BBOX = { minLat: 45.2, maxLat: 45.6, minLon: -76.1, maxLon: -75.3 };
  const isWithinOttawa = (lat: number, lon: number) => (
    lat >= OTTAWA_BBOX.minLat && lat <= OTTAWA_BBOX.maxLat &&
    lon >= OTTAWA_BBOX.minLon && lon <= OTTAWA_BBOX.maxLon
  );

  useEffect(() => {
    if (!isLocationModalVisible) return;
    if (locationQuery.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const controller = new AbortController();
    if (searchAbortRef.current) searchAbortRef.current.abort();
    searchAbortRef.current = controller;

    const timeoutId = setTimeout(async () => {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=15&q=${encodeURIComponent(locationQuery)}&viewbox=${OTTAWA_BBOX.minLon},${OTTAWA_BBOX.maxLat},${OTTAWA_BBOX.maxLon},${OTTAWA_BBOX.minLat}&bounded=1`;
        const response = await fetch(url, {
          headers: {
            'Accept-Language': 'en',
            'User-Agent': 'floppapp/1.0 (location-search)'
          },
          signal: controller.signal as any
        });
        const data = await response.json();
        const results: Place[] = (Array.isArray(data) ? data : []).filter((item: any) => {
          const lat = parseFloat(item.lat);
          const lon = parseFloat(item.lon);
          const addr = item.address || {};
          const ottawaNamed = [addr.city, addr.town, addr.county, addr.state_district]
            .filter(Boolean)
            .some((s: string) => String(s).toLowerCase().includes('ottawa'));
          const displayOk = String(item.display_name || '').toLowerCase().includes('ottawa');
          return isWithinOttawa(lat, lon) || ottawaNamed || displayOk;
        }).map((item: any) => {
          const nameParts = String(item.display_name || '').split(',').map((s: string) => s.trim());
          const shortName = nameParts.slice(0, 2).join(', ');
          return {
            id: String(item.place_id),
            name: shortName || String(item.display_name),
            latitude: parseFloat(item.lat),
            longitude: parseFloat(item.lon)
          } as Place;
        });
        setSearchResults(results);
      } catch (e) {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [locationQuery, isLocationModalVisible]);

  const remainingChars = MAX_CHARACTERS - postText.length;
  const isRegularValid = (postText.trim().length > 0 || selectedMedia.length > 0) && !!postLocation;
  const isPostValid = postType === 'poll' 
    ? (pollData !== null)
    : isRegularValid;
  const hasContent = postType === 'poll' 
    ? (postText.trim().length > 0 || pollData !== null)
    : (postText.trim().length > 0 || selectedMedia.length > 0);

  const handlePostTypeChange = (type: 'regular' | 'poll') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    // Save current text based on current post type
    if (postType === 'regular') {
      setSavedRegularText(postText);
    } else {
      setSavedPollText(postText);
    }
    
    // Switch post type
    setPostType(type);
    
    // Restore saved text for the new post type
    if (type === 'regular') {
      setPostText(savedRegularText);
      setPollData(null); // Clear poll data when switching to regular post
      // keep any previously selected location
    } else {
      setPostText(savedPollText);
      setSelectedMedia([]); // Clear media when switching to poll (polls can't have media)
      setPostLocation(null); // polls do not require a location
    }
  };

  const handleImagePicker = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    try {
      // Request media library permissions
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Photo Library Access Required', 'Flopp needs access to your photo library to let you select images and videos for your posts. Please enable this permission in your device settings.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        allowsEditing: false, // Disable editing to allow multiple selection
        quality: 1,
        videoMaxDuration: 60, // 1 minute max for videos
        allowsMultipleSelection: true,
        selectionLimit: 10, // Allow up to 10 items
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const newMediaItems: MediaItem[] = [];
        let hasInvalidVideo = false;
        
        // Process all selected assets
        for (const asset of result.assets) {
          const mediaItem: MediaItem = {
            uri: asset.uri,
            type: asset.type === 'video' ? 'video' : 'image',
            duration: asset.duration ? Math.floor(asset.duration / 1000) : undefined
          };
          
          // Check video duration (should be 60 seconds or less)
          if (mediaItem.type === 'video' && mediaItem.duration && mediaItem.duration > 60) {
            hasInvalidVideo = true;
            continue; // Skip this video
          }
          
          newMediaItems.push(mediaItem);
        }
        
        // Show alert if any videos were too long
        if (hasInvalidVideo) {
          Alert.alert('Some Videos Skipped', 'Videos longer than 1 minute were not added. Please select shorter videos or trim them before uploading.');
        }
        
        // Add new media items to existing selection (up to 10 total)
        setSelectedMedia(prev => {
          const combined = [...prev, ...newMediaItems];
          if (combined.length > 10) {
            Alert.alert('Media Limit Reached', `You can only have up to 10 images or videos per post. Only the first ${10 - prev.length} items were added.`);
            return combined.slice(0, 10);
          }
          return combined;
        });
      }
    } catch (error) {
      console.error('Error picking media:', error);
      Alert.alert('Error', 'Failed to pick media. Please try again.');
    }
  };

  const handleCamera = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    try {
      // Request camera permissions
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Camera Access Required', 'Flopp needs access to your camera to let you take photos and videos for your posts. Please enable this permission in your device settings.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images', 'videos'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 1,
        videoMaxDuration: 60, // 1 minute max for videos
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        const mediaItem: MediaItem = {
          uri: asset.uri,
          type: asset.type === 'video' ? 'video' : 'image',
          duration: asset.duration ? Math.floor(asset.duration / 1000) : undefined
        };
        
        if (mediaItem.type === 'video') {
          // Check video duration (should be 60 seconds or less)
          if (mediaItem.duration && mediaItem.duration > 60) {
            Alert.alert('Video Too Long', 'Videos must be 1 minute or shorter. Please select a shorter video or trim it before uploading.');
            return;
          }
          // Replace all media with just this video (only one video allowed)
          setSelectedMedia([mediaItem]);
        } else {
          // Add image to existing media (up to 10 total media items)
          setSelectedMedia(prev => {
            if (prev.length >= 10) {
              Alert.alert('Media Limit Reached', 'You can only add up to 10 images or videos per post.');
              return prev;
            }
            return [...prev, mediaItem];
          });
        }
      }
    } catch (error) {
      console.error('Error using camera:', error);
      Alert.alert('Error', 'Failed to use camera. Please try again.');
    }
  };

  const handleSetLocation = () => {
    setLocationModalVisible(true);
  };


  const removeMedia = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedMedia(prev => prev.filter((_, i) => i !== index));
  };

  const formatDuration = (duration: number) => {
    const minutes = Math.floor(duration / 60);
    const seconds = Math.floor(duration % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleCancel = () => {
    if (hasContent) {
      Alert.alert(
        'Discard post?',
        'You have unsaved changes. Are you sure you want to discard this post?',
        [
          { text: 'Keep editing', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => {
              setPostText('');
              setSelectedMedia([]);
              setPollData(null);
              setSavedRegularText(''); // Clear saved text
              setSavedPollText(''); // Clear saved text
              setPostType('regular');
              textInputRef.current?.blur();
              onClose?.();
            }
          }
        ]
      );
    } else {
      onClose?.();
    }
  };

  const handlePost = async () => {
    if (!isPostValid || !user) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setIsPosting(true);
    setUploadProgress(0);
    setUploadStatus('');

    try {
      // Check daily post limit
      const limitCheck = await checkDailyPostLimit();
      if (!limitCheck.canPost) {
        Alert.alert('Daily Limit Reached', limitCheck.message || 'You have reached your daily posting limit.');
        setIsPosting(false);
        return;
      }

      let mediaUrls: string[] = [];
      
      // Upload media files if any
      if (selectedMedia.length > 0) {
        setUploadStatus('Uploading media...');
        const postId = `post_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
        
        try {
          mediaUrls = await uploadMultipleMedia(
            selectedMedia,
            user.id,
            postId,
            (progress, currentFile, totalFiles) => {
              setUploadProgress(progress);
              setUploadStatus(`Uploading ${currentFile}/${totalFiles} files...`);
            }
          );
          setUploadStatus('Upload complete!');
        } catch (uploadError) {
          console.error('Media upload failed:', uploadError);
          Alert.alert('Upload Failed', 'Failed to upload media. Please try again.');
          setIsPosting(false);
          return;
        }
      }

      // Create post with text and media URLs
      setUploadStatus('Creating post...');
      
      const postData = {
        text: postText.trim(),
        mediaUrls: mediaUrls,
        poll: postType === 'poll' && pollData ? {
          question: pollData.question,
          options: pollData.options,
          allowMultipleVotes: pollData.allowMultipleVotes
        } : undefined,
        location: postType === 'regular' && postLocation ? {
          latitude: postLocation.latitude,
          longitude: postLocation.longitude,
          name: postLocation.name
        } : undefined,
      };
      
      console.log('Post data to send to backend:', postData);
      
      // Call the actual backend API
      const result = await createPost(postData);
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to create post');
      }
      
      // Increment daily post count on successful post
      await incrementDailyPostCount();
      
      Alert.alert('Success!', 'Your post has been shared with your friends.', [
        { text: 'OK', onPress: () => {
          setPostText('');
          setSelectedMedia([]);
          setUploadProgress(0);
          setUploadStatus('');
          setPollData(null);
          setPostType('regular');
          setSavedRegularText(''); // Clear saved text
          setSavedPollText(''); // Clear saved text
          textInputRef.current?.blur();
          onClose?.(); // Close the modal after successful post
        }}
      ]);
    } catch (error) {
      console.error('Post creation failed:', error);
      Alert.alert('Error', 'Failed to create post. Please try again.');
    } finally {
      setIsPosting(false);
    }
  };

  const handleTextChange = (text: string) => {
    if (text.length <= MAX_CHARACTERS) {
      setPostText(text);
      // Simple mention trigger detection: look at the current token at the end
      const lastAt = text.lastIndexOf('@');
      const lastSpace = Math.max(text.lastIndexOf(' '), text.lastIndexOf('\n'));
      const isToken = lastAt > -1 && lastAt >= lastSpace;
      const token = isToken ? text.substring(lastAt + 1) : '';

      if (isToken && token.length >= 1) {
        setMentionStartIndex(lastAt);
        setMentionQuery(token);
        setShowMentionList(true);
      } else {
        setShowMentionList(false);
        setMentionQuery('');
        setMentionStartIndex(null);
      }
    }
  };

  // Fetch mention suggestions with debounce
  useEffect(() => {
    if (!showMentionList || !mentionQuery.trim()) {
      setMentionResults([]);
      setMentionLoading(false);
      return;
    }
    setMentionLoading(true);
    if (mentionDebounceRef.current) clearTimeout(mentionDebounceRef.current);
    mentionDebounceRef.current = setTimeout(async () => {
      try {
        const results = await friendService.searchUsers(mentionQuery.trim());
        setMentionResults(results || []);
      } catch (e) {
        setMentionResults([]);
      } finally {
        setMentionLoading(false);
      }
    }, 200);
    return () => mentionDebounceRef.current && clearTimeout(mentionDebounceRef.current);
  }, [mentionQuery, showMentionList]);

  const handleSelectMention = (userToInsert: SearchUser) => {
    if (mentionStartIndex === null) return;
    const before = postText.substring(0, mentionStartIndex);
    const after = postText.substring(mentionStartIndex + 1 + mentionQuery.length);
    const insertion = `@${userToInsert.username} `;
    const next = `${before}${insertion}${after}`;
    setPostText(next);
    setShowMentionList(false);
    setMentionQuery('');
    setMentionStartIndex(null);
    // focus back
    textInputRef.current?.focus();
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.cancelButton}
          onPress={handleCancel}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Create Post</Text>
        <TouchableOpacity 
          style={[styles.postButton, (!isPostValid || isPosting) && styles.postButtonDisabled]}
          onPress={handlePost}
          disabled={!isPostValid || isPosting}
        >
          <Text style={[styles.postButtonText, (!isPostValid || isPosting) && styles.postButtonTextDisabled]}>
            {isPosting ? 'Posting...' : 'Post'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Upload Progress Indicator */}
      {isPosting && (uploadProgress > 0 || uploadStatus) && (
        <View style={styles.uploadProgressContainer}>
          <Text style={styles.uploadStatusText}>{uploadStatus}</Text>
          {uploadProgress > 0 && (
            <View style={styles.progressBarContainer}>
              <View style={[styles.progressBar, { width: `${uploadProgress}%` }]} />
            </View>
          )}
          <Text style={styles.uploadProgressText}>{Math.round(uploadProgress)}%</Text>
        </View>
      )}

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Location Selector - above user info */}
        {postType === 'regular' && (
          <View style={styles.locationRow}>
            <MaterialCommunityIcons name="map-marker" size={18} color={postLocation ? '#10b981' : '#6D28D9'} />
            <TouchableOpacity onPress={handleSetLocation} style={[styles.locationPill, postLocation && styles.locationPillSet]}>
              <Text style={[styles.locationPillText, postLocation && styles.locationPillTextSet]} numberOfLines={1}>
                {postLocation?.name || 'Add location'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* User Info */}
        <View style={styles.userSection}>
          <View style={styles.profilePicture}>
            {user?.image ? (
              <Image source={{ uri: user.image }} style={{ width: '100%', height: '100%', borderRadius: 24 }} />
            ) : (
              <MaterialCommunityIcons name="account" size={40} color="#6D28D9" />
            )}
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.name || 'User'}</Text>
            <Text style={styles.userHandle}>
              {user?.username ? `@${user.username}` : user?.phoneNumber}
            </Text>
          </View>
        </View>

        {/* Content Input - Text or Poll based on post type */}
        <View style={styles.textSection}>
          {postType === 'regular' ? (
            <>
              <TextInput
                ref={textInputRef}
                style={styles.textInput}
                placeholder="What's happening?"
                placeholderTextColor="#666"
                multiline
                value={postText}
                onChangeText={handleTextChange}
                autoFocus
                textAlignVertical="top"
              />
              {/* Mention suggestions */}
              {showMentionList && (
                <View style={styles.mentionList}>
                  {mentionLoading ? (
                    <Text style={styles.mentionHint}>Searching…</Text>
                  ) : mentionResults.length === 0 ? (
                    <Text style={styles.mentionHint}>No users</Text>
                  ) : (
                    mentionResults.slice(0, 6).map(u => (
                      <TouchableOpacity key={u.id} style={styles.mentionItem} onPress={() => handleSelectMention(u)}>
                        <View style={styles.mentionAvatar}>
                          <MaterialCommunityIcons name="account" size={18} color="#6D28D9" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.mentionName} numberOfLines={1}>{u.name}</Text>
                          <Text style={styles.mentionUsername} numberOfLines={1}>@{u.username}</Text>
                        </View>
                      </TouchableOpacity>
                    ))
                  )}
                </View>
              )}
              
              {/* Character Count */}
              <View style={styles.charCountContainer}>
                <Text style={[
                  styles.charCount,
                  remainingChars < 20 && styles.charCountWarning,
                  remainingChars < 0 && styles.charCountError
                ]}>
                  {remainingChars}
                </Text>
              </View>
            </>
          ) : (
            /* Poll Creator replaces the text input */
            <PollCreator
              onPollChange={setPollData}
              isVisible={true}
              onToggleVisibility={() => {}}
            />
          )}
        </View>

        {/* Selected Media */}
        {selectedMedia.length > 0 && (
          <View style={styles.mediaPreviewContainer}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {selectedMedia.map((media, index) => (
                <View key={index} style={styles.mediaPreview}>
                  {media.type === 'image' ? (
                    <Image source={{ uri: media.uri }} style={styles.previewImage} />
                  ) : (
                    <View style={styles.videoPreviewContainer}>
                      <View style={styles.videoThumbnail}>
                        <MaterialCommunityIcons name="video" size={40} color="#6D28D9" />
                        <Text style={styles.videoLabel}>Video</Text>
                      </View>
                      <View style={styles.videoDurationOverlay}>
                        <MaterialCommunityIcons name="play" size={16} color="#fff" />
                        <Text style={styles.videoDurationText}>
                          {media.duration ? formatDuration(media.duration) : '0:00'}
                        </Text>
                      </View>
                    </View>
                  )}
                  <TouchableOpacity 
                    style={styles.removeMediaButton}
                    onPress={() => removeMedia(index)}
                  >
                    <MaterialCommunityIcons name="close" size={16} color="#fff" />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Post Type Selector */}
        <View style={styles.postTypeSection}>
          <TouchableOpacity
            style={[
              styles.postTypeButton,
              postType === 'regular' && styles.postTypeButtonActive
            ]}
            onPress={() => handlePostTypeChange('regular')}
          >
            <MaterialCommunityIcons 
              name="text" 
              size={20} 
              color={postType === 'regular' ? '#fff' : '#9ca3af'} 
            />
            <Text style={[
              styles.postTypeButtonText,
              postType === 'regular' && styles.postTypeButtonTextActive
            ]}>
              Post
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.postTypeButton,
              postType === 'poll' && styles.postTypeButtonActive
            ]}
            onPress={() => handlePostTypeChange('poll')}
          >
            <MaterialCommunityIcons 
              name="poll" 
              size={20} 
              color={postType === 'poll' ? '#fff' : '#9ca3af'} 
            />
            <Text style={[
              styles.postTypeButtonText,
              postType === 'poll' && styles.postTypeButtonTextActive
            ]}>
              Poll
            </Text>
          </TouchableOpacity>
        </View>

        {/* Media Options for Regular Posts Only */}
        {postType === 'regular' && (
          <View style={styles.mediaSection}>
            <TouchableOpacity 
              style={styles.mediaButton}
              onPress={handleImagePicker}
              disabled={selectedMedia.length >= 10}
            >
              <MaterialCommunityIcons 
                name="image-multiple" 
                size={24} 
                color={selectedMedia.length >= 10 ? "#666" : "#6D28D9"} 
              />
              <Text style={[
                styles.mediaButtonText,
                selectedMedia.length >= 10 && styles.mediaButtonTextDisabled
              ]}>
                Gallery
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.mediaButton}
              onPress={handleCamera}
              disabled={selectedMedia.length >= 10}
            >
              <MaterialCommunityIcons 
                name="camera" 
                size={24} 
                color={selectedMedia.length >= 10 ? "#666" : "#6D28D9"} 
              />
              <Text style={[
                styles.mediaButtonText,
                selectedMedia.length >= 10 && styles.mediaButtonTextDisabled
              ]}>
                Camera
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Caption for Poll Posts */}
        {postType === 'poll' && (
          <View style={styles.captionSection}>
            <TextInput
              style={styles.captionInput}
              placeholder="Add a caption to your poll (optional)..."
              placeholderTextColor="#666"
              multiline
              value={postText}
              onChangeText={handleTextChange}
              maxLength={MAX_CHARACTERS}
            />
            <View style={styles.charCountContainer}>
              <Text style={[
                styles.charCount,
                remainingChars < 20 && styles.charCountWarning,
                remainingChars < 0 && styles.charCountError
              ]}>
                {remainingChars}
              </Text>
            </View>
          </View>
        )}

        {/* Privacy Setting */}
        <View style={styles.privacySection}>
          <MaterialCommunityIcons name="account-group" size={20} color="#6D28D9" />
          <Text style={styles.privacyText}>Everyone can reply</Text>
        </View>
      </ScrollView>

      {/* Manual Location Picker Modal */}
      {postType === 'regular' && (
        <Modal
          visible={isLocationModalVisible}
          animationType="slide"
          transparent
          onRequestClose={() => setLocationModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Choose a location (Ottawa)</Text>
                <TouchableOpacity onPress={() => setLocationModalVisible(false)}>
                  <MaterialCommunityIcons name="close" size={22} color="#aaa" />
                </TouchableOpacity>
              </View>

              <View style={styles.searchRow}>
                <MaterialCommunityIcons name="magnify" size={18} color="#666" />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search places…"
                  placeholderTextColor="#666"
                  value={locationQuery}
                  onChangeText={setLocationQuery}
                  autoFocus
                />
              </View>

              <ScrollView style={{ maxHeight: 320 }}>
                {isSearching ? (
                  <Text style={styles.emptyHint}>Searching…</Text>
                ) : searchResults.length === 0 ? (
                  <Text style={styles.emptyHint}>No Ottawa results</Text>
                ) : (
                  searchResults.map(place => (
                    <TouchableOpacity
                      key={place.id}
                      style={styles.placeItem}
                      onPress={() => {
                        setPostLocation({ latitude: place.latitude, longitude: place.longitude, name: place.name });
                        setLocationModalVisible(false);
                      }}
                    >
                      <MaterialCommunityIcons name="map-marker" size={18} color="#6D28D9" />
                      <Text style={styles.placeName} numberOfLines={1}>{place.name}</Text>
                      {postLocation?.name === place.name && (
                        <MaterialCommunityIcons name="check" size={18} color="#10b981" />
                      )}
                    </TouchableOpacity>
                  ))
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
    paddingTop: 0,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  cancelButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  cancelText: {
    color: '#fff',
    fontSize: 16,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  postButton: {
    backgroundColor: '#6D28D9',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  postButtonDisabled: {
    backgroundColor: '#333',
  },
  postButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  postButtonTextDisabled: {
    color: '#666',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingBottom: 120,
  },
  mentionList: {
    marginTop: 8,
    backgroundColor: '#0d0d0d',
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 12,
    overflow: 'hidden',
  },
  mentionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
    gap: 10,
  },
  mentionAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
  },
  mentionName: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  mentionUsername: {
    color: '#9ca3af',
    fontSize: 12,
  },
  mentionHint: {
    color: '#9ca3af',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  profilePicture: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  userHandle: {
    color: '#666',
    fontSize: 14,
  },
  textSection: {
    marginBottom: 20,
  },
  textInput: {
    color: '#fff',
    fontSize: 20,
    lineHeight: 28,
    minHeight: 120,
    textAlignVertical: 'top',
  },
  charCountContainer: {
    alignItems: 'flex-end',
    marginTop: 8,
  },
  charCount: {
    color: '#666',
    fontSize: 14,
  },
  charCountWarning: {
    color: '#f59e0b',
  },
  charCountError: {
    color: '#ef4444',
  },
  mediaPreviewContainer: {
    marginBottom: 20,
  },
  mediaPreview: {
    position: 'relative',
    marginRight: 12,
  },
  previewImage: {
    width: 100,
    height: 100,
    borderRadius: 12,
  },
  videoPreviewContainer: {
    position: 'relative',
    width: 160,
    height: 120,
    borderRadius: 12,
    overflow: 'hidden',
  },
  videoThumbnail: {
    width: '100%',
    height: '100%',
    backgroundColor: '#1a1a1a',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#6D28D9',
  },
  videoLabel: {
    color: '#6D28D9',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  videoDurationOverlay: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 12,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  videoDurationText: {
    color: '#fff',
    fontSize: 12,
    marginLeft: 4,
    fontWeight: '500',
  },
  removeMediaButton: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  postTypeSection: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    borderRadius: 25,
    padding: 4,
    marginBottom: 20,
  },
  postTypeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 20,
    gap: 8,
  },
  postTypeButtonActive: {
    backgroundColor: '#6D28D9',
  },
  postTypeButtonText: {
    fontSize: 14,
    color: '#9ca3af',
    fontWeight: '500',
  },
  postTypeButtonTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  mediaSection: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#333',
    marginBottom: 20,
  },
  mediaButton: {
    alignItems: 'center',
    padding: 8,
  },
  mediaButtonText: {
    color: '#6D28D9',
    fontSize: 12,
    marginTop: 4,
  },
  mediaButtonTextDisabled: {
    color: '#666',
    fontSize: 12,
    marginTop: 4,
  },
  captionSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    marginBottom: 20,
  },
  captionInput: {
    color: '#fff',
    fontSize: 16,
    lineHeight: 22,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  privacySection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    marginBottom: 20,
  },
  privacyText: {
    color: '#6D28D9',
    fontSize: 14,
    marginLeft: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#0d0d0d',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    borderTopWidth: 1,
    borderColor: '#222',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#111',
    borderWidth: 1,
    borderColor: '#222',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    color: '#fff',
    fontSize: 14,
  },
  placeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#111',
  },
  placeName: {
    flex: 1,
    color: '#fff',
    fontSize: 14,
  },
  emptyHint: {
    color: '#777',
    textAlign: 'center',
    paddingVertical: 16,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 12,
    paddingBottom: 4,
  },
  locationPill: {
    maxWidth: '85%',
    backgroundColor: '#0f0f10',
    borderWidth: 1,
    borderColor: '#222',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  locationPillSet: {
    borderColor: '#10b981',
    backgroundColor: 'rgba(16,185,129,0.08)'
  },
  locationPillText: {
    color: '#6D28D9',
    fontSize: 13,
    fontWeight: '500',
  },
  locationPillTextSet: {
    color: '#10b981',
  },
  uploadProgressContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#1a1a1a',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  uploadStatusText: {
    color: '#6D28D9',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  progressBarContainer: {
    height: 4,
    backgroundColor: '#333',
    borderRadius: 2,
    marginBottom: 8,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#6D28D9',
    borderRadius: 2,
  },
  uploadProgressText: {
    color: '#999',
    fontSize: 12,
    textAlign: 'center',
  },
});