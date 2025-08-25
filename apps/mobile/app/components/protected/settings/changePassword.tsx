import React, { useState } from 'react'
import { View, Text, StyleSheet, TextInput, Alert, TouchableOpacity, ScrollView } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'

type ChangePasswordProps = {
  onClose: () => void;
}

export default function ChangePassword({ onClose }: ChangePasswordProps) {
    const [oldPassword, setOldPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmNewPassword, setConfirmNewPassword] = useState('')

    const hasUppercase = /[A-Z]/.test(newPassword);
    const hasLowercase = /[a-z]/.test(newPassword);
    const hasSymbol = /[^a-zA-Z0-9]/.test(newPassword);

    const HandleChange = async () => {
        if (!oldPassword || !newPassword || !confirmNewPassword) {
            Alert.alert('Error', 'Please fill in all fields.')
            return
        }
        if (newPassword !== confirmNewPassword) {
            Alert.alert('Error', 'New password must match the confirmation.')
            return
        }
        if (newPassword.length < 8) {
            Alert.alert("Error", "Password must be at least 8 characters long.")
            return
        }

        if (!hasUppercase || !hasLowercase || !hasSymbol) {
            Alert.alert("Error", "Password must contain at least one uppercase letter, one lowercase letter, and one symbol.")
            return
        }
        
        try {
            const response = await fetch(`https://server.flopp.app/api/auth/change-password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    currentPassword: oldPassword, 
                    newPassword, 
                    revokeOtherSessions: true
                })
            })
            
            if (response.ok) {
                Alert.alert("Success", "Password changed successfully!", [
                    { text: "OK", onPress: onClose }
                ])
            } else {
                const data = await response.json()
                if (data.message.includes('Invalid password')) {
                    Alert.alert('Error', 'The current password you entered is incorrect.')
                    return
                }
                Alert.alert("Error", data.message || "Failed to change password.")
            }
        } catch (err: any) {
            Alert.alert('Network Error', err.message)
        }
    }

    const handleBack = () => {
        onClose()
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={handleBack}>
                    <MaterialCommunityIcons name="arrow-left" size={24} color="#6D28D9" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Change Password</Text>
                <View style={styles.headerSpacer} />
            </View>

            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                <Text style={styles.subtitle}>Enter your current password and choose a new secure password.</Text>
            
            <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Current Password</Text>
                <TextInput
                    style={styles.input}
                    placeholderTextColor={'#999'}
                    placeholder={'Enter your current password'}
                    value={oldPassword}
                    onChangeText={setOldPassword}
                    secureTextEntry
                />
            </View>
            
            <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>New Password</Text>
                <TextInput
                    style={styles.input}
                    placeholderTextColor={'#999'}
                    placeholder={'Enter your new password'}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    secureTextEntry
                />
            </View>
            
            <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Confirm New Password</Text>
                <TextInput
                    style={styles.input}
                    placeholderTextColor={'#999'}
                    placeholder={'Confirm your new password'}
                    value={confirmNewPassword}
                    onChangeText={setConfirmNewPassword}
                    secureTextEntry
                />
            </View>

            {/* Password Requirements */}
            <View style={styles.requirementsContainer}>
                <Text style={styles.requirementsTitle}>Password Requirements:</Text>
                <Text style={[styles.requirement, newPassword.length >= 8 && styles.requirementMet]}>
                    • At least 8 characters
                </Text>
                <Text style={[styles.requirement, hasUppercase && styles.requirementMet]}>
                    • One uppercase letter
                </Text>
                <Text style={[styles.requirement, hasLowercase && styles.requirementMet]}>
                    • One lowercase letter
                </Text>
                <Text style={[styles.requirement, hasSymbol && styles.requirementMet]}>
                    • One symbol
                </Text>
            </View>

            <View style={styles.footer}>
                <TouchableOpacity onPress={HandleChange} style={styles.saveButton}>
                    <Text style={styles.saveButtonText}>Save Changes</Text>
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
    scrollContent: {
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 30,
    },
    subtitle: {
        textAlign: 'center',
        marginBottom: 25,
        color: '#9ca3af',
        lineHeight: 20,
    },
    inputContainer: {
        width: '100%',
        marginBottom: 20,
    },
    inputLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
        marginBottom: 8,
    },
    input: {
        borderRadius: 12,
        width: '100%',
        height: 48,
        backgroundColor: '#1a1a1a',
        paddingHorizontal: 16,
        fontSize: 16,
        borderWidth: 1,
        borderColor: '#333',
        color: '#fff',
    },
    requirementsContainer: {
        width: '100%',
        backgroundColor: '#1a1a1a',
        borderRadius: 12,
        padding: 16,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: '#333',
    },
    requirementsTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#fff',
        marginBottom: 8,
    },
    requirement: {
        fontSize: 14,
        color: '#9ca3af',
        marginBottom: 4,
    },
    requirementMet: {
        color: '#22c55e',
    },
    saveButton: {
        backgroundColor: '#6D28D9',
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    saveButtonText: {
        color: 'white',
        fontWeight: '600',
        fontSize: 16,
    },
    footer: {
        marginTop: 10,
    }
})