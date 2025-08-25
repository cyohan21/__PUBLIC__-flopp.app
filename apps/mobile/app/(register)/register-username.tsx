import { useState, useEffect } from 'react'
import { View, StyleSheet, Text, TextInput, TouchableOpacity, Alert } from 'react-native'
import { router } from 'expo-router'
import { useRegister } from '../contexts/registerContext'
import { Ionicons } from '@expo/vector-icons'
import { useFonts } from 'expo-font'

export default function UsernameScreen () {
    const {registerData, setRegisterData} = useRegister()
    const [username, setUsername] = useState(registerData.username)
    const [isValid, setIsValid] = useState(false)
    const [isChecking, setIsChecking] = useState(false)

    const [fontsLoaded] = useFonts({
        'CatamaranExtraBold': require('../../assets/fonts/Catamaran-ExtraBold.ttf'),
    });

    useEffect(() => {
        const usernameRegex = /^[a-zA-Z0-9_-]{3,20}$/;
        setIsValid(usernameRegex.test(username))
    }, [username])

    const handleContinue = () => {
        if (!username) {
            Alert.alert("Please enter a username.")
            return
        }

        if (!isValid) {
            Alert.alert("Invalid username", "Username must be 3-20 characters long and contain only letters, numbers, underscores, and hyphens.")
            return
        }

        setRegisterData({ ...registerData, username})
        router.push('/register-phone')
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
                <Text style={styles.title}>Choose a username</Text>
                <Text style={styles.subtitle}>This will be how others find you on flopp. Choose something unique!</Text>

                <View style={styles.inputContainer}>
                    <Text style={styles.atSymbol}>@</Text>
                    <TextInput 
                        placeholder='username'
                        placeholderTextColor="#666"
                        style={styles.input}
                        value={username}
                        onChangeText={(text) => setUsername(text.toLowerCase())}
                        autoFocus
                        autoCapitalize="none"
                        autoCorrect={false}
                        maxLength={20}
                    />
                </View>

                <TouchableOpacity 
                    style={[styles.button, (!isValid || !username) && styles.buttonDisabled]} 
                    onPress={handleContinue}
                    disabled={!isValid || !username}
                >
                    <Text style={[styles.buttonText, (!isValid || !username) && styles.buttonTextDisabled]}>Continue</Text>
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
    subtitle: {
        fontSize: 16,
        color: '#9ca3af',
        marginBottom: 40,
        textAlign: 'center',
        lineHeight: 22,
        paddingHorizontal: 10,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        marginBottom: 40,
    },
    atSymbol: {
        fontSize: 20,
        color: '#6D28D9',
        marginRight: 5,
    },
    input: {
        flex: 1,
        height: 80,
        backgroundColor: 'transparent',
        borderWidth: 0,
        fontSize: 20,
        color: '#fff',
        borderBottomWidth: 2,
        borderBottomColor: '#333',
        paddingHorizontal: 10,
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