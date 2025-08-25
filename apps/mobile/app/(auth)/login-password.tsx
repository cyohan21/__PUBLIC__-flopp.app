import React, { useState, useEffect } from "react"
import { router } from "expo-router"
import { Alert, View, StyleSheet, Text, TextInput, TouchableOpacity } from "react-native"
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from "../contexts/authContext"
import { useRateLimit } from '../hooks/useRateLimit'
import AsyncStorage from "@react-native-async-storage/async-storage"
import { useFonts } from 'expo-font'
import CircularLoader from '../components/common/CircularLoader'
import { getAuth, signInWithPhoneNumber } from '@react-native-firebase/auth'

export default function LoginPassword() {
    const [loginPassword, setLoginPassword] = useState('')
    const [phoneOrEmail, setPhoneOrEmail] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const { login } = useAuth()

    // Function to format phone number as (XXX) XXX-XXXX
    const formatPhoneNumber = (phone: string) => {
        if (phone.includes("@")) {
            return phone // Return as is for email addresses
        }
        
        // Remove all non-digit characters
        const cleaned = phone.replace(/\D/g, '')
        
        // Format as (XXX) XXX-XXXX
        if (cleaned.length === 10) {
            return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`
        } else if (cleaned.length === 11 && cleaned.startsWith('1')) {
            // Handle +1 country code
            return `(${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`
        }
        
        return phone // Return original if can't format
    }

    const [fontsLoaded] = useFonts({
        'CatamaranExtraBold': require('../../assets/fonts/Catamaran-ExtraBold.ttf'),
    });

    // Rate limiter
    const loginRateLimit = useRateLimit({
        maxAttempts: 5,
        windowMs: 15 * 60 * 1000,
        cooldownMs: 3 * 1000 // 3 seconds between attempts
    })

    useEffect(() => {
        // Load the phone or email from the previous step
        const loadPhoneOrEmail = async () => {
            const storedPhone = await AsyncStorage.getItem('loginPhone')
            const storedEmail = await AsyncStorage.getItem('loginEmail')
            
            if (storedPhone) {
                setPhoneOrEmail(storedPhone)
            } else if (storedEmail) {
                setPhoneOrEmail(storedEmail)
            } else {
                // If no stored value, go back to first step
                router.replace('/(auth)/login')
            }
        }
        loadPhoneOrEmail()
    }, [])

    const handleSendOTP = async () => {
        if (!phoneOrEmail) {
            Alert.alert("No phone number available")
            return
        }
        
        // Only allow OTP for phone numbers
        if (phoneOrEmail.includes("@")) {
            Alert.alert("OTP is only available for phone numbers")
            return
        }

        try {
            // Ensure E.164 format (+countrycode...)
            let firebasePhoneNumber = phoneOrEmail
            if (!firebasePhoneNumber.startsWith('+')) {
                firebasePhoneNumber = '+' + firebasePhoneNumber.replace(/\D/g, '')
            }

            const confirmation = await signInWithPhoneNumber(getAuth(), firebasePhoneNumber)
            const verificationId = confirmation.verificationId || ''
            if (!verificationId) {
                Alert.alert('Error', 'Failed to start phone verification. Please try again.')
                return
            }

            await AsyncStorage.setItem('otpPhone', phoneOrEmail)
            await AsyncStorage.setItem('loginVerificationId', verificationId)

            Alert.alert('Success', 'Verification code sent to your phone number.')
            router.replace('/login-otp')
        } catch (error: any) {
            console.error('Send OTP error:', error)
            if (error.code === 'auth/argument-error') {
                Alert.alert('Error', 'Invalid phone number format. Please use international format (e.g., +1234567890)')
            } else if (error.code === 'auth/invalid-phone-number') {
                Alert.alert('Error', 'Invalid phone number. Please check the format and try again.')
            } else if (error.code === 'auth/too-many-requests') {
                Alert.alert('Error', 'Too many attempts. Please wait a while before trying again.')
            } else {
                Alert.alert('Error', 'Failed to send verification code. Please try again.')
            }
        }
    }

    const handleBack = () => {
        router.back()
    }

    const HandleLogin = async () => {
        const { allowed, message } = loginRateLimit.isAllowed()
        if (!allowed) {
          Alert.alert("Too many attempts", message)
          return
        }
        loginRateLimit.recordAttempt()

        console.log("Button pressed.")
        if (!loginPassword) {
            Alert.alert("Please enter your password.")
            return
        }

        setIsSubmitting(true)
        let endpoint: string;
        let body: string;
      
        if (phoneOrEmail.includes("@")) {
            endpoint = "/auth/sign-in/email"
            body = JSON.stringify({ email: phoneOrEmail, password: loginPassword })
        }
        else {
          // Assume it's a phone number
          endpoint = "/auth/sign-in/phone" 
          body = JSON.stringify({ phoneNumber: phoneOrEmail, password: loginPassword })
        }
        try {
            const response = await fetch(`https://server.flopp.app/api${endpoint}`
                , {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body
            })
            const responseText = await response.text()
            if (response.ok) {
                const data = JSON.parse(responseText)
                if (data.token && data.user) {
                    await login(data.token, data.user)
                } else {
                    Alert.alert("Login failed", "Unexpected response format from server.")
                }
            }
            else {
                const data = JSON.parse(responseText)
                Alert.alert("Login failed", data.message || "Unknown error.")
            }
        }
        catch (error: any) {
              Alert.alert("Network error", error.message)
        } finally {
            setIsSubmitting(false)
        }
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
                <Text style={styles.title}>Enter your password</Text>
                <Text style={styles.subtext}>Or use a one-time code instead</Text>
                
                <TextInput
                    style={styles.input}
                    placeholder="Password"
                    placeholderTextColor="#9ca3af"
                    value={loginPassword}
                    onChangeText={setLoginPassword}
                    secureTextEntry
                    autoFocus
                />
                
                <View style={styles.separatorContainer}>
                    <View style={styles.separatorLine} />
                    <Text style={styles.separatorText}>or</Text>
                    <View style={styles.separatorLine} />
                </View>
                
                <TouchableOpacity 
                    style={styles.otpButton} 
                    onPress={handleSendOTP}
                >
                    <Text style={styles.otpButtonText}>Send a code to {formatPhoneNumber(phoneOrEmail)}</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                    style={[styles.button, (!loginPassword || isSubmitting) && styles.buttonDisabled]} 
                    onPress={HandleLogin}
                    disabled={!loginPassword || isSubmitting}
                >
                    {isSubmitting ? (
                        <CircularLoader />
                    ) : (
                        <Text style={[styles.buttonText, !loginPassword && styles.buttonTextDisabled]}>Login</Text>
                    )}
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
        marginBottom: 10,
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
        marginBottom: 20,
    },
    separatorContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        marginVertical: 20,
    },
    separatorLine: {
        flex: 1,
        height: 1,
        backgroundColor: '#374151',
    },
    separatorText: {
        color: '#9ca3af',
        marginHorizontal: 15,
        fontSize: 14,
    },
    otpButton: {
        width: '100%',
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: '#6D28D9',
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 30,
    },
    otpButtonText: {
        color: '#6D28D9',
        fontSize: 16,
        fontWeight: '600'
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