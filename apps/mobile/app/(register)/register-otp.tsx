import { useState, useRef } from 'react'
import { View, StyleSheet, Text, TextInput, TouchableOpacity, Alert } from 'react-native'
import { router } from 'expo-router'
import { useAuth } from '../contexts/authContext'
import { useRegister } from '../contexts/registerContext'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useRateLimit } from '../hooks/useRateLimit'
import { Ionicons } from '@expo/vector-icons'
import { useFonts } from 'expo-font'
import { PhoneAuthProvider, getAuth } from '@react-native-firebase/auth'

export default function EmailScreen () {
    const {registerData} = useRegister()
    const [otp, setOtp] = useState('')
    const [loading, setLoading] = useState(false)
    const inputRef = useRef<TextInput>(null)
    const { login } = useAuth()

    const [fontsLoaded] = useFonts({
        'CatamaranExtraBold': require('../../assets/fonts/Catamaran-ExtraBold.ttf'),
    });

    

    const otpRateLimit = useRateLimit({
        maxAttempts: 3,
        windowMs: 5 * 60 * 1000,
        cooldownMs: 30 * 1000
    })
    
    const otpHourlyLimit = useRateLimit({
        maxAttempts: 10,
        windowMs: 60 * 60 * 1000, // 1 hour
    })
    
    const otpDailyLimit = useRateLimit({
        maxAttempts: 20,
        windowMs: 24 * 60 * 60 * 1000, // 24 hours
    })

    const handleResend = async () => {
        // Check all rate limits
        const shortTermCheck = otpRateLimit.isAllowed()
        if (!shortTermCheck.allowed) {
            Alert.alert("Too many attempts", shortTermCheck.message)
            return
        }

        const hourlyCheck = otpHourlyLimit.isAllowed()
        if (!hourlyCheck.allowed) {
            Alert.alert("Hourly limit reached", "You have reached the maximum of 10 resends per hour. Please wait before trying again.")
            return
        }

        const dailyCheck = otpDailyLimit.isAllowed()
        if (!dailyCheck.allowed) {
            Alert.alert("Daily limit reached", "You have reached the maximum of 20 resends per day. Please try again tomorrow.")
            return
        }

        // Record attempt for all rate limits
        otpRateLimit.recordAttempt()
        otpHourlyLimit.recordAttempt()
        otpDailyLimit.recordAttempt()
        
        // Navigate back to password screen to resend OTP
        router.back()
    }

    const handleRegister = async (submittedCode?: string) => {
        console.log("button pressed.")
        const code = submittedCode ?? otp
        if (!code) {
          Alert.alert("Please fill in all required fields.")
          return
        }
        if (code.length !== 6) {
            Alert.alert("Code must be 6 digits.")
            return
        }

        if (!registerData.verificationId) {
            Alert.alert("Error", "No verification ID found. Please go back and try again.")
            return
        }

        if (!registerData.username) {
            Alert.alert("Error", "Username is required. Please go back and set a username.")
            return
        }

        setLoading(true)
        try {
            // Create credential from verification ID and OTP code using v22 modular API
            const credential = PhoneAuthProvider.credential(registerData.verificationId, code)
            console.log("Phone number verified successfully")
            
            // Now register with backend using verified phone number
            const response = await fetch("https://server.flopp.app/api/auth/sign-up", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    phoneNumber: registerData.phone,
                    name: registerData.name,
                    password: registerData.password,
                    username: registerData.username
                })
            });
            console.log("Body:", JSON.stringify({
                phoneNumber: registerData.phone,
                name: registerData.name,
                password: registerData.password,
                username: registerData.username
            }))
            const data = await response.json()
            console.log("Data:", data)
            if (response.ok) {
                if (data.token && data.user) {
                    await AsyncStorage.setItem('authToken', data.token)
                    await login(data.token, data.user)
                    router.replace('/(protected)/home/friends')
                }
            } else {
                Alert.alert("Error", data.message || "Registration failed. Please try again.")
            }
        } catch (error: any) {
            console.error("Registration error:", error)
            Alert.alert("Error", "Invalid verification code or registration failed. Please try again.")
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
                <Text style={styles.title}>One last step.</Text>
                <Text style={styles.subtext}>Enter the 6 digit code sent to {registerData.phone}.</Text>

                {/* Hidden input to capture numeric OTP */}
                <TextInput
                    ref={inputRef}
                    value={otp}
                    onChangeText={(text) => {
                        const next = text.replace(/\D/g, '').slice(0, 6)
                        setOtp(next)
                        if (next.length === 6 && !loading) {
                            inputRef.current?.blur()
                            handleRegister(next)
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

                <Text style={styles.bottomText}>Didn't get a code? 
                    <Text style={{color: '#6D28D9'}} onPress={handleResend}> Click here </Text>
                    to resend the code.</Text>

                <TouchableOpacity 
                    style={[styles.button, (!otp || loading) && styles.buttonDisabled]} 
                    onPress={() => handleRegister()}
                    disabled={!otp || loading}
                >
                    <Text style={[styles.buttonText, (!otp || loading) && styles.buttonTextDisabled]}>
                        {loading ? 'Verifying...' : 'Continue'}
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
    bottomText: {
        color: '#9ca3af',
        textAlign: 'center',
        fontSize: 14,
        lineHeight: 20,
        marginBottom: 40,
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
    
})