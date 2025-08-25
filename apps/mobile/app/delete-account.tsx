import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native'
import React, { useState } from 'react'
import { useAuth } from './contexts/authContext'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import * as Haptics from 'expo-haptics'
import AsyncStorage from '@react-native-async-storage/async-storage'

export default function DeleteAccountScreen() {
    const { user, logout } = useAuth()
    const router = useRouter()
    const [loading, setLoading] = useState(false)

    const handleBack = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        router.back()
    }

    const handleDeleteAccount = async () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        
        Alert.alert(
            'Final Warning',
            'This action cannot be undone. All your data will be permanently deleted.',
            [
                {
                    text: 'Cancel',
                    style: 'cancel',
                },
                {
                    text: 'Delete Account',
                    style: 'destructive',
                    onPress: async () => {
                        setLoading(true)
                        try {
                            const response = await fetch('https://server.flopp.app/api/auth/delete-user', {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${await AsyncStorage.getItem('authToken')}`
                                }
                            })

                            console.log('Delete account response status:', response.status)
                            console.log('Delete account response headers:', response.headers)

                            if (response.ok) {
                                await logout()
                                Alert.alert(
                                    'Account Deleted',
                                    'Your account has been permanently removed.',
                                    [
                                        {
                                            text: 'OK',
                                            onPress: () => router.replace('/')
                                        }
                                    ]
                                )
                            } else {
                                // Get the response text first to debug
                                const responseText = await response.text()
                                console.log('Delete account error response text:', responseText)
                                
                                try {
                                    const data = JSON.parse(responseText)
                                    Alert.alert('Error', data.message || 'Failed to delete account. Please try again.')
                                } catch (parseError) {
                                    console.error('Failed to parse response as JSON:', parseError)
                                    Alert.alert('Error', `Server error (${response.status}): ${responseText.substring(0, 100)}`)
                                }
                            }
                        } catch (error: any) {
                            console.error('Delete account error:', error)
                            Alert.alert('Error', 'Network error. Please check your connection and try again.')
                        } finally {
                            setLoading(false)
                        }
                    }
                }
            ],
            { cancelable: true }
        )
    }

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={handleBack}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color="#6D28D9" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Delete Account</Text>
                <View style={styles.headerSpacer} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
                <View style={styles.content}>
                    {/* Warning Icon */}
                    <View style={styles.warningIconContainer}>
                        <MaterialCommunityIcons name="alert-circle" size={80} color="#e91717" />
                    </View>

                    {/* Title */}
                    <Text style={styles.title}>Delete Your Account</Text>
                    
                    {/* Warning Text */}
                    <Text style={styles.warningText}>
                        This action is permanent and cannot be undone. All your data will be permanently deleted.
                    </Text>

                    {/* What will be deleted */}
                    <View style={styles.deletionSection}>
                        <Text style={styles.sectionTitle}>What will be deleted:</Text>
                        <View style={styles.deletionList}>
                            <View style={styles.deletionItem}>
                                <MaterialCommunityIcons name="account" size={20} color="#e91717" />
                                <Text style={styles.deletionText}>Your profile and account information</Text>
                            </View>
                            <View style={styles.deletionItem}>
                                <MaterialCommunityIcons name="message" size={20} color="#e91717" />
                                <Text style={styles.deletionText}>All your messages and conversations</Text>
                            </View>
                            <View style={styles.deletionItem}>
                                <MaterialCommunityIcons name="image" size={20} color="#e91717" />
                                <Text style={styles.deletionText}>All your posts and media</Text>
                            </View>
                            <View style={styles.deletionItem}>
                                <MaterialCommunityIcons name="cog" size={20} color="#e91717" />
                                <Text style={styles.deletionText}>Your preferences and settings</Text>
                            </View>
                        </View>
                    </View>

                    {/* Alternative Options */}
                    <View style={styles.alternativesSection}>
                        <Text style={styles.sectionTitle}>Consider these alternatives:</Text>
                        <TouchableOpacity 
                            style={styles.alternativeButton}
                            onPress={() => {
                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                router.back()
                            }}
                        >
                            <MaterialCommunityIcons name="logout" size={20} color="#6D28D9" />
                            <Text style={styles.alternativeText}>Log out instead</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                            style={styles.alternativeButton}
                            onPress={() => {
                                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                router.push('/')
                            }}
                        >
                            <MaterialCommunityIcons name="home" size={20} color="#6D28D9" />
                            <Text style={styles.alternativeText}>Go back to home</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Delete Button */}
                    <TouchableOpacity 
                        style={[styles.deleteButton, loading && styles.deleteButtonDisabled]}
                        onPress={handleDeleteAccount}
                        disabled={loading}
                    >
                        <MaterialCommunityIcons name="delete" size={24} color="white" />
                        <Text style={styles.deleteButtonText}>
                            {loading ? 'Deleting...' : 'Delete Account Permanently'}
                        </Text>
                    </TouchableOpacity>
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
        paddingBottom: 40,
    },
    content: {
        paddingHorizontal: 20,
        paddingTop: 20,
    },
    warningIconContainer: {
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#e91717',
        textAlign: 'center',
        marginBottom: 20,
    },
    warningText: {
        fontSize: 16,
        color: '#fff',
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: 30,
    },
    deletionSection: {
        marginBottom: 30,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#fff',
        marginBottom: 15,
    },
    deletionList: {
        backgroundColor: '#1a1a1a',
        borderRadius: 12,
        padding: 20,
        borderWidth: 1,
        borderColor: '#333',
    },
    deletionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    deletionText: {
        fontSize: 14,
        color: '#fff',
        marginLeft: 12,
        flex: 1,
    },
    alternativesSection: {
        marginBottom: 40,
    },
    alternativeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1a1a1a',
        paddingVertical: 16,
        paddingHorizontal: 20,
        borderRadius: 12,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#6D28D9',
    },
    alternativeText: {
        fontSize: 16,
        fontWeight: '500',
        color: '#6D28D9',
        marginLeft: 12,
    },
    deleteButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#e91717',
        paddingVertical: 18,
        paddingHorizontal: 20,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#e91717',
    },
    deleteButtonDisabled: {
        backgroundColor: '#666',
        borderColor: '#666',
    },
    deleteButtonText: {
        fontSize: 18,
        fontWeight: '600',
        color: 'white',
        marginLeft: 12,
    },
}) 