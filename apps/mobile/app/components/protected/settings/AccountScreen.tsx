import { View, Text, TextInput, StyleSheet, TouchableOpacity, ScrollView, Alert, Switch } from 'react-native'
import React, { useEffect, useState } from 'react'
import { useAuth } from '../../../contexts/authContext'
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics'
import { useRouter } from 'expo-router'
import { handleNameChange, handleUsernameChange, handlePrivacyChange } from './updateUser'
import { handleEmailChange } from './changeEmail'
import AsyncStorage from '@react-native-async-storage/async-storage'

interface AccountScreenProps {
  onClose?: () => void;
  onChangePassword?: () => void;
}

export default function AccountScreen({ onClose, onChangePassword }: AccountScreenProps) {
    const { user, updateUser } = useAuth()
    const router = useRouter()
    const [name, setName] = useState(user?.name || '')
    const [username, setUsername] = useState(user?.username || '')
    const [usernameCountdown, setUsernameCountdown] = useState<string>('')
    const [canChangeUsername, setCanChangeUsername] = useState(true)
    const [isPrivateAccount, setIsPrivateAccount] = useState(user?.isPrivateAccount || false)
    
    useEffect(() => {
        setName(user?.name || '')
        setUsername(user?.username || '')
        setIsPrivateAccount(user?.isPrivateAccount || false)
    }, [user?.name, user?.username, user?.isPrivateAccount])

    useEffect(() => {
        // Calculate username change cooldown
        if (user?.usernameChangedAt) {
            const changedAt = new Date(user.usernameChangedAt);
            const nextChangeDate = new Date(changedAt);
            nextChangeDate.setDate(nextChangeDate.getDate() + 14);
            
            const now = new Date();
            if (now < nextChangeDate) {
                const daysRemaining = Math.ceil((nextChangeDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                setUsernameCountdown(`You can change your username again in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}`);
                setCanChangeUsername(false);
            } else {
                setUsernameCountdown('');
                setCanChangeUsername(true);
            }
        } else {
            setUsernameCountdown('');
            setCanChangeUsername(true);
        }
    }, [user?.usernameChangedAt])
    // Email hidden from settings
    

    const handleBack = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        if (onClose) {
            onClose();
        }
    }

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={handleBack}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color="#6D28D9" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Account</Text>
                <View style={styles.headerSpacer} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
                <View style={styles.innerContainer}>
                    {/* Account Section */}
                    <View style={styles.section}>
                        <View style={[styles.inputContainer, styles.firstInputContainer]}>
                            <Text style={styles.inputLabel}>Name</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="Name"
                                placeholderTextColor="#666"
                                value={name}
                                onChangeText={setName}
                                onSubmitEditing={() => {
                                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                    handleNameChange(name);
                                }}
                            />
                        </View>
                        
                        <View style={styles.inputContainer}>
                            <Text style={styles.inputLabel}>Username</Text>
                            <View style={[styles.usernameContainer, !canChangeUsername && styles.usernameContainerDisabled]}>
                                <Text style={styles.atSymbol}>@</Text>
                                <TextInput
                                    style={[styles.usernameInput, !canChangeUsername && styles.usernameInputDisabled]}
                                    placeholder="username"
                                    placeholderTextColor="#666"
                                    value={username}
                                    onChangeText={(text) => canChangeUsername && setUsername(text.toLowerCase())}
                                    onSubmitEditing={async () => {
                                        if (!canChangeUsername) return;
                                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                        const updated = await handleUsernameChange(username);
                                        if (updated) {
                                            setUsername(updated.username || username.toLowerCase())
                                            await updateUser({ 
                                                username: updated.username || username.toLowerCase(),
                                                usernameChangedAt: updated.usernameChangedAt
                                            })
                                        }
                                    }}
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    maxLength={20}
                                    editable={canChangeUsername}
                                />
                            </View>
                            {usernameCountdown ? (
                                <Text style={styles.countdownText}>{usernameCountdown}</Text>
                            ) : null}
                        </View>
                        {/* Email field removed from Account screen */}
                        <TouchableOpacity 
                            style={styles.inputContainer} 
                            onPress={() => {
                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                if (!user) {
                                    Alert.alert("Password change not allowed", "You cannot change your password because you are logged in with a social account.")
                                    return
                                }
                                if (onChangePassword) {
                                    onChangePassword();
                                }
                            }}
                        >
                            <Text style={styles.inputLabel}>Password</Text>
                            <View style={styles.passwordContainer}>
                                <Text style={styles.passwordText}>••••••••••••</Text>
                                <MaterialCommunityIcons name="chevron-right" size={20} color="#666" />
                            </View>
                        </TouchableOpacity>
                    </View>

                    {/* Account Privacy Section */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Account Privacy</Text>
                        <View style={styles.privacyContainer}>
                            <TouchableOpacity
                                style={styles.privacyTextContainer}
                                activeOpacity={0.7}
                                onPress={() => {
                                    const next = !isPrivateAccount;
                                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                    Alert.alert(
                                        next ? 'Make Account Private' : 'Make Account Public',
                                        next
                                            ? 'Only your friends will be able to see your profile and posts. Are you sure you want to continue?'
                                            : 'Anyone will be able to see your profile and posts. Are you sure you want to continue?',
                                        [
                                            { text: 'Cancel', style: 'cancel' },
                                            {
                                                text: 'Continue',
                                                onPress: async () => {
                                                    const ok = await handlePrivacyChange(next);
                                                    if (ok) {
                                                        setIsPrivateAccount(next);
                                                        await updateUser({ isPrivateAccount: next });
                                                    }
                                                }
                                            }
                                        ]
                                    );
                                }}
                            >
                                <Text style={styles.privacyLabel}>Private Account</Text>
                                <Text style={styles.privacyDescription}>
                                    {isPrivateAccount ? 'Only friends can see your profile and posts' : 'Anyone can see your profile and posts'}
                                </Text>
                            </TouchableOpacity>
                            <Switch
                                value={isPrivateAccount}
                                onValueChange={(next) => {
                                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                    Alert.alert(
                                        next ? 'Make Account Private' : 'Make Account Public',
                                        next
                                            ? 'Only your friends will be able to see your profile and posts. Are you sure you want to continue?'
                                            : 'Anyone will be able to see your profile and posts. Are you sure you want to continue?',
                                        [
                                            { text: 'Cancel', style: 'cancel' },
                                            {
                                                text: 'Continue',
                                                onPress: async () => {
                                                    const ok = await handlePrivacyChange(next);
                                                    if (ok) {
                                                        setIsPrivateAccount(next);
                                                        await updateUser({ isPrivateAccount: next });
                                                    }
                                                }
                                            }
                                        ]
                                    );
                                }}
                                trackColor={{ false: '#767577', true: '#6D28D9' }}
                                thumbColor={isPrivateAccount ? '#fff' : '#f4f3f4'}
                                ios_backgroundColor="#3e3e3e"
                            />
                        </View>
                    </View>

                    {/* Account Info Section */}
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Account Information</Text>
                        <View style={styles.infoContainer}>
                            <Text style={styles.infoLabel}>Phone Number</Text>
                            <Text style={styles.infoValue}>{user?.phoneNumber || 'Not provided'}</Text>
                        </View>
                        <View style={styles.infoContainer}>
                            <Text style={styles.infoLabel}>Member Since</Text>
                            <Text style={styles.infoValue}>
                                {user?.createdAt 
                                    ? new Date(user.createdAt).toLocaleDateString('en-US', { 
                                        month: 'long', 
                                        year: 'numeric' 
                                      })
                                    : 'Unknown'
                                }
                            </Text>
                        </View>
                    </View>
                </View>
            </ScrollView>


        </View>
    )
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
        backgroundColor: '#000',
        borderBottomWidth: 1,
        borderBottomColor: '#333',
    },
    backButton: {
        padding: 8,
        borderRadius: 20,
        backgroundColor: '#333',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: '600',
        color: '#fff',
    },
    headerSpacer: {
        width: 40,
    },
    scrollContainer: {
        flexGrow: 1,
        paddingBottom: 20,
    },
    innerContainer: {
        paddingHorizontal: 20,
    },
    section: {
        marginBottom: 30,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#fff',
        marginBottom: 15,
        marginTop: 10,
    },
    inputContainer: {
        marginBottom: 16,
    },
    firstInputContainer: {
        marginTop: 20,
    },
    inputLabel: {
        fontSize: 16,
        fontWeight: '500',
        color: '#fff',
        marginBottom: 8,
    },
    input: {
        backgroundColor: '#1a1a1a',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 16,
        borderWidth: 1,
        borderColor: '#333',
        color: '#fff',
    },
    passwordContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#1a1a1a',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderWidth: 1,
        borderColor: '#333',
    },
    passwordText: {
        fontSize: 16,
        color: '#9ca3af',
    },
    usernameContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1a1a1a',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderWidth: 1,
        borderColor: '#333',
    },
    atSymbol: {
        fontSize: 16,
        color: '#6D28D9',
        marginRight: 5,
    },
    usernameInput: {
        flex: 1,
        fontSize: 16,
        color: '#fff',
        padding: 0,
    },
    usernameContainerDisabled: {
        backgroundColor: '#0a0a0a',
        borderColor: '#222',
    },
    usernameInputDisabled: {
        color: '#666',
    },
    countdownText: {
        fontSize: 12,
        color: '#f59e0b',
        marginTop: 4,
        fontStyle: 'italic',
    },
    infoContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#1a1a1a',
        paddingVertical: 16,
        paddingHorizontal: 20,
        borderRadius: 12,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#333',
    },
    infoLabel: {
        fontSize: 16,
        fontWeight: '500',
        color: '#fff',
    },
    infoValue: {
        fontSize: 16,
        color: '#9ca3af',
    },
    modalCloseButton: {
        position: 'absolute',
        top: 15,
        right: 15,
        zIndex: 1,
        padding: 8,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    modalCloseText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#fff',
    },
    privacyContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#1a1a1a',
        paddingVertical: 16,
        paddingHorizontal: 20,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#333',
    },
    privacyTextContainer: {
        flex: 1,
        marginRight: 16,
    },
    privacyLabel: {
        fontSize: 16,
        fontWeight: '500',
        color: '#fff',
        marginBottom: 4,
    },
    privacyDescription: {
        fontSize: 14,
        color: '#9ca3af',
        lineHeight: 18,
    },
}) 