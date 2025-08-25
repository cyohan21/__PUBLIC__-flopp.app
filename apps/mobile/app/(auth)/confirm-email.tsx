import { useState } from 'react'
import { View, StyleSheet, Text, TextInput, TouchableOpacity, Alert } from 'react-native'
import { router } from 'expo-router'
import { useAuth } from '../contexts/authContext'
import { useVerify } from '../contexts/verifyContext'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useRateLimit } from '../hooks/useRateLimit'
import { useFonts } from 'expo-font'

export default function EmailScreen () {
    const {email, password} = useVerify()
    const [otp, setOtp] = useState('')
    const { login } = useAuth()
    
    const [fontsLoaded] = useFonts({
        'CatamaranExtraBold': require('../../assets/fonts/Catamaran-ExtraBold.ttf'),
    });
    
    const otpRateLimit = useRateLimit({
            maxAttempts: 3,
            windowMs: 5 * 60 * 1000,
            cooldownMs: 30 * 1000
        });
    
    if (!fontsLoaded) {
        return null;
    }

    const handleRedirectLogin = () => {
        router.replace('/(auth)/login')
        return
    }
    
    const handleResend = async () => {
        const { allowed, message } = otpRateLimit.isAllowed()
        if (!allowed) {
            Alert.alert("Too many attempts", message)
            return
        }
    
        otpRateLimit.recordAttempt()
        
        const response = await fetch("https://server.flopp.app/api/auth/email-otp/send-verification-otp", {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, type: 'email-verification' })
        });
        try {
            if (response.ok) {
            Alert.alert("Confirmation email resent. Please check your inbox.")
            return
        }
        else {
            const data = await response.json()
            Alert.alert("An error occured", data.message || "Unknown error.")
        }
        }
        catch (error: any) {
          Alert.alert("Network error", error.message)
        }
    }

    const handleRegister = async () => {
        console.log("button pressed.")
        if (!otp) {
          Alert.alert("Please fill in all required fields.")
          return
        }
        if (otp.length !== 6) {
            Alert.alert("Code must be 6 digits.")
            return
        }
    
        try {
          const response = await fetch("https://server.flopp.app/api/auth/email-otp/verify-email", {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, otp })
          })
          if (response.ok) {
            console.log("Got a response", response)
           
           // Add delay to ensure backend has updated verification status
           console.log("Email verified, waiting before login...")
           await new Promise(resolve => setTimeout(resolve, 1000)) // Wait 1 second
           
            const loginResponse = await fetch("https://server.flopp.app/api/auth/sign-in/email", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
                
            })
            console.log("Request sent", email, password)
            if (loginResponse.ok) {
                const loginData = await loginResponse.json()

                if (loginData.token && loginData.user) {
                    await AsyncStorage.setItem('authToken', loginData.token)
                    await login(loginData.token, loginData.user)
                    router.replace('/(protected)/home/friends')
                }
                else {
                    Alert.alert("Registration complete!", "Please log in with your credentials.", [
                    { text: "OK", onPress: () => router.replace('/(auth)/login') }
                ])
                }
            }
            else {
                const data = await loginResponse.json()
                Alert.alert("Verification failed", data.message || "Unknown error.")
            }
          }
    
          else {
            const data = await response.json()
            Alert.alert("Verification Failed", data.message || "Unknown error.")
          }
        }
        catch (error: any) {
          Alert.alert("Network error", error.message)
        }
      }

    return (
        <View style={styles.container}>
            <Text style={styles.logoText}>flopp</Text>
            <Text style={styles.title}>One last step.</Text>
            <Text style={styles.subtext}>Enter the 6 digit code sent to {email}.</Text>

            <TextInput 
                placeholder='Code'
                placeholderTextColor="#9ca3af"
                style={styles.input}
                value={otp}
                onChangeText={setOtp}
                keyboardType="number-pad"
            />

            <Text style={styles.bottomText}>Didn't get an email? 
                <Text style={{color: 'blue'}} onPress={handleResend}> Click here </Text>
                to resend an email.</Text>

            <TouchableOpacity style={styles.button} onPress={handleRegister}>
                <Text style={styles.buttonText}>Continue</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.backButton} onPress={handleRedirectLogin}>
                <Text style={styles.backButtonText}>Back to sign in</Text>
            </TouchableOpacity>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'flex-start',
        alignItems: 'center',
        paddingTop: 100,
        paddingHorizontal: 20,
        backgroundColor: '#000'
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
    bottomText: {
        color: '#9ca3af',
        textAlign: 'center',
        fontSize: 14,
        marginBottom: 30,
        lineHeight: 20,
    },
    button: {
        width: '100%',
        backgroundColor: '#6D28D9',
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 20,
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600'
    },
    backButton: {
        width: '100%',
        paddingVertical: 16,
        borderRadius: 12,
        backgroundColor: '#374151',
        alignItems: 'center',
    },
    backButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600'
    }
})