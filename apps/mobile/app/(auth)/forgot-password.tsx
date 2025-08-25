import { useState } from 'react'
import { View, StyleSheet, Text, TextInput, TouchableOpacity, Alert } from 'react-native'
import { useRateLimit } from '../hooks/useRateLimit'
import { useFonts } from 'expo-font'


export default function EmailScreen () {
    const [email, setEmail] = useState('')
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    
    const [fontsLoaded] = useFonts({
        'CatamaranExtraBold': require('../../assets/fonts/Catamaran-ExtraBold.ttf'),
    });
    
    const resetRateLimit = useRateLimit({
        maxAttempts: 3,
        windowMs: 30 * 60 * 1000, 
        cooldownMs: 30 * 1000 
    });
    
    if (!fontsLoaded) {
        return null;
    }

    const handleReset = async () => {
        if (!email) {
            Alert.alert("Please enter an email.")
            return
        }
        if (!validEmail) {
            Alert.alert("Pleas enter a valid email.")
            return
        }
        
        const { allowed, message } = resetRateLimit.isAllowed()
        if (!allowed) {
            Alert.alert("Too many requests", message)
            return
        }
        resetRateLimit.recordAttempt()

        try {
            const response = await fetch("https://server.flopp.app/api/auth/forget-password", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email })
            })
            if (response.ok) {
                Alert.alert("Reset Link Sent", 
                    "A reset link has been sent to your email, please check your inbox.")
            }
            else {
                const data = await response.json()
                Alert.alert("An error occured", data.message || "Unknown error")
            }
        }
        catch (err: any) {
            Alert.alert("Network error", err.message)
        }

    }

    return (
        <View style={styles.container}>
            <Text style={styles.logoText}>flopp</Text>
            <Text style={styles.title}>Forgot Password?</Text>
            <Text style={styles.subtext}>Please enter the email associated with your account.</Text>

            <TextInput 
                placeholder='Email'
                placeholderTextColor="#9ca3af"
                style={styles.input}
                value={email.toLowerCase()}
                onChangeText={setEmail}
                keyboardType="email-address"
            />

            <TouchableOpacity style={styles.button} onPress={handleReset}>
                <Text style={styles.buttonText}>Send Reset Link</Text>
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
        marginBottom: 40,
    },
    button: {
        width: '100%',
        backgroundColor: '#6D28D9',
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center'
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600'
    }
})