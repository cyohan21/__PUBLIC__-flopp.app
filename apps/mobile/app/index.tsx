import { useEffect, useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { router, Link } from 'expo-router'
import { useAuth } from './contexts/authContext'
import { useFonts } from 'expo-font'
import CircularLoader from './components/common/CircularLoader'
import {OneSignal, LogLevel} from 'react-native-onesignal'

// Initialize OneSignal
const initializeOneSignal = () => {
    // Debug logging (remove or set to .None in production)
    OneSignal.Debug.setLogLevel(LogLevel.Verbose);
  
    // Get OneSignal App ID from environment variable
    const oneSignalAppId = process.env.EXPO_PUBLIC_ONESIGNAL_APP_ID;
    
    if (!oneSignalAppId) {
      console.warn('OneSignal App ID not found in environment variables');
      return;
    }
    
    OneSignal.initialize(oneSignalAppId);
  
    // Request permission (true = show system prompt)
    OneSignal.Notifications.requestPermission(true);
  
    // Make sure notifications don’t show when foregrounded
    OneSignal.Notifications.addEventListener('foregroundWillDisplay', (event) => {
      event.preventDefault(); // suppress visual notification
      // Optional: use the payload in-app
      console.log("Foreground notification suppressed:", event.getNotification());
    });
  };
  
  initializeOneSignal();


export default function GetStarted() {
    const { isAuthenticated, loading, hasSeenWalkthrough } = useAuth();
    const [isReady, setIsReady] = useState(false);
    
    const [fontsLoaded] = useFonts({
        'CatamaranExtraBold': require('../assets/fonts/Catamaran-ExtraBold.ttf'),
    });
    
    useEffect(() => {
        // Wait for auth to complete and add a small buffer
        if (!loading) {
            const timer = setTimeout(() => {
                setIsReady(true);
            }, 300);

            return () => clearTimeout(timer);
        }
    }, [loading]);

    // If user is authenticated, check if they need to see walkthrough
    useEffect(() => {
        if (isAuthenticated && isReady) {
            if (!hasSeenWalkthrough) {
                console.log('New user, showing walkthrough')
                router.replace('/walkthrough')
            } else {
                console.log('Returning user, redirecting to home')
                router.replace('/(protected)/home/friends')
            }
        }
    }, [isAuthenticated, isReady, hasSeenWalkthrough]);

    // Fallback redirect - if user is authenticated but not redirected after a delay
    useEffect(() => {
        if (isAuthenticated && isReady) {
            const fallbackTimer = setTimeout(() => {
                console.log('Fallback redirect triggered')
                if (!hasSeenWalkthrough) {
                    router.replace('/walkthrough')
                } else {
                    router.replace('/(protected)/home/friends')
                }
            }, 1000);
            
            return () => clearTimeout(fallbackTimer);
        }
    }, [isAuthenticated, isReady, hasSeenWalkthrough]);

    // Show loading while not ready OR if fonts aren't loaded
    if (!isReady || !fontsLoaded) {
        return (
            <View style={styles.container}>
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <CircularLoader size="large" />
                </View>
            </View>
        );
    }

    const handleGetStarted = () => {
        router.push("/(register)/register-name")
    }

    const handleLogin = () => {
        router.push("/(auth)/login")
    }

    return (
        <View style={styles.container}>
            <View style={styles.mainContent}>
                <Text style={styles.logoText}>flopp</Text>
                <Text style={styles.promptText}>Unfiltered. Unpaid. Unbothered.</Text>
                
                <TouchableOpacity style={styles.getStartedButton} onPress={handleGetStarted}>
                    <Text style={styles.getStartedButtonText}>Get Started</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.loginButton} onPress={handleLogin}>
                    <Text style={styles.loginButtonText}>Login</Text>
                </TouchableOpacity>
                <Text style={styles.bottomText}>By proceeding to use Flopp, you agree to our
                    <Link href="/terms-of-service">
                    <Text style={{color: '#6D28D9'}}> Terms of Service </Text>
                    </Link>
                    and
                    <Link href="/privacy-policy">
                    <Text style={{color: '#6D28D9'}}> Privacy Policy.</Text>
                    </Link>
                </Text>
            </View>
        </View>
    )
}

const styles = StyleSheet.create ({
    container: {
        flex: 1,
        backgroundColor: '#000',
    },
    mainContent: {
        flex: 1,
        justifyContent: 'flex-start',
        alignItems: 'center',
        paddingTop: 120,
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    logoText: {
        fontSize: 48,
        fontFamily: 'CatamaranExtraBold',
        color: '#fff',
        marginBottom: 30,
        letterSpacing: -1,
    },
    promptText: {
        fontSize: 22,
        color: '#fff',
        textAlign: 'center',
        marginBottom: 80,
        lineHeight: 28,
    },
    getStartedButton: {
        width: '100%',
        backgroundColor: '#6D28D9',
        paddingVertical: 18,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 16,
    },
    getStartedButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600'
    },
    loginButton: {
        width: '100%',
        backgroundColor: '#374151',
        paddingVertical: 18,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 40,
    },
    loginButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600'
    },
    bottomText: {
        color: '#6b7280',
        textAlign: 'center',
        fontSize: 14,
        lineHeight: 20,
    }
})