import { useState } from 'react'
import { View, StyleSheet, Text, TextInput, TouchableOpacity, Alert } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useFonts } from 'expo-font'

export default function EmailScreen () {
    const { token } = useLocalSearchParams()
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    
    const [fontsLoaded] = useFonts({
        'CatamaranExtraBold': require('../../assets/fonts/Catamaran-ExtraBold.ttf'),
    });
    
    if (!fontsLoaded) {
        return null;
    }

    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasSymbol = /[^a-zA-Z0-9]/.test(password);

    if (!token) {
        return (
            <View style={styles.errorContainer}>
                <Text style={styles.errorLogoText}>flopp</Text>
                <Text style={styles.errorTitle}>Oops! That link doesn't seem to work.</Text>
                <Text style={styles.errorMessage}>The link may have expired or been used already.</Text>
                <Text style={styles.errorRedirectLink} onPress={() => router.replace('/')}>Go home</Text>
            </View>
        )
    }
    const handleRedirectLogin = () => {
        router.replace('/(auth)/login')
        return
    }

    const handleRegister = async () => {
        if (!password || !confirmPassword) {
            Alert.alert("Please fill in the required fields.")
            return
        }
        if (password !== confirmPassword) {
              Alert.alert("Passwords don't match.")
              return
            }
        if (password.length < 8) {
            Alert.alert("Password length must be at least 8 characters long.")
            return
        }

        if (!hasUppercase || !hasLowercase || !hasSymbol) {
            Alert.alert("Password must contain at least one lowercase and uppercase letter, along with a symbol.")
            return
        }
        try {
          const response = await fetch("https://server.flopp.app/api/auth/reset-password", {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
                newPassword: password,
                token
             })
          })
          if (response.ok) {
            Alert.alert("Password successfully reset.")
            router.replace('/login')
          }
    
          else {
            const data = await response.json()
            Alert.alert("Password reset failed", data.message || "Unknown error.")
          }
        }
        catch (error: any) {
          Alert.alert("Network error", error.message)
        }
    }

    return (
        <View style={styles.container}>
            <Text style={styles.logoText}>flopp</Text>
            <Text style={styles.title}>Reset your password.</Text>
            <Text style={styles.subtext}>Passwords must contain at least one uppercase 
                and lowercase letter, along with a symbol.</Text>

            <TextInput 
                placeholder='new password'
                placeholderTextColor="#9ca3af"
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
            />
            <TextInput 
                placeholder='confirm new password'
                placeholderTextColor="#9ca3af"
                style={styles.input}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
            />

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
    button: {
        width: '100%',
        backgroundColor: '#6D28D9',
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginTop: 20,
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
    },

    // Error page
    errorContainer: {
        flex: 1,
        justifyContent: "flex-start",
        alignItems: 'center',
        backgroundColor: '#000',
        paddingTop: 100,
        paddingHorizontal: 20,
    },
    errorLogoText: {
        fontSize: 36,
        fontFamily: 'CatamaranExtraBold',
        color: '#fff',
        marginBottom: 30,
        letterSpacing: -1,
    },
    errorTitle: {
        fontSize: 22,
        color: '#fff',
        marginBottom: 15,
        textAlign: 'center',
        lineHeight: 28,
    },
    errorMessage: {
        fontSize: 16,
        color: '#9ca3af',
        marginBottom: 20,
        textAlign: 'center',
        lineHeight: 22,
    },
    errorRedirectLink: {
        fontWeight: '500',
        color: '#6D28D9',
        fontSize: 16,
    }
})