import React, { useState } from "react"
import { router } from "expo-router"
import { Alert, View, StyleSheet, Text, TextInput, TouchableOpacity, Modal, FlatList, SafeAreaView } from "react-native"
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from "../contexts/authContext"
import { useVerify } from "../contexts/verifyContext"
import { useRateLimit } from '../hooks/useRateLimit'
import AsyncStorage from "@react-native-async-storage/async-storage"
import { useFonts } from 'expo-font'

export default function Login() {
    const [phone, setPhone] = useState('')
    const [countryCode, setCountryCode] = useState('+1') // Default to US
    const [showCountryPicker, setShowCountryPicker] = useState(false)
    const { login } = useAuth()
    const { setEmail, setPassword } = useVerify();

    // Country data with codes and names
    const countries = [
        { code: '+1', name: 'United States', flag: '🇺🇸' },
        { code: '+1', name: 'Canada', flag: '🇨🇦' },
        { code: '+44', name: 'United Kingdom', flag: '🇬🇧' },
        { code: '+61', name: 'Australia', flag: '🇦🇺' },
        { code: '+49', name: 'Germany', flag: '🇩🇪' },
        { code: '+33', name: 'France', flag: '🇫🇷' },
        { code: '+39', name: 'Italy', flag: '🇮🇹' },
        { code: '+34', name: 'Spain', flag: '🇪🇸' },
        { code: '+81', name: 'Japan', flag: '🇯🇵' },
        { code: '+82', name: 'South Korea', flag: '🇰🇷' },
        { code: '+86', name: 'China', flag: '🇨🇳' },
        { code: '+91', name: 'India', flag: '🇮🇳' },
        { code: '+55', name: 'Brazil', flag: '🇧🇷' },
        { code: '+52', name: 'Mexico', flag: '🇲🇽' },
        { code: '+54', name: 'Argentina', flag: '🇦🇷' },
        { code: '+56', name: 'Chile', flag: '🇨🇱' },
        { code: '+57', name: 'Colombia', flag: '🇨🇴' },
        { code: '+51', name: 'Peru', flag: '🇵🇪' },
        { code: '+58', name: 'Venezuela', flag: '🇻🇪' },
        { code: '+593', name: 'Ecuador', flag: '🇪🇨' },
        { code: '+591', name: 'Bolivia', flag: '🇧🇴' },
        { code: '+595', name: 'Paraguay', flag: '🇵🇾' },
        { code: '+598', name: 'Uruguay', flag: '🇺🇾' },
        { code: '+592', name: 'Guyana', flag: '🇬🇾' },
        { code: '+597', name: 'Suriname', flag: '🇸🇷' },
        { code: '+594', name: 'French Guiana', flag: '🇬🇫' },
        { code: '+500', name: 'Falkland Islands', flag: '🇫🇰' },
        { code: '+246', name: 'British Indian Ocean Territory', flag: '🇮🇴' },
        { code: '+1-649', name: 'Turks and Caicos', flag: '🇹🇨' },
        { code: '+1-284', name: 'British Virgin Islands', flag: '🇻🇬' },
        { code: '+1-264', name: 'Anguilla', flag: '🇦🇮' },
        { code: '+1-268', name: 'Antigua and Barbuda', flag: '🇦🇬' },
        { code: '+297', name: 'Aruba', flag: '🇦🇼' },
        { code: '+1-246', name: 'Barbados', flag: '🇧🇧' },
        { code: '+1-441', name: 'Bermuda', flag: '🇧🇲' },
        { code: '+1-242', name: 'Bahamas', flag: '🇧🇸' },
        { code: '+1-767', name: 'Dominica', flag: '🇩🇲' },
        { code: '+1-473', name: 'Grenada', flag: '🇬🇩' },
        { code: '+509', name: 'Haiti', flag: '🇭🇹' },
        { code: '+1-876', name: 'Jamaica', flag: '🇯🇲' },
        { code: '+1-869', name: 'Saint Kitts and Nevis', flag: '🇰🇳' },
        { code: '+1-758', name: 'Saint Lucia', flag: '🇱🇨' },
        { code: '+1-664', name: 'Montserrat', flag: '🇲🇸' },
        { code: '+1-787', name: 'Puerto Rico', flag: '🇵🇷' },
        { code: '+1-868', name: 'Trinidad and Tobago', flag: '🇹🇹' },
        { code: '+1-784', name: 'Saint Vincent and the Grenadines', flag: '🇻🇨' },
        { code: '+1-340', name: 'U.S. Virgin Islands', flag: '🇻🇮' },
    ]

    const [fontsLoaded] = useFonts({
        'CatamaranExtraBold': require('../../assets/fonts/Catamaran-ExtraBold.ttf'),
    });

    const RegisterButton = async () => {
      router.replace('/')
    }

    const handleBack = () => {
      router.back()
    }

    const formatPhoneNumber = (text: string) => {
        // Remove all non-digit characters
        const cleaned = text.replace(/\D/g, '');
        
        // Format based on country code
        if (countryCode === '+1') {
            // US/Canada format: (XXX) XXX-XXXX
            if (cleaned.length <= 3) {
                return cleaned;
            } else if (cleaned.length <= 6) {
                return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3)}`;
            } else {
                return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6, 10)}`;
            }
        } else {
            // Other countries: just digits
            return cleaned;
        }
    };

    const handlePhoneChange = (text: string) => {
        const formatted = formatPhoneNumber(text);
        setPhone(formatted);
    };

    const handleContinue = () => {
        if (!phone) {
            Alert.alert("Please enter your phone number.")
            return
        }
        
        // Clean phone number and add country code
        const cleanedPhone = phone.replace(/\D/g, '');
        const fullPhoneNumber = countryCode + cleanedPhone;
        
        // Store the full phone number for the next step
        AsyncStorage.setItem('loginPhone', fullPhoneNumber)
        router.push('/login-password')
    }

    // Email login removed

    const handleCountrySelect = (selectedCountry: { code: string, name: string, flag: string }) => {
        setCountryCode(selectedCountry.code)
        setShowCountryPicker(false)
        // Clear phone when country changes to avoid format conflicts
        setPhone('')
    }

    const renderCountryItem = ({ item }: { item: { code: string, name: string, flag: string } }) => (
        <TouchableOpacity 
            style={styles.countryItem} 
            onPress={() => handleCountrySelect(item)}
        >
            <Text style={styles.countryFlag}>{item.flag}</Text>
            <View style={styles.countryInfo}>
                <Text style={styles.countryName}>{item.name}</Text>
                <Text style={styles.countryCodeText}>{item.code}</Text>
            </View>
        </TouchableOpacity>
    )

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
                <Text style={styles.title}>What's your phone number?</Text>
                
                <View style={styles.phoneContainer}>
                    <TouchableOpacity 
                        style={styles.countryCodeButton}
                        onPress={() => setShowCountryPicker(true)}
                    >
                        <Text style={styles.countryCode}>{countryCode}</Text>
                        <Ionicons name="chevron-down" size={16} color="#fff" />
                    </TouchableOpacity>
                    <TextInput
                        style={styles.phoneInput}
                        placeholder={countryCode === '+1' ? "(555) 123-4567" : "123456789"}
                        placeholderTextColor="#9ca3af"
                        value={phone}
                        onChangeText={handlePhoneChange}
                        keyboardType="phone-pad"
                        autoFocus
                    />
                </View>
                
                <TouchableOpacity 
                    style={[styles.button, !phone && styles.buttonDisabled]} 
                    onPress={handleContinue}
                    disabled={!phone}
                >
                    <Text style={[styles.buttonText, !phone && styles.buttonTextDisabled]}>Continue</Text>
                </TouchableOpacity>

                <Text style={styles.bottomText}>Don't have an account?
                    <Text style={{color: "#6D28D9"}} onPress={RegisterButton}> Sign up.</Text>
                </Text>

                {/* Email login option removed */}
            </View>

            {/* Country Picker Modal */}
            <Modal
                visible={showCountryPicker}
                animationType="slide"
                presentationStyle="pageSheet"
            >
                <SafeAreaView style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.modalTitle}>Select Country</Text>
                        <TouchableOpacity 
                            style={styles.closeButton}
                            onPress={() => setShowCountryPicker(false)}
                        >
                            <Ionicons name="close" size={24} color="#fff" />
                        </TouchableOpacity>
                    </View>
                    <FlatList
                        data={countries}
                        renderItem={renderCountryItem}
                        keyExtractor={(item, index) => `${item.code}-${item.name}-${index}`}
                        style={styles.countryList}
                    />
                </SafeAreaView>
            </Modal>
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
    phoneContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        marginBottom: 40,
        borderBottomWidth: 1,
        borderBottomColor: '#333',
        paddingBottom: 10,
    },
    countryCode: {
        fontSize: 20,
        color: '#fff',
        marginRight: 10,
        fontWeight: '600',
    },
    phoneInput: {
        flex: 1,
        height: 50,
        backgroundColor: 'transparent',
        borderWidth: 0,
        fontSize: 20,
        color: '#fff',
        textAlign: 'left',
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
    },
    emailOption: {
        color: '#6D28D9',
        textAlign: 'center',
        fontSize: 16,
        textDecorationLine: 'underline',
        marginTop: 20,
    },
    countryCodeButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 8,
        backgroundColor: '#1f1f1f',
        marginRight: 10,
    },
    modalContainer: {
        flex: 1,
        backgroundColor: '#000',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#333',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#fff',
    },
    closeButton: {
        padding: 5,
    },
    countryList: {
        flex: 1,
    },
    countryItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#1a1a1a',
    },
    countryFlag: {
        fontSize: 24,
        marginRight: 15,
    },
    countryInfo: {
        flex: 1,
    },
    countryName: {
        fontSize: 16,
        color: '#fff',
        marginBottom: 2,
    },
    countryCodeText: {
        fontSize: 14,
        color: '#9ca3af',
    },
})
