import React, { useState } from "react"
import { router } from "expo-router"
import { Alert, View, StyleSheet, Text, TextInput, TouchableOpacity } from "react-native"
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from "../contexts/authContext"
import { useVerify } from "../contexts/verifyContext"
import { useRateLimit } from '../hooks/useRateLimit'
import AsyncStorage from "@react-native-async-storage/async-storage"
import { useFonts } from 'expo-font'

export default function LoginEmail() {
    const [email, setEmail] = useState('')
    const { login } = useAuth()
    const { setEmail: setVerifyEmail, setPassword } = useVerify();

    const [fontsLoaded] = useFonts({
        'CatamaranExtraBold': require('../../assets/fonts/Catamaran-ExtraBold.ttf'),
    });

    const RegisterButton = async () => {
      router.replace('/')
    }

    const handleBack = () => {
      router.back()
    }

    const handleContinue = () => {
        if (!email) {
            Alert.alert("Please enter your email.")
            return
        }
        
        // Store the email for the next step
        AsyncStorage.setItem('loginEmail', email.toLowerCase())
        router.push('/login-password')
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
                <Text style={styles.title}>What's your email?</Text>
                
                <TextInput
                    style={styles.input}
                    placeholder="Email address"
                    placeholderTextColor="#9ca3af"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoFocus
                />
                
                <TouchableOpacity 
                    style={[styles.button, !email && styles.buttonDisabled]} 
                    onPress={handleContinue}
                    disabled={!email}
                >
                    <Text style={[styles.buttonText, !email && styles.buttonTextDisabled]}>Continue</Text>
                </TouchableOpacity>

                <Text style={styles.bottomText}>Don't have an account?
                    <Text style={{color: "#6D28D9"}} onPress={RegisterButton}> Sign up.</Text>
                </Text>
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
        marginBottom: 30,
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
    bottomText: {
        color: '#9ca3af',
        textAlign: 'center',
        fontSize: 16,
    }
}) 