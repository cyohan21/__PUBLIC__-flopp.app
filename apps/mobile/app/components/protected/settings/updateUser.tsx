import React, { useState } from 'react'
import { Alert } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'


export const handleNameChange = async (name: string) => {
        if (!name) {
            Alert.alert("Please enter a name.")
            return null
        }
        if (name.trim().split(/\s+/).length < 2) {
            Alert.alert("Please enter both a first and last name.")
            return null
        }
        try {
            const token = await AsyncStorage.getItem('authToken')
            if (!token) {
                Alert.alert("Authentication Error", "Please log in again.")
                return null
            }
            const response = await fetch(`https://server.flopp.app/api/auth/update-user`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ name })
                })
            if (response.ok) {
                const data = await response.json()
                // Merge updated name into local userInfo
                const userInfo = await AsyncStorage.getItem('userInfo')
                if (userInfo) {
                    const parsed = JSON.parse(userInfo)
                    const updated = { ...parsed, ...data.user, name: data.user?.name ?? name }
                    await AsyncStorage.setItem('userInfo', JSON.stringify(updated))
                }
                Alert.alert("Name successfully changed", "Your name has been updated.")
                return data.user || { name }
            }
            else {
                const data = await response.json()
                Alert.alert("Name change failed", data.message || "Unknown error.")
                return null
                }
        }
        catch (err: any) {
            Alert.alert('Network Error', err.message)
            return null
        }
}

export const handleUsernameChange = async (username: string) => {
        if (!username) {
            Alert.alert("Please enter a username.")
            return null
        }
        
        // Basic client-side validation
        const usernameRegex = /^[a-zA-Z0-9_-]{3,20}$/;
        if (!usernameRegex.test(username)) {
            Alert.alert("Invalid username", "Username must be 3-20 characters long and contain only letters, numbers, underscores, and hyphens.")
            return null
        }
        
        try {
            const token = await AsyncStorage.getItem('authToken')
            if (!token) {
                Alert.alert("Authentication Error", "Please log in again.")
                return null
            }
            const response = await fetch(`https://server.flopp.app/api/auth/update-user`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ username })
                })
            if (response.ok) {
                const data = await response.json()
                // Merge updated username into local userInfo so UI refreshes immediately
                const userInfo = await AsyncStorage.getItem('userInfo')
                if (userInfo) {
                    const parsed = JSON.parse(userInfo)
                    const updated = { 
                        ...parsed, 
                        ...data.user,
                        username: data.user?.username ?? username.toLowerCase(),
                        usernameChangedAt: data.user?.usernameChangedAt ?? parsed.usernameChangedAt
                    }
                    await AsyncStorage.setItem('userInfo', JSON.stringify(updated))
                }
                Alert.alert("Username successfully changed", "Your new username is now active!")
                return data.user || { username: username.toLowerCase() }
            }
            else {
                const data = await response.json()
                if (data.daysRemaining) {
                    Alert.alert("Username Change Restricted", data.message)
                } else {
                    Alert.alert("Username change failed", data.message || "Unknown error.")
                }
                return null
                }
        }
        catch (err: any) {
            Alert.alert('Network Error', err.message)
            return null
        }
}

export const handlePrivacyChange = async (isPrivateAccount: boolean) => {
        try {
            const token = await AsyncStorage.getItem('authToken')
            if (!token) {
                Alert.alert("Authentication Error", "Please log in again.")
                return null
            }
            const response = await fetch(`https://server.flopp.app/api/auth/update-privacy`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ isPrivateAccount })
                })
            if (response.ok) {
                const data = await response.json()
                // Merge updated privacy setting into local userInfo
                const userInfo = await AsyncStorage.getItem('userInfo')
                if (userInfo) {
                    const parsed = JSON.parse(userInfo)
                    const updated = { ...parsed, ...data.user, isPrivateAccount: data.user?.isPrivateAccount ?? isPrivateAccount }
                    await AsyncStorage.setItem('userInfo', JSON.stringify(updated))
                }
                Alert.alert("Privacy Settings Updated", `Your account is now ${isPrivateAccount ? 'private' : 'public'}.`)
                return data.user || { isPrivateAccount }
            }
            else {
                const data = await response.json()
                Alert.alert("Privacy update failed", data.message || "Unknown error.")
                return null
                }
        }
        catch (err: any) {
            Alert.alert('Network Error', err.message)
            return null
        }
}