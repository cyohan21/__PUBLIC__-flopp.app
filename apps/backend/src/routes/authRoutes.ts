import express from 'express';
import {
    signUp,
    signInWithPhone,
    signInWithPhoneOTP,
    verifyToken,
    getCurrentUser,
    getUserById,
    getUserByUsername,
    updateUser,
    changePassword,
    updatePrivacySettings,
    updateProfilePicture,
    updateNotificationPreferences
} from '../controllers/authController';
import { deleteUser } from '../controllers/deleteUser';
import { uploadProfilePicture, uploadSingle } from '../controllers/uploadController';

const router = express.Router();

// Public routes
router.post('/sign-up', signUp);
router.post('/sign-in/phone', signInWithPhone);
router.post('/sign-in/phone-otp', signInWithPhoneOTP);

// Protected routes
router.get('/me', verifyToken, getCurrentUser);
router.get('/user/:userId', verifyToken, getUserById);
router.get('/user/username/:username', verifyToken, getUserByUsername);
router.post('/update-user', verifyToken, updateUser);
router.post('/update-privacy', verifyToken, updatePrivacySettings);
router.post('/update-profile-picture', verifyToken, updateProfilePicture);
router.post('/upload-profile-picture', verifyToken, uploadSingle, uploadProfilePicture);
router.post('/delete-user', verifyToken, deleteUser);
router.post('/change-password', verifyToken, changePassword);

export default router; 