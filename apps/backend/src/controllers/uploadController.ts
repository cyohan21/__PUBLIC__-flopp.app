import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import multer from 'multer';
import { uploadFileToStorage, deleteFileFromStorage } from '../services/firebaseAdminService';

const prisma = new PrismaClient();

// Extend Express Request type to include file
interface MulterRequest extends Request {
  file?: Express.Multer.File;
}

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit for profile pictures
  },
  fileFilter: (_req, file, cb) => {
    // Only allow image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

// Generate unique filename
const generateFilename = (userId: string, originalName: string): string => {
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 8);
  const extension = originalName.split('.').pop() || 'jpg';
  return `profile_${userId}_${timestamp}_${randomSuffix}.${extension}`;
};

// Upload profile picture
export const uploadProfilePicture = async (req: MulterRequest, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.id;
    
    if (!req.file) {
      res.status(400).json({ message: 'No file uploaded' });
      return;
    }

    console.log('Uploading profile picture for user:', userId);
    console.log('File info:', {
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size
    });

    // Get current user to check for existing profile picture
    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      select: { image: true }
    });

    // Generate unique filename
    const filename = generateFilename(userId, req.file.originalname);
    
    // Upload to Firebase Storage
    const imageUrl = await uploadFileToStorage(
      req.file.buffer,
      filename,
      req.file.mimetype,
      'profile-pictures'
    );

    // Update user's profile picture in database
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: { image: imageUrl },
      select: {
        id: true,
        name: true,
        email: true,
        emailVerified: true,
        username: true,
        usernameChangedAt: true,
        image: true
      }
    });

    // Delete old profile picture if it exists
    if (currentUser?.image) {
      try {
        await deleteFileFromStorage(currentUser.image);
      } catch (error) {
        console.warn('Failed to delete old profile picture:', error);
      }
    }

    res.json({
      message: 'Profile picture uploaded successfully',
      user: updatedUser,
      imageUrl
    });

  } catch (error) {
    console.error('Profile picture upload error:', error);
    res.status(500).json({ 
      message: 'Failed to upload profile picture',
      error: error instanceof Error ? error.message : String(error)
    });
  }
};

// Multer middleware for single file upload
export const uploadSingle = upload.single('profilePicture');

export default {
  uploadProfilePicture,
  uploadSingle
};