import { initializeApp } from 'firebase/app';
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';

// Firebase web SDK configuration
const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  projectId: process.env.FIREBASE_PROJECT_ID,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.FIREBASE_APP_ID
};

// Validate Firebase configuration
const requiredEnvVars = [
  'FIREBASE_API_KEY',
  'FIREBASE_AUTH_DOMAIN', 
  'FIREBASE_PROJECT_ID',
  'FIREBASE_STORAGE_BUCKET',
  'FIREBASE_MESSAGING_SENDER_ID',
  'FIREBASE_APP_ID'
];

const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);
if (missingVars.length > 0) {
  console.warn(`[Firebase] Missing environment variables: ${missingVars.join(', ')}`);
}

// Initialize Firebase app
const app = initializeApp(firebaseConfig);
const storage = getStorage(app);

// Upload file to Firebase Storage
export const uploadFileToStorage = async (
  buffer: Buffer,
  filename: string,
  contentType: string,
  folder: string = 'uploads'
): Promise<string> => {
  try {
    const storageRef = ref(storage, `${folder}/${filename}`);
    
    // Upload the file
    const metadata = {
      contentType,
      cacheControl: 'public, max-age=31536000', // 1 year cache
    };
    
    const snapshot = await uploadBytes(storageRef, buffer, metadata);
    
    // Get the download URL
    const downloadURL = await getDownloadURL(snapshot.ref);
    
    console.log('File uploaded successfully:', downloadURL);
    return downloadURL;
    
  } catch (error) {
    console.error('Error uploading file to Firebase Storage:', error);
    throw new Error(`Failed to upload file: ${error instanceof Error ? error.message : String(error)}`);
  }
};

// Delete file from Firebase Storage
export const deleteFileFromStorage = async (fileUrl: string): Promise<void> => {
  try {
    // Extract path from URL
    const url = new URL(fileUrl);
    const pathMatch = url.pathname.match(/\/b\/[^\/]+\/o\/(.+)$/);
    if (!pathMatch) {
      // Try alternative URL format
      const altMatch = fileUrl.match(/storage\.googleapis\.com\/[^\/]+\/(.+)$/);
      if (altMatch) {
        const filePath = decodeURIComponent(altMatch[1]);
        const fileRef = ref(storage, filePath);
        await deleteObject(fileRef);
        console.log('File deleted successfully:', fileUrl);
        return;
      }
      throw new Error('Invalid file URL format');
    }
    
    const filePath = decodeURIComponent(pathMatch[1].replace(/%2F/g, '/'));
    const fileRef = ref(storage, filePath);
    await deleteObject(fileRef);
    
    console.log('File deleted successfully:', fileUrl);
  } catch (error) {
    console.warn('Failed to delete file:', error);
    // Don't throw error for cleanup operations
  }
};

export default {
  uploadFileToStorage,
  deleteFileFromStorage,
};