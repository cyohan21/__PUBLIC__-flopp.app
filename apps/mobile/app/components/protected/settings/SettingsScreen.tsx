import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, Alert, Linking } from 'react-native'
import React, { useState } from 'react'
import { useAuth } from '../../../contexts/authContext'
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router'
import * as Haptics from 'expo-haptics'
import NotificationPreferences from './notificationPreferences'
import ChangePassword from './changePassword'
import WalkthroughScreen from '../../../walkthrough'
import popupStyles from "../../../styles/popup"
import AccountScreen from './AccountScreen'
import CircularLoader from '../../common/CircularLoader'

interface SettingsScreenProps {
  onClose?: () => void;
}

export default function SettingsScreen({ onClose }: SettingsScreenProps) {
    const { user, logout } = useAuth()
    const router = useRouter()

    const [showNotificationPreferences, setShowNotificationPreferences] = useState(false)
    const [showWalkthrough, setShowWalkthrough] = useState(false)
    const [showAccount, setShowAccount] = useState(false)
    const [showChangePassword, setShowChangePassword] = useState(false)
    const [isLoggingOut, setIsLoggingOut] = useState(false)

    const handleBack = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        if (onClose) {
            onClose();
        }
    }

    const handleAccount = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setShowAccount(true);
    }

    const handleChangePassword = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        // Close Account modal and open Change Password as full-screen modal
        setShowAccount(false);
        setTimeout(() => setShowChangePassword(true), 150);
    }

    const HandleChangeNotis = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setShowNotificationPreferences(true)
    }

    const HandleAbout = () => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (onClose) {
        onClose();
      }
      // Small delay to allow modal to close before navigation
      setTimeout(() => {
        router.push('/about');
      }, 100);
    }

    const HandleTOS = () => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (onClose) {
        onClose();
      }
      // Small delay to allow modal to close before navigation
      setTimeout(() => {
        router.push('/terms-of-service');
      }, 100);
    }

    const HandlePrivacyPolicy = () => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (onClose) {
        onClose();
      }
      // Small delay to allow modal to close before navigation
      setTimeout(() => {
        router.push('/privacy-policy');
      }, 100);
    }

    const HandleContactSupport = () => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      Linking.openURL('mailto:hello@flopp.app');
      return
    }

      const HandleLogout = async () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        Alert.alert(
          'Logout',
          'Are you sure you want to log out?',
          [
            {text: 'Cancel', style: 'cancel',},
            {text: 'Log Out', style: 'destructive',
              onPress: async () => {
                // Show loading overlay, then logout
                setIsLoggingOut(true)
                await logout()
              }}],
          { cancelable: true }
        );
      }
    // Delete account navigation
    const HandleDeleteAccount = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        if (onClose) {
            onClose();
        }
        // Small delay to allow modal to close before navigation
        setTimeout(() => {
            router.push('/delete-account');
        }, 100);
    }

    return (
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={handleBack}>
            <MaterialCommunityIcons name="arrow-left" size={24} color="#6D28D9" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Settings</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          <View style={styles.innerContainer}>
            {/* Walkthrough Button */}
            <TouchableOpacity 
              style={styles.walkthroughButton}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowWalkthrough(true);
              }}
            >
              <MaterialCommunityIcons name="play-circle" size={24} color="#6D28D9" />
              <Text style={styles.walkthroughText}>Replay App Walkthrough</Text>
            </TouchableOpacity>

            {/* Account Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Account</Text>
              <TouchableOpacity style={styles.menuItem} onPress={handleAccount}>
                <MaterialCommunityIcons name="account-cog" size={24} color="#6D28D9" />
                <Text style={styles.menuText}>Manage Account</Text>
                <MaterialCommunityIcons name="chevron-right" size={20} color="#666" />
              </TouchableOpacity>
            </View>

            {/* Preferences Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Preferences</Text>
              <TouchableOpacity style={styles.menuItem} onPress={HandleChangeNotis}>
                <MaterialCommunityIcons name="bell-outline" size={24} color="#6D28D9" />
                <Text style={styles.menuText}>Notification Preferences</Text>
                <MaterialCommunityIcons name="chevron-right" size={20} color="#666" />
              </TouchableOpacity>
            </View>

            {/* Legal Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Legal</Text>
              <TouchableOpacity style={styles.menuItem} onPress={HandleAbout}>
                <MaterialCommunityIcons name="information-outline" size={24} color="#6D28D9" />
                <Text style={styles.menuText}>About</Text>
                <MaterialCommunityIcons name="chevron-right" size={20} color="#666" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.menuItem} onPress={HandleTOS}>
                <MaterialCommunityIcons name="file-document-outline" size={24} color="#6D28D9" />
                <Text style={styles.menuText}>Terms of Service</Text>
                <MaterialCommunityIcons name="chevron-right" size={20} color="#666" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.menuItem} onPress={HandlePrivacyPolicy}>
                <MaterialCommunityIcons name="shield-check-outline" size={24} color="#6D28D9" />
                <Text style={styles.menuText}>Privacy Policy</Text>
                <MaterialCommunityIcons name="chevron-right" size={20} color="#666" />
              </TouchableOpacity>
            </View>

            {/* Support Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Support</Text>
              <TouchableOpacity style={styles.menuItem} onPress={HandleContactSupport}>
                <MaterialCommunityIcons name="help-circle-outline" size={24} color="#6D28D9" />
                <Text style={styles.menuText}>Contact Support</Text>
                <MaterialCommunityIcons name="chevron-right" size={20} color="#666" />
              </TouchableOpacity>
            </View>

            {/* Account Management Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Account Management</Text>
              <TouchableOpacity style={styles.menuItem} onPress={HandleLogout}>
                <MaterialCommunityIcons name="logout" size={24} color="#e91717" />
                <Text style={[styles.menuText, { color: '#e91717' }]}>Logout</Text>
                <MaterialCommunityIcons name="chevron-right" size={20} color="#666" />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.menuItem, styles.deleteItem]} onPress={HandleDeleteAccount}>
                <MaterialCommunityIcons name="delete" size={24} color="white" />
                <Text style={[styles.menuText, { color: 'white' }]}>Delete Account</Text>
                <MaterialCommunityIcons name="chevron-right" size={20} color="white" />
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>

        {/* Account Modal */}
        <Modal
          visible={showAccount}
          animationType="slide"
          presentationStyle="fullScreen"
          onRequestClose={() => setShowAccount(false)}
        >
          <AccountScreen onClose={() => setShowAccount(false)} onChangePassword={handleChangePassword} />
        </Modal>

        {/* Change Password Modal */}
        <Modal
          visible={showChangePassword}
          animationType="slide"
          presentationStyle="fullScreen"
          onRequestClose={() => setShowChangePassword(false)}
        >
          <ChangePassword onClose={() => setShowChangePassword(false)} />
        </Modal>

        {/* Notification Preferences Modal */}
        <Modal
          visible={showNotificationPreferences}
          animationType="slide"
          transparent={true}
          statusBarTranslucent={true}
          onRequestClose={() => setShowNotificationPreferences(false)}
        >
          <View style={popupStyles.container}>
            <View style={popupStyles.screen}>
              <TouchableOpacity
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setShowNotificationPreferences(false);
                }}
                style={styles.modalCloseButton}
              >
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
              <NotificationPreferences onClose={() => setShowNotificationPreferences(false)} />
            </View>
          </View>
        </Modal>

        {/* Walkthrough Modal */}
        {showWalkthrough && (
          <Modal
            visible={showWalkthrough}
            animationType="slide"
            presentationStyle="fullScreen"
          >
            <WalkthroughScreen 
              isRewatch={true}
              onComplete={() => {
                setShowWalkthrough(false);
              }}
            />
          </Modal>
        )}
        {isLoggingOut && (
          <View style={styles.logoutOverlay}>
            <CircularLoader size="large" />
            <Text style={styles.logoutText}>Logging out...</Text>
          </View>
        )}
      </View>
    )
  }

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: '#000',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingTop: 60,
      paddingBottom: 20,
      backgroundColor: '#000',
      borderBottomWidth: 1,
      borderBottomColor: '#333',
    },
    backButton: {
      padding: 8,
      borderRadius: 20,
      backgroundColor: '#333',
    },
    headerTitle: {
      fontSize: 20,
      fontWeight: '600',
      color: '#fff',
    },
    headerSpacer: {
      width: 40,
    },
    scrollContainer: {
      flexGrow: 1,
      paddingBottom: 20,
    },
    innerContainer: {
      paddingHorizontal: 20,
    },
    walkthroughButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#1a1a1a',
      paddingVertical: 16,
      paddingHorizontal: 20,
      borderRadius: 12,
      marginVertical: 20,
      borderWidth: 1,
      borderColor: '#6D28D9',
    },
    walkthroughText: {
      fontSize: 16,
      fontWeight: '500',
      color: '#6D28D9',
      marginLeft: 12,
    },
    section: {
      marginBottom: 30,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: '#fff',
      marginBottom: 15,
      marginTop: 10,
    },
    menuItem: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#1a1a1a',
      paddingVertical: 16,
      paddingHorizontal: 20,
      borderRadius: 12,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: '#333',
    },
    menuText: {
      flex: 1,
      fontSize: 16,
      fontWeight: '500',
      color: '#fff',
      marginLeft: 16,
    },
    deleteItem: {
      backgroundColor: '#e91717',
      borderColor: '#e91717',
    },
    modalCloseButton: {
      position: 'absolute',
      top: 15,
      right: 15,
      zIndex: 1,
      padding: 8,
      borderRadius: 20,
      backgroundColor: 'rgba(255,255,255,0.2)',
    },
    modalCloseText: {
      fontSize: 18,
      fontWeight: 'bold',
      color: '#fff',
    },
    logoutOverlay: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.6)',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 999,
    },
    logoutText: {
      marginTop: 12,
      color: '#fff',
      fontSize: 14,
    }
  }) 