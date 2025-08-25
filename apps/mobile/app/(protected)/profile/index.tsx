import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, Image, RefreshControl, Alert } from 'react-native'
import React, { useState, useEffect } from 'react'
import { useAuth } from '../../contexts/authContext'
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router'
import * as Haptics from 'expo-haptics'
import * as ImagePicker from 'expo-image-picker'
import SettingsScreen from '../../components/protected/settings/SettingsScreen'
import PostDetail from '../../components/profile/PostDetail'
import BookmarksScreen from '../../components/profile/BookmarksScreen'
import { getPosts } from '../../services/postService'
import friendService from '../../services/friendService'
import followService from '../../services/followService'
import PostItem from '../../components/feed/PostItem'
import { uploadProfilePictureToBackend } from '../../services/backendUploadService'

const formatPhoneNumber = (phoneNumber?: string) => {
    if (!phoneNumber) return '';
    
    // Remove all non-digit characters
    const cleaned = phoneNumber.replace(/\D/g, '');
    
    // Remove country code if present (assuming +1 for US/Canada)
    const digits = cleaned.startsWith('1') && cleaned.length === 11 ? cleaned.slice(1) : cleaned;
    
    // Format as (XXX) XXX-XXXX
    if (digits.length === 10) {
        return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
    }
    
    // Return original if not 10 digits
    return phoneNumber;
};

export default function ProfileScreen() {
    const { user, updateUser } = useAuth()
    const router = useRouter()
    const [showSettings, setShowSettings] = useState(false)
    const [showPostDetail, setShowPostDetail] = useState(false)
    const [selectedPostId, setSelectedPostId] = useState<string | null>(null)
    const [userPosts, setUserPosts] = useState<any[]>([])
    const [friendsCount, setFriendsCount] = useState(0)
    const [followersCount, setFollowersCount] = useState(0)
    const [followingCount, setFollowingCount] = useState(0)
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [uploadingPicture, setUploadingPicture] = useState(false)
    const [uploadProgress, setUploadProgress] = useState(0)
    const [showBookmarks, setShowBookmarks] = useState(false)

    const fetchUserPosts = async () => {
        if (!user?.id) return;
        
        try {
            setLoading(true);
            const response = await getPosts(1, 20, user.id); // Get posts for this specific user
            if (response.success && response.posts) {
                setUserPosts(response.posts);
            }
        } catch (error) {
            console.error('Error fetching user posts:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchFriendsCount = async () => {
        try {
            const friends = await friendService.getFriends();
            setFriendsCount(friends.length);
        } catch (error) {
            console.error('Error fetching friends count:', error);
        }
    };

    const fetchFollowCounts = async () => {
        try {
            const counts = await followService.getCounts();
            setFollowersCount(counts.followers);
            setFollowingCount(counts.following);
        } catch (e) {
            setFollowersCount(0);
            setFollowingCount(0);
        }
    };

    const onRefresh = async () => {
        setRefreshing(true);
        await Promise.all([fetchUserPosts(), fetchFriendsCount(), fetchFollowCounts()]);
        setRefreshing(false);
    };

    useEffect(() => {
        fetchUserPosts();
        fetchFriendsCount();
        fetchFollowCounts();
    }, [user?.id]);

    const handleSettings = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setShowSettings(true);
    }

    const handlePostPress = (postId: string) => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setSelectedPostId(postId);
        setShowPostDetail(true);
    }

    const handleLikeChange = (postId: string, isLiked: boolean, likeCount: number) => {
        setUserPosts(prev => prev.map(p => p._id === postId ? { ...p, isLikedByCurrentUser: isLiked, likeCount } : p));
    }

    const showImagePicker = () => {
        pickImage('library');
    }

    const handleFriendsPress = () => {
        if (!user?.id) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.push(`/user-friends?userId=${user.id}&userName=${encodeURIComponent(user.name || 'User')}`)
    }

    const handleBookmarksPress = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setShowBookmarks(true);
    }

    const pickImage = async (source: 'camera' | 'library') => {
        try {
            // Request permissions
            const { status } = source === 'camera' 
                ? await ImagePicker.requestCameraPermissionsAsync()
                : await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (status !== 'granted') {
                Alert.alert('Permission denied', `Camera/Photo library permission is required to update your profile picture.`);
                return;
            }

            // Launch image picker with smaller size and quality
            const result = source === 'camera'
                ? await ImagePicker.launchCameraAsync({
                    mediaTypes: ['images'],
                    allowsEditing: true,
                    aspect: [1, 1],
                    quality: 0.3,
                    base64: false,
                    exif: false,
                })
                : await ImagePicker.launchImageLibraryAsync({
                    mediaTypes: ['images'],
                    allowsEditing: true,
                    aspect: [1, 1],
                    quality: 0.3,
                    base64: false,
                    exif: false,
                });

            if (!result.canceled && result.assets[0] && user?.id) {
                const imageUri = result.assets[0].uri;
                await uploadProfilePicture(imageUri);
            }
        } catch (error) {
            console.error('Error picking image:', error);
            Alert.alert('Error', 'Failed to pick image. Please try again.');
        }
    }

    const uploadProfilePicture = async (imageUri: string) => {
        if (!user?.id) return;

        try {
            setUploadingPicture(true);
            setUploadProgress(0);

            const result = await uploadProfilePictureToBackend(
                imageUri,
                (progress) => setUploadProgress(progress)
            );

            if (result.success && result.imageUrl && result.user) {
                // Update user context with new image and any other updated fields
                await updateUser({ image: result.imageUrl });
                Alert.alert('Success', 'Profile picture updated successfully!');
            } else {
                Alert.alert('Error', result.error || 'Failed to update profile picture');
            }
        } catch (error) {
            console.error('Error uploading profile picture:', error);
            Alert.alert('Error', 'Failed to upload profile picture. Please try again.');
        } finally {
            setUploadingPicture(false);
            setUploadProgress(0);
        }
    }

    return (
        <View style={{backgroundColor: '#000', flex: 1}}>
            <ScrollView 
                contentContainerStyle={styles.scrollContainer}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor="#6D28D9"
                        colors={["#6D28D9"]}
                    />
                }
            >
                <View style={styles.innerContainer}>
                    {/* Header with Settings Icon */}
                    <View style={styles.header}>
                        <Text style={styles.title}>Profile</Text>
                        <TouchableOpacity 
                            style={styles.settingsButton}
                            onPress={handleSettings}
                        >
                            <MaterialCommunityIcons name="cog" size={24} color="#6D28D9" />
                        </TouchableOpacity>
                    </View>

                    {/* Profile Picture */}
                    <TouchableOpacity 
                        style={styles.profilePictureContainer}
                        onPress={showImagePicker}
                        disabled={uploadingPicture}
                        activeOpacity={0.8}
                    >
                        <View style={styles.profilePicture}>
                            {user?.image ? (
                                <Image 
                                    source={{ uri: user.image }} 
                                    style={styles.profileImage}
                                />
                            ) : (
                                <MaterialCommunityIcons name="account" size={60} color="#6D28D9" />
                            )}
                            {uploadingPicture && (
                                <View style={styles.uploadOverlay}>
                                    <Text style={styles.uploadText}>{Math.round(uploadProgress)}%</Text>
                                </View>
                            )}
                        </View>
                        {!uploadingPicture && (
                            <TouchableOpacity
                                style={styles.editBadge}
                                onPress={showImagePicker}
                                activeOpacity={0.8}
                            >
                                <MaterialCommunityIcons name="plus" size={18} color="#fff" />
                            </TouchableOpacity>
                        )}
                    </TouchableOpacity>

                    {/* User Info */}
                    <View style={styles.userInfoSection}>
                        <Text style={styles.userName}>{user?.name || 'User Name'}</Text>
                        <Text style={styles.userEmail}>
                            {user?.username ? `@${user.username}` : formatPhoneNumber(user?.phoneNumber)}
                        </Text>
                    </View>

                    {/* Profile Stats: Posts, Followers, Following */}
                    <View style={styles.statsSection}>
                        <View style={styles.statItem}>
                            <Text style={styles.statNumber}>{userPosts.length}</Text>
                            <Text style={styles.statLabel}>Posts</Text>
                        </View>
                        <View style={styles.statDivider} />
                        <View style={styles.statItem}>
                            <Text style={styles.statNumber}>{followersCount}</Text>
                            <Text style={styles.statLabel}>Followers</Text>
                        </View>
                        <View style={styles.statDivider} />
                        <View style={styles.statItem}>
                            <Text style={styles.statNumber}>{followingCount}</Text>
                            <Text style={styles.statLabel}>Following</Text>
                        </View>
                    </View>

                    {/* Posts Section */}
                    <View style={styles.postsSection}>
                        <View style={styles.postsSectionHeader}>
                            <Text style={styles.postsSectionTitle}>My Posts</Text>
                            <TouchableOpacity 
                                style={styles.bookmarkButton}
                                onPress={handleBookmarksPress}
                                activeOpacity={0.7}
                            >
                                <MaterialCommunityIcons name="bookmark-outline" size={24} color="#6D28D9" />
                            </TouchableOpacity>
                        </View>
                        
                        {loading ? (
                            <View style={styles.loadingContainer}>
                                <Text style={styles.loadingText}>Loading posts...</Text>
                            </View>
                        ) : userPosts.length === 0 ? (
                            <View style={styles.emptyContainer}>
                                <MaterialCommunityIcons name="post-outline" size={48} color="#666" />
                                <Text style={styles.emptyText}>No posts yet</Text>
                                <Text style={styles.emptySubtext}>Share your first post to get started!</Text>
                            </View>
                        ) : (
                            <View>
                                {userPosts.map((post) => (
                                    <PostItem
                                        key={post._id}
                                        post={post}
                                        onPostPress={handlePostPress}
                                        onUserPress={() => {}}
                                        onLikeChange={handleLikeChange}
                                        friendIds={new Set()}
                                    />
                                ))}
                            </View>
                        )}
                    </View>
                </View>
            </ScrollView>

            {/* Settings Modal */}
            <Modal
                visible={showSettings}
                animationType="slide"
                presentationStyle="fullScreen"
                onRequestClose={() => setShowSettings(false)}
            >
                <SettingsScreen onClose={() => setShowSettings(false)} />
            </Modal>

            {/* Post Detail Modal */}
            <PostDetail 
                postId={selectedPostId}
                visible={showPostDetail}
                onClose={() => {
                    setShowPostDetail(false);
                    setSelectedPostId(null);
                }}
            />

            {/* Bookmarks Modal */}
            <Modal
                visible={showBookmarks}
                animationType="slide"
                presentationStyle="fullScreen"
                onRequestClose={() => setShowBookmarks(false)}
            >
                <BookmarksScreen onClose={() => setShowBookmarks(false)} />
            </Modal>
        </View>
    )
}

const styles = StyleSheet.create({
    scrollContainer: {
        flexGrow: 1,
        paddingTop: 70,
        paddingBottom: 20,
        backgroundColor: '#000'
    },
    innerContainer: {
        width: '100%',
        alignItems: 'center',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        paddingHorizontal: 20,
        marginBottom: 30,
    },
    title: {
        fontSize: 32,
        fontWeight: '600',
        color: '#fff',
    },
    settingsButton: {
        padding: 8,
        borderRadius: 20,
        backgroundColor: '#333',
    },
    profilePictureContainer: {
        position: 'relative',
        marginBottom: 20,
    },
    profilePicture: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: '#333',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    profileImage: {
        width: '100%',
        height: '100%',
        borderRadius: 60,
    },
    uploadOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 60,
    },
    uploadText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    editBadge: {
        position: 'absolute',
        bottom: 2,
        right: 2,
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: '#6D28D9',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: '#000',
        zIndex: 2,
    },
    userInfoSection: {
        alignItems: 'center',
        marginBottom: 30,
    },
    userName: {
        fontSize: 24,
        fontWeight: '600',
        color: '#fff',
        marginBottom: 5,
    },
    userEmail: {
        fontSize: 16,
        color: '#9ca3af',
    },
    statsSection: {
        flexDirection: 'row',
        backgroundColor: '#1a1a1a',
        borderRadius: 999,
        paddingVertical: 12,
        paddingHorizontal: 30,
        marginBottom: 30,
        width: '90%',
    },
    statItem: {
        flex: 1,
        alignItems: 'center',
    },
    statNumber: {
        fontSize: 24,
        fontWeight: '700',
        color: '#6D28D9',
        marginBottom: 5,
    },
    statLabel: {
        fontSize: 14,
        color: '#9ca3af',
    },
    statDivider: {
        width: 1,
        backgroundColor: '#444',
        marginHorizontal: 10,
    },
    postsSection: {
        width: '100%',
        paddingHorizontal: 20,
        marginTop: 30,
    },
    postsSectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    postsSectionTitle: {
        fontSize: 24,
        fontWeight: '600',
        color: '#fff',
    },
    bookmarkButton: {
        padding: 8,
        borderRadius: 20,
        backgroundColor: '#333',
    },
    loadingContainer: {
        alignItems: 'center',
        paddingVertical: 40,
    },
    loadingText: {
        color: '#666',
        fontSize: 16,
    },
    emptyContainer: {
        alignItems: 'center',
        paddingVertical: 40,
    },
    emptyText: {
        color: '#666',
        fontSize: 18,
        fontWeight: '500',
        marginTop: 16,
    },
    emptySubtext: {
        color: '#444',
        fontSize: 14,
        marginTop: 8,
        textAlign: 'center',
    },
    postsGrid: {},
    postCard: {},
    postImage: {},
    postTextOnly: {},
    postOverlay: {},
    postStats: {},
    postStat: {},
    postStatText: {},
    multiMediaIndicator: {},
    multiMediaText: {},
})