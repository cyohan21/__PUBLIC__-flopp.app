import { useState, useEffect } from 'react'
import { View, StyleSheet, Text, TextInput, TouchableOpacity, Alert } from 'react-native'
import { router } from 'expo-router'
import { useRegister } from '../contexts/registerContext'
import { Ionicons } from '@expo/vector-icons'
import { useFonts } from 'expo-font'

export default function EmailScreen () {
    const {registerData, setRegisterData} = useRegister()
    const [name, setName] = useState(registerData.name)

    const [fontsLoaded] = useFonts({
        'CatamaranExtraBold': require('../../assets/fonts/Catamaran-ExtraBold.ttf'),
    });

    const handleContinue = () => {

        if (!name) {
            Alert.alert("Please enter a name.")
            return
        }
        if (name.trim().split(/\s+/).length < 2) {
            Alert.alert("Please enter both a first and last name.")
            return
        }


        setRegisterData({ ...registerData, name})
        router.push('/register-username')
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
                <Text style={styles.title}>Let's get started, what's your name?</Text>

                <TextInput 
                    placeholder='Your name'
                    placeholderTextColor="#666"
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                    autoFocus
                />

                <TouchableOpacity 
                    style={[styles.button, !name && styles.buttonDisabled]} 
                    onPress={handleContinue}
                    disabled={!name}
                >
                    <Text style={[styles.buttonText, !name && styles.buttonTextDisabled]}>Continue</Text>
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