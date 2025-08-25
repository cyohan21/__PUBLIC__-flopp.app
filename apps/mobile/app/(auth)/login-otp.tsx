import React, { useState, useEffect, useRef } from "react"
import { router } from "expo-router"
import { Alert, View, StyleSheet, Text, TextInput, TouchableOpacity } from "react-native"
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from "../contexts/authContext"
import { useRateLimit } from '../hooks/useRateLimit'
import AsyncStorage from "@react-native-async-storage/async-storage"
import { useFonts } from 'expo-font'
import { PhoneAuthProvider, getAuth, signInWithCredential } from '@react-native-firebase/auth'
import CircularLoader from '../components/common/CircularLoader'

export default function LoginOTP() {
    const [otp, setOtp] = useState('')
    const [phoneNumber, setPhoneNumber] = useState('')
    const [isResending, setIsResending] = useState(false)
    const [loading, setLoading] = useState(false)
    const inputRef = useRef<TextInput>(null)
    const { login } = useAuth()

    const [fontsLoaded] = useFonts({
        'CatamaranExtraBold': require('../../assets/fonts/Catamaran-ExtraBold.ttf'),
    });

    // Rate limiter for OTP verification
    const otpRateLimit = useRateLimit({
        maxAttempts: 5,
        windowMs: 15 * 60 * 1000,
        cooldownMs: 3 * 1000
    })

    // Rate limiter for resending OTP
    const resendRateLimit = useRateLimit({
        maxAttempts: 3,
        windowMs: 5 * 60 * 1000,
        cooldownMs: 30 * 1000
    })

    useEffect(() => {
        // Load the phone number from storage
        const loadPhoneNumber = async () => {
            const storedPhone = await AsyncStorage.getItem('otpPhone')
            if (storedPhone) {
                setPhoneNumber(storedPhone)
            } else {
                // If no stored phone number, go back to login
                router.replace('/(auth)/login')
            }
        }
        loadPhoneNumber()
    }, [])

    const handleBack = () => {
        router.back()
    }

    const handleResendOTP = async () => {
        const { allowed, message } = resendRateLimit.isAllowed()
        if (!allowed) {
            Alert.alert("Too many attempts", message)
            return
        }
        resendRateLimit.recordAttempt()

        setIsResending(true)
        try {
            let firebasePhoneNumber = phoneNumber
            if (!firebasePhoneNumber.startsWith('+')) {
                firebasePhoneNumber = '+' + firebasePhoneNumber.replace(/\D/g, '')
            }
            await PhoneAuthProvider.verifyPhoneNumber(getAuth(), { phoneNumber: firebasePhoneNumber } as any)
            Alert.alert("OTP Sent", "A new OTP has been sent to your phone number.")
        } catch (error: any) {
            Alert.alert("Error", "Failed to resend OTP. Please try again.")
        } finally {
            setIsResending(false)
        }
    }

    const verifyWithCode = async (code: string) => {
        const { allowed, message } = otpRateLimit.isAllowed()
        if (!allowed) {
            Alert.alert("Too many attempts", message)
            return
        }
        otpRateLimit.recordAttempt()

        if (!code || code.length !== 6) {
            Alert.alert("Please enter a valid 6-digit OTP.")
            return
        }

        try {
            setLoading(true)
            const verificationId = await AsyncStorage.getItem('loginVerificationId')
            if (!verificationId) {
                Alert.alert('Error', 'Session expired. Please request a new code.')
                router.replace('/(auth)/login')
                return
            }

            // Verify with Firebase using the verificationId and OTP
            const credential = PhoneAuthProvider.credential(verificationId, code)
            await signInWithCredential(getAuth(), credential)

            // After successful verification, complete backend sign-in using phone only (passwordless)
            const response = await fetch(`https://server.flopp.app/api/auth/sign-in/phone-otp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phoneNumber })
            })

            const raw = await response.text()
            let data: any = null
            try { data = raw ? JSON.parse(raw) : null } catch {}

            if (response.ok && data?.token && data?.user) {
                await login(data.token, data.user)
                await AsyncStorage.multiRemove(['otpPhone', 'loginVerificationId', 'loginPassword'])
                router.replace('/(protected)/home/friends')
            } else {
                Alert.alert('Login failed', data?.message || raw || 'Unknown error.')
            }
        } catch (error: any) {
            Alert.alert("Invalid code", "The code you entered is incorrect. Please try again.")
        } finally {
            setLoading(false)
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
                <Text style={styles.title}>Enter the 6-digit code</Text>
                <Text style={styles.subtext}>We've sent a code to {phoneNumber}</Text>

                {/* Hidden input to capture numeric OTP */}
                <TextInput
                    ref={inputRef}
                    value={otp}
                    onChangeText={(text) => {
                        const next = text.replace(/\D/g, '').slice(0, 6)
                        setOtp(next)
                        if (next.length === 6 && !loading) {
                            inputRef.current?.blur()
                            verifyWithCode(next)
                        }
                    }}
                    keyboardType="number-pad"
                    textContentType="oneTimeCode"
                    autoFocus
                    maxLength={6}
                    style={styles.hiddenInput}
                />

                {/* Visual 6-box OTP UI */}
                <TouchableOpacity activeOpacity={0.9} onPress={() => inputRef.current?.focus()}>
                    <View style={styles.otpContainer}>
                        {[0,1,2,3,4,5].map((i) => {
                            const char = otp[i] ?? ''
                            const isActive = i === otp.length && otp.length < 6
                            return (
                                <View key={i} style={[styles.otpBox, isActive && styles.otpBoxActive]}>
                                    <Text style={styles.otpChar}>{char}</Text>
                                </View>
                            )
                        })}
                    </View>
                </TouchableOpacity>

                <TouchableOpacity 
                    style={[styles.button, (!otp || otp.length !== 6 || loading) && styles.buttonDisabled]} 
                    onPress={() => verifyWithCode(otp)}
                    disabled={!otp || otp.length !== 6 || loading}
                >
                    {loading ? (
                        <CircularLoader />
                    ) : (
                        <Text style={[styles.buttonText, (!otp || otp.length !== 6) && styles.buttonTextDisabled]}>
                            Continue
                        </Text>
                    )}
                </TouchableOpacity>

                <TouchableOpacity 
                    style={styles.resendButton} 
                    onPress={handleResendOTP}
                    disabled={isResending}
                >
                    <Text style={styles.resendButtonText}>
                        {isResending ? "Sending..." : "Resend OTP"}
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
        paddingTop: 120,
        paddingHorizontal: 20,
    },
    logoText: {
        fontSize: 36,
        fontFamily: 'CatamaranExtraBold',
        color: '#fff',
        marginBottom: 40,
        letterSpacing: -1,
    },
    title: {
        fontSize: 22,
        color: '#fff',
        marginBottom: 20,
        textAlign: 'center',
        lineHeight: 28,
    },
    subtext: {
        fontSize: 14,
        color: '#9ca3af',
        marginBottom: 40,
        textAlign: 'center',
        lineHeight: 20,
    },
    hiddenInput: {
        position: 'absolute',
        opacity: 0,
        height: 0,
        width: 0,
    },
    otpContainer: {
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 30,
    },
    otpBox: {
        width: 48,
        height: 56,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#333',
        backgroundColor: '#111',
        alignItems: 'center',
        justifyContent: 'center',
    },
    otpBoxActive: {
        borderColor: '#6D28D9',
    },
    otpChar: {
        color: '#fff',
        fontSize: 22,
        fontWeight: '600',
    },
    button: {
        width: '100%',
        backgroundColor: '#6D28D9',
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 16,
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
    },
    resendButton: {
        width: '100%',
        backgroundColor: 'transparent',
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    resendButtonText: {
        color: '#6D28D9',
        fontSize: 16,
        fontWeight: '600'
    }
})
