import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();

// Generate JWT token
const generateToken = (userId: string) => {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
        throw new Error('JWT_SECRET environment variable is required');
    }
    return jwt.sign({ userId }, jwtSecret, {
        expiresIn: '7d'
    });
};

// Register with phone number (after Firebase OTP verification)
export const signUp = async (req: Request, res: Response): Promise<void> => {
    try {
        const { phoneNumber, name, email, password, username } = req.body;
        
        if (!phoneNumber || !name || !password || !username) {
            res.status(400).json({ 
                message: 'Phone number, name, password, and username are required' 
            });
            return;
        }

        // Validate username format
        const usernameRegex = /^[a-zA-Z0-9_-]{3,20}$/;
        if (!usernameRegex.test(username)) {
            res.status(400).json({ 
                message: 'Username must be 3-20 characters long and contain only letters, numbers, underscores, and hyphens' 
            });
            return;
        }

        // Check if user already exists
        const existingUser = await prisma.user.findFirst({
            where: {
                OR: [
                    { phoneNumber },
                    ...(email ? [{ email }] : []),
                    { username: username.toLowerCase() }
                ]
            }
        });

        if (existingUser) {
            if (existingUser.phoneNumber === phoneNumber) {
                res.status(400).json({ message: 'Phone number is already registered' });
                return;
            }
            if (existingUser.email === email) {
                res.status(400).json({ message: 'Email is already registered' });
                return;
            }
            if (existingUser.username === username.toLowerCase()) {
                res.status(400).json({ message: 'Username is already taken' });
                return;
            }
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create user
        const user = await prisma.user.create({
            data: {
                phoneNumber,
                name,
                email: email || null,
                username: username.toLowerCase(),
                usernameChangedAt: new Date(), // Set initial timestamp
                phoneNumberVerified: true,
                emailVerified: email ? false : null,
                accounts: {
                    create: {
                        accountId: phoneNumber,
                        providerId: 'phone',
                        password: hashedPassword
                    }
                }
            },
            include: {
                accounts: true
            }
        });

        // Generate token
        const token = generateToken(user.id);

        res.json({
            token,
            user: {
                id: user.id,
                name: user.name,
                phoneNumber: user.phoneNumber,
                email: user.email,
                phoneNumberVerified: user.phoneNumberVerified,
                emailVerified: user.emailVerified,
                username: user.username,
                createdAt: user.createdAt
            }
        });
    } catch (error) {
        console.error('Sign up error:', error);
        res.status(500).json({ message: 'Registration failed' });
    }
};

// Sign in with phone number
export const signInWithPhone = async (req: Request, res: Response): Promise<void> => {
    try {
        const { phoneNumber, password } = req.body;
        
        if (!phoneNumber || !password) {
            res.status(400).json({ 
                message: 'Phone number and password are required' 
            });
            return;
        }

        // Find user by phone number
        const user = await prisma.user.findUnique({
            where: { phoneNumber },
            include: {
                accounts: {
                    where: { providerId: 'phone' }
                }
            }
        });

        if (!user || !user.accounts[0]) {
            res.status(401).json({ message: 'Invalid credentials' });
            return;
        }

        // Verify password
        if (!user.accounts[0].password) {
            res.status(401).json({ message: 'Invalid credentials' });
            return;
        }
        
        const isValidPassword = await bcrypt.compare(password, user.accounts[0].password);
        
        if (!isValidPassword) {
            res.status(401).json({ message: 'Invalid credentials' });
            return;
        }

        // Generate token
        const token = generateToken(user.id);

        res.json({
            token,
            user: {
                id: user.id,
                name: user.name,
                phoneNumber: user.phoneNumber,
                email: user.email,
                phoneNumberVerified: user.phoneNumberVerified,
                emailVerified: user.emailVerified,
                username: user.username,
                createdAt: user.createdAt
            }
        });
    } catch (error) {
        console.error('Sign in error:', error);
        res.status(500).json({ message: 'Sign in failed' });
    }
};

// Sign in with phone (OTP-verified client-side)
export const signInWithPhoneOTP = async (req: Request, res: Response): Promise<void> => {
    try {
        const { phoneNumber } = req.body;

        if (!phoneNumber) {
            res.status(400).json({ message: 'Phone number is required' });
            return;
        }

        const user = await prisma.user.findUnique({ where: { phoneNumber } });
        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        const token = generateToken(user.id);

        res.json({
            token,
            user: {
                id: user.id,
                name: user.name,
                phoneNumber: user.phoneNumber,
                email: user.email,
                phoneNumberVerified: user.phoneNumberVerified,
                emailVerified: user.emailVerified,
                username: user.username,
                createdAt: user.createdAt
            }
        });
    } catch (error) {
        console.error('Sign in (OTP) error:', error);
        res.status(500).json({ message: 'Sign in failed' });
    }
};

// Change password (requires auth header)
export const changePassword = async (req: Request, res: Response): Promise<void> => {
    try {
        const user = (req as any).user as { id: string } | undefined
        if (!user?.id) {
            res.status(401).json({ message: 'Unauthorized' })
            return
        }

        const { currentPassword, newPassword } = req.body as { currentPassword?: string; newPassword?: string }
        if (!currentPassword || !newPassword) {
            res.status(400).json({ message: 'Current and new password are required' })
            return
        }

        // Find the phone account for the user
        const account = await prisma.account.findFirst({
            where: { userId: user.id, providerId: 'phone' }
        })

        if (!account || !account.password) {
            res.status(400).json({ message: 'No password account found for this user' })
            return
        }

        const valid = await bcrypt.compare(currentPassword, account.password)
        if (!valid) {
            res.status(400).json({ message: 'Invalid password' })
            return
        }

        const hashed = await bcrypt.hash(newPassword, 12)
        await prisma.account.update({
            where: { id: account.id },
            data: { password: hashed }
        })

        res.json({ ok: true })
    } catch (error) {
        console.error('Change password error:', error)
        res.status(500).json({ message: 'Failed to change password' })
    }
}

// Sign in with email (fallback)
export const signInWithEmail = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body;
        
        if (!email || !password) {
            res.status(400).json({ 
                message: 'Email and password are required' 
            });
            return;
        }

        // Find user by email
        const user = await prisma.user.findUnique({
            where: { email },
            include: {
                accounts: {
                    where: { providerId: 'email' }
                }
            }
        });

        if (!user || !user.accounts[0]) {
            res.status(401).json({ message: 'Invalid credentials' });
            return;
        }

        // Verify password
        if (!user.accounts[0].password) {
            res.status(401).json({ message: 'Invalid credentials' });
            return;
        }
        
        const isValidPassword = await bcrypt.compare(password, user.accounts[0].password);
        
        if (!isValidPassword) {
            res.status(401).json({ message: 'Invalid credentials' });
            return;
        }

        // Generate token
        const token = generateToken(user.id);

        res.json({
            token,
            user: {
                id: user.id,
                name: user.name,
                phoneNumber: user.phoneNumber,
                email: user.email,
                phoneNumberVerified: user.phoneNumberVerified,
                emailVerified: user.emailVerified,
                username: user.username,
                createdAt: user.createdAt
            }
        });
    } catch (error) {
        console.error('Sign in error:', error);
        res.status(500).json({ message: 'Sign in failed' });
    }
};

// Verify token middleware
export const verifyToken = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const token = req.headers.authorization?.replace('Bearer ', '');
        
        if (!token) {
            res.status(401).json({ message: 'No token provided' });
            return;
        }

        const jwtSecret = process.env.JWT_SECRET;
        if (!jwtSecret) {
            res.status(500).json({ message: 'Server configuration error' });
            return;
        }
        const decoded = jwt.verify(token, jwtSecret) as any;
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId }
        });

        if (!user) {
            res.status(401).json({ message: 'Invalid token' });
            return;
        }

        (req as any).user = user;
        next();
    } catch (error) {
        res.status(401).json({ message: 'Invalid token' });
        return;
    }
};

// Get current user
export const getCurrentUser = async (req: Request, res: Response): Promise<void> => {
    try {
        const user = (req as any).user;
        
        res.json({
            user: {
                id: user.id,
                name: user.name,
                phoneNumber: user.phoneNumber,
                email: user.email,
                phoneNumberVerified: user.phoneNumberVerified,
                emailVerified: user.emailVerified,
                username: user.username,
                usernameChangedAt: user.usernameChangedAt,
                image: user.image,
                createdAt: user.createdAt,
                notificationPreferences: user.notificationPreferences
            }
        });
    } catch (error) {
        console.error('Get current user error:', error);
        res.status(500).json({ message: 'Failed to get user' });
    }
};

// Get user by ID (for chat display purposes)
export const getUserById = async (req: Request, res: Response): Promise<void> => {
    try {
        const { userId } = req.params;
        
        if (!userId) {
            res.status(400).json({ message: 'User ID is required' });
            return;
        }

        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                name: true,
                username: true,
                image: true,
                // Don't expose sensitive information like phone/email
            }
        });

        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        res.json({ user });
    } catch (error) {
        console.error('Get user by ID error:', error);
        res.status(500).json({ message: 'Failed to get user' });
    }
};

// Get user by username (for @mention profile lookups)
export const getUserByUsername = async (req: Request, res: Response): Promise<void> => {
    try {
        const { username } = req.params;
        
        if (!username) {
            res.status(400).json({ message: 'Username is required' });
            return;
        }

        const user = await prisma.user.findFirst({
            where: { username: username.toLowerCase() },
            select: {
                id: true,
                name: true,
                username: true,
                image: true,
                // Don't expose sensitive information like phone/email
            }
        });

        if (!user) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        res.json({ user });
    } catch (error) {
        console.error('Get user by username error:', error);
        res.status(500).json({ message: 'Failed to get user' });
    }
};

// Update user information
export const updateUser = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = (req as any).user.id;
        const { name, username, email } = req.body;
        
        // Validate input
        if (!name && !username && !email) {
            res.status(400).json({ message: 'At least one field (name, username, or email) is required' });
            return;
        }

        // Get current user data first
        const currentUser = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!currentUser) {
            res.status(404).json({ message: 'User not found' });
            return;
        }

        // If username is being updated, check restrictions
        if (username) {
            // Validate username format
            const usernameRegex = /^[a-zA-Z0-9_-]{3,20}$/;
            if (!usernameRegex.test(username)) {
                res.status(400).json({ 
                    message: 'Username must be 3-20 characters long and contain only letters, numbers, underscores, and hyphens' 
                });
                return;
            }

            // Check if username is being changed (not just updated to the same value)
            if (currentUser.username !== username.toLowerCase()) {
                // Check cooldown period
                if (currentUser.usernameChangedAt) {
                    const twoWeeksAgo = new Date();
                    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
                    
                    if (currentUser.usernameChangedAt > twoWeeksAgo) {
                        const nextChangeDate = new Date(currentUser.usernameChangedAt);
                        nextChangeDate.setDate(nextChangeDate.getDate() + 14);
                        const daysRemaining = Math.ceil((nextChangeDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                        
                        res.status(400).json({ 
                            message: `You can only change your username once every 14 days. Try again in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}.`,
                            daysRemaining
                        });
                        return;
                    }
                }

                // Check if new username is already taken
                const existingUser = await prisma.user.findFirst({
                    where: {
                        username: username.toLowerCase(),
                        NOT: { id: userId }
                    }
                });

                if (existingUser) {
                    res.status(400).json({ message: 'Username is already taken' });
                    return;
                }
            }
        }

        // Validate name format if provided
        if (name && name.trim().split(/\s+/).length < 2) {
            res.status(400).json({ message: 'Please enter both a first and last name' });
            return;
        }

        // Prepare update data
        const updateData: any = {
            ...(name && { name: name.trim() }),
            ...(email !== undefined && { email: email || null })
        };

        // If username is being changed, update it and set the timestamp
        if (username) {
            if (currentUser.username !== username.toLowerCase()) {
                updateData.username = username.toLowerCase();
                updateData.usernameChangedAt = new Date();
            } else if (!currentUser.username) {
                // First time setting username
                updateData.username = username.toLowerCase();
                updateData.usernameChangedAt = new Date();
            }
        }

        // Update user
        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: updateData
        });

        res.json({
            message: 'User updated successfully',
            user: {
                id: updatedUser.id,
                name: updatedUser.name,
                phoneNumber: updatedUser.phoneNumber,
                email: updatedUser.email,
                phoneNumberVerified: updatedUser.phoneNumberVerified,
                emailVerified: updatedUser.emailVerified,
                username: updatedUser.username,
                usernameChangedAt: updatedUser.usernameChangedAt,
                image: updatedUser.image,
                createdAt: updatedUser.createdAt
            }
        });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ message: 'Failed to update user' });
    }
};

// Update user privacy settings
export const updatePrivacySettings = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = (req as any).user.id;
        const { isPrivateAccount } = req.body;
        
        // Validate input
        if (typeof isPrivateAccount !== 'boolean') {
            res.status(400).json({ message: 'isPrivateAccount must be a boolean value' });
            return;
        }

        // Update user privacy setting
        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: { isPrivateAccount },
            select: {
                id: true,
                name: true,
                email: true,
                emailVerified: true,
                username: true,
                usernameChangedAt: true,
                isPrivateAccount: true,
                createdAt: true
            }
        });

        res.json({
            message: 'Privacy settings updated successfully',
            user: updatedUser
        });
    } catch (error) {
        console.error('Update privacy settings error:', error);
        res.status(500).json({ message: 'Failed to update privacy settings' });
    }
};

// Update user profile picture
export const updateProfilePicture = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = (req as any).user.id;
        const { imageUrl } = req.body;
        
        // Validate input
        if (!imageUrl || typeof imageUrl !== 'string') {
            res.status(400).json({ message: 'Valid image URL is required' });
            return;
        }

        // Update user profile picture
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
                image: true,
                createdAt: true
            }
        });

        res.json({
            message: 'Profile picture updated successfully',
            user: updatedUser
        });
    } catch (error) {
        console.error('Update profile picture error:', error);
        res.status(500).json({ message: 'Failed to update profile picture' });
    }
};

// Update notification preferences
export const updateNotificationPreferences = async (req: Request, res: Response): Promise<void> => {
    try {
        const userId = (req as any).user.id;
        const { level } = req.body;
        
        // Validate level
        const validLevels = ['none', 'messages_only', 'all'];
        if (!level || !validLevels.includes(level)) {
            res.status(400).json({ 
                message: 'Invalid notification level. Must be one of: none, messages_only, all' 
            });
            return;
        }

        // Update user notification preferences
        await prisma.user.update({
            where: { id: userId },
            data: { notificationPreferences: level }
        });

        res.json({ 
            message: 'Notification preferences updated successfully',
            level 
        });
    } catch (error) {
        console.error('Update notification preferences error:', error);
        res.status(500).json({ message: 'Failed to update notification preferences' });
    }
};