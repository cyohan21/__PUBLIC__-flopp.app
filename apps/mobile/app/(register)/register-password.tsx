import { useState } from 'react'
import { View, StyleSheet, Text, TextInput, TouchableOpacity, Alert } from 'react-native'
import { router } from 'expo-router'
import { useRegister } from '../contexts/registerContext'
import { useFonts } from 'expo-font'
import { Ionicons } from '@expo/vector-icons'
import { getAuth, signInWithPhoneNumber } from '@react-native-firebase/auth'

export default function PasswordScreen() {
    const { registerData, setRegisterData } = useRegister()
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [confirm, setConfirm] = useState<any | null>(null);

    const [fontsLoaded] = useFonts({
        'CatamaranExtraBold': require('../../assets/fonts/Catamaran-ExtraBold.ttf'),
    });

    const handleContinue = async () => {
        if (!password || !confirmPassword) {
            Alert.alert("Please fill in the required fields.")
            return
        }
        if (password !== confirmPassword) {
            Alert.alert("Passwords do not match.")
            return
        }
        if (password.length < 6) {
            Alert.alert("Password must be at least 6 characters long.")
            return
        }

        setLoading(true)
        try {
            // Format phone number for Firebase (ensure it has + prefix)
            let firebasePhoneNumber = registerData.phone;
            if (!firebasePhoneNumber.startsWith('+')) {
                firebasePhoneNumber = '+' + firebasePhoneNumber;
            }
            
            // Verify phone number using Firebase v22 modular API
            console.log("Sending verification code to: ", firebasePhoneNumber)
            const confirmation = await signInWithPhoneNumber(getAuth(), firebasePhoneNumber)
            setConfirm(confirmation)
            
            // Save password and confirmation to register context
            setRegisterData({
                ...registerData, 
                password,
                verificationId: confirmation.verificationId || ''
            })
            
            Alert.alert("Success", "Verification code sent to your phone number.")
            router.push('/register-otp')
        } catch (error: any) {
            console.error("Send OTP error:", error)
            
            // Handle specific Firebase errors
            if (error.code === 'auth/argument-error') {
                Alert.alert("Error", "Invalid phone number format. Please use international format (e.g., +1234567890)")
            } else if (error.code === 'auth/invalid-phone-number') {
                Alert.alert("Error", "Invalid phone number. Please check the format and try again.")
            } else if (error.code === 'auth/too-many-requests') {
                Alert.alert("Error", "Too many attempts. Please wait a while before trying again.")
            } else {
                Alert.alert("Error", "Failed to send verification code. Please try again.")
            }
        } finally {
            setLoading(false)
        }
    }

    const handleBack = () => {
        router.back()
    }

    if (!fontsLoaded) {
        return null;
    }

    return (
        <View style={styles.container}>
            <TouchableOpacity style={styles.backButton} onPress={handleBack}>
                <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            
            <View style={styles.content}>
                <Text style={styles.logoText}>flopp</Text>
                <Text style={styles.title}>Create a password.</Text>
                <Text style={styles.subtext}>Make it secure and memorable.</Text>

                <TextInput 
                    placeholder='Password'
                    placeholderTextColor="#666"
                    style={styles.input}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                    autoFocus
                />

                <TextInput 
                    placeholder='Confirm Password'
                    placeholderTextColor="#666"
                    style={styles.input}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry
                />

                <TouchableOpacity 
                    style={[styles.button, (!password || !confirmPassword || loading) && styles.buttonDisabled]} 
                    onPress={handleContinue}
                    disabled={!password || !confirmPassword || loading}
                >
                    <Text style={[styles.buttonText, (!password || !confirmPassword || loading) && styles.buttonTextDisabled]}>
                        {loading ? 'Sending Code...' : 'Continue'}
                    </Text>
                </TouchableOpacity>
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    backButton: {
        position: 'absolute',
        top: 50,
        left: 20,
        zIndex: 1,
        padding: 10,
    },
    content: {
        flex: 1,
        justifyContent: 'flex-start',
        alignItems: 'center',
        paddingTop: 100,
        paddingHorizontal: 20,
    },
    logoText: {
        fontSize: 36,
        fontFamily: 'CatamaranExtraBold',
        color: '#fff',
        marginBottom: 30,
        letterSpacing: -1,
    },
    title: {
        fontSize: 22,
        color: '#fff',
        marginBottom: 30,
        textAlign: 'center',
        lineHeight: 28,
    },
    subtext: {
        fontSize: 14,
        color: '#9ca3af',
        marginBottom: 30,
        textAlign: 'center',
        lineHeight: 20,
    },
    input: {
        width: '100%',
        height: 80,
        backgroundColor: 'transparent',
        borderWidth: 0,
        fontSize: 20,
        color: '#fff',
        textAlign: 'center',
        marginBottom: 40,
    },
    button: {
        width: '100%',
        backgroundColor: '#6D28D9',
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    buttonDisabled: {
        backgroundColor: '#374151',
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600'
    },
    buttonTextDisabled: {
        color: '#9ca3af',
    }
})