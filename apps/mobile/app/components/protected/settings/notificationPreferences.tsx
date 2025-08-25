import React, { useEffect, useState } from 'react'
import { View, Text, StyleSheet, Alert, TouchableOpacity } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'

type NotificationPreferencesProps = {
  onClose: () => void;
}

type NotificationLevel = 'none' | 'messages_only' | 'all';

export default function NotificationPreferences({ onClose }: NotificationPreferencesProps) {
    const [selectedLevel, setSelectedLevel] = useState<NotificationLevel>('all')
    const [loading, setLoading] = useState<boolean>(true)
    useEffect(() => {
        (async () => {
            try {
                const token = await AsyncStorage.getItem('authToken')
                if (!token) { setLoading(false); return }
                const resp = await fetch('https://server.flopp.app/api/auth/me', {
                    headers: { 'Authorization': `Bearer ${token}` }
                })
                const data = await resp.json()
                const lvl = (data?.user?.notificationPreferences || 'all') as NotificationLevel
                setSelectedLevel(lvl)
            } catch {}
            finally { setLoading(false) }
        })()
    }, [])


    const notificationOptions = [
        { 
            value: 'none', 
            label: 'None', 
            description: 'No push notifications will be sent'
        },
        { 
            value: 'messages_only', 
            label: 'Messages only', 
            description: 'Only receive notifications for direct messages'
        },
        { 
            value: 'all', 
            label: 'All notifications', 
            description: 'Includes mentions, likes, comments, and more'
        },
    ] as const;

    const handleSave = async () => {
        try {
            const token = await AsyncStorage.getItem('authToken');
            if (!token) {
                Alert.alert("Error", "Authentication token not found. Please log in again.");
                return;
            }

            const response = await fetch(`https://server.flopp.app/api/user/notification-preferences`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ level: selectedLevel })
            })
            
            if (response.ok) {
                Alert.alert("Success", "Notification preferences updated successfully!", [
                    { text: "OK", onPress: onClose }
                ])
            } else {
                const data = await response.json()
                Alert.alert("Error", data.message || "Failed to update preferences.")
            }
        } catch (err: any) {
            Alert.alert('Network Error', err.message)
        }
    }

    const handleCancel = () => {
        onClose()
    }

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Notification Preferences</Text>
            <Text style={styles.subtitle}>Choose what types of notifications you'd like to receive.</Text>
            
            <View style={styles.optionsContainer}>
                {loading ? null : notificationOptions.map((option) => (
                    <TouchableOpacity
                        key={option.value}
                        style={[
                            styles.optionButton,
                            selectedLevel === option.value && styles.selectedOption
                        ]}
                        onPress={() => setSelectedLevel(option.value)}
                    >
                        <View style={styles.optionContent}>
                            <Text style={[
                                styles.optionLabel,
                                selectedLevel === option.value && styles.selectedLabel
                            ]}>
                                {option.label}
                            </Text>
                            <Text style={styles.optionDescription}>
                                {option.description}
                            </Text>
                        </View>
                        <View style={[
                            styles.radioButton,
                            selectedLevel === option.value && styles.radioButtonSelected
                        ]}>
                            {selectedLevel === option.value && (
                                <View style={styles.radioButtonInner} />
                            )}
                        </View>
                    </TouchableOpacity>
                ))}
            </View>

            <View style={styles.buttonContainer}>
                <TouchableOpacity onPress={handleCancel} style={[styles.button, styles.cancelButton]}>
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleSave} style={[styles.button, styles.saveButton]}>
                    <Text style={styles.saveButtonText}>Save</Text>
                </TouchableOpacity>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    title: {
        marginTop: 20,
        fontSize: 28,
        fontWeight: '600',
        textAlign: 'center',
        color: '#fff',
    },
    subtitle: {
        marginTop: 10,
        textAlign: 'center',
        marginBottom: 25,
        color: '#9ca3af',
        lineHeight: 20,
    },
    optionsContainer: {
        width: '100%',
        marginBottom: 30,
    },
    optionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#1a1a1a',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 2,
        borderColor: '#333',
    },
    selectedOption: {
        backgroundColor: '#1a1a1a',
        borderColor: '#6D28D9',
    },
    optionContent: {
        flex: 1,
        marginRight: 12,
    },
    optionLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
    selectedLabel: {
        color: '#6D28D9',
    },
    optionDescription: {
        fontSize: 14,
        color: '#9ca3af',
        marginTop: 4,
        lineHeight: 18,
    },
    radioButton: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 2,
        borderColor: '#666',
        alignItems: 'center',
        justifyContent: 'center',
    },
    radioButtonSelected: {
        borderColor: '#6D28D9',
    },
    radioButtonInner: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#6D28D9',
    },
    buttonContainer: {
        flexDirection: 'row',
        gap: 12,
        marginBottom: 20,
    },
    button: {
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 50,
        minWidth: 80,
        alignItems: 'center',
    },
    cancelButton: {
        backgroundColor: '#374151',
    },
    saveButton: {
        backgroundColor: '#6D28D9',
    },
    cancelButtonText: {
        color: '#9ca3af',
        fontWeight: '500',
    },
    saveButtonText: {
        color: 'white',
        fontWeight: '500',
    },
}) 