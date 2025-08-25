import { router, Stack } from "expo-router";
import { useAuth } from "../contexts/authContext"
import { useEffect} from 'react'
import { View } from 'react-native'
import { RegisterProvider } from "../contexts/registerContext"
import CircularLoader from "../components/common/CircularLoader"


export default function RootLayout() {
  const { isAuthenticated, loading } = useAuth()

  useEffect(() => {
    if (!loading && isAuthenticated) {
      router.replace('/(protected)/home/friends')
    }
  }, [isAuthenticated, loading])

  if (loading) {
          return (
              <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
                  <CircularLoader size="small" />
              </View>
          )
      }
  return (
    <RegisterProvider>
    <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="register-name" />
        <Stack.Screen name="register-username" />
        <Stack.Screen name="register-password" />
        <Stack.Screen name="register-otp" />
    </Stack>
    </RegisterProvider>
  )
}