import { Alert } from 'react-native'


export const handleEmailChange = async (email: string) => {
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        if (!email) {
            Alert.alert("Please enter a new email.")
            return
        }
        if (!validEmail) {
            Alert.alert("Pleas enter a valid email.")
            return
        }

        try {
            const response = await fetch(`https://server.flopp.app/api/auth/change-email`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ newEmail:email, callbackURL: "flopp://login" })
                })
            if (response.ok) {
                Alert.alert("Email change sent", "Please approve the email change sent to your current email.")
            }
            else {
                const data = await response.json()
                Alert.alert("Name change failed", data.message || "Unknown error.")
                return
                }
        }
        catch (err: any) {
            Alert.alert('Network Error', err.message)
        }
}


