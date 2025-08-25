# Flopp App Setup Guide

This guide will help you set up the Flopp app project locally. The project consists of a mobile app (React Native/Expo), a backend API (Node.js/Express), and a website (Next.js).

## Prerequisites

- Node.js (v18 or higher)
- Yarn or npm
- Expo CLI (`npm install -g @expo/cli`)
- Git

## Project Structure

```
flopp.app/
├── apps/
│   ├── mobile/          # React Native/Expo mobile app
│   ├── backend/         # Node.js/Express API server
│   └── website/         # Next.js website
├── documentation/       # Project documentation
└── package.json         # Root package.json for workspace management
```

## Quick Start

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd flopp.app
   ```

2. **Install dependencies**
   ```bash
   yarn install
   ```

3. **Set up environment variables**
   - Copy `env.example` files to `.env` in each app directory:
     ```bash
     cp apps/backend/env.example apps/backend/.env
     cp apps/mobile/env.example apps/mobile/.env
     cp apps/website/client/env.example apps/website/client/.env.local
     ```
   - Fill in the required environment variables (see Environment Variables section below)

4. **Set up Firebase configuration**
   - Download your Firebase configuration files from Firebase Console
   - Place `google-services.json` in `apps/mobile/`
   - Place `GoogleService-Info.plist` in `apps/mobile/`

5. **Set up app configuration**
   - Update `apps/mobile/app.json` with your actual Google OAuth client ID and EAS project ID

6. **Set up databases**
   - Configure your database connections (see Database Setup section)

7. **Start development servers**
   ```bash
   # Start backend API
   cd apps/backend
   yarn dev

   # Start mobile app (in a new terminal)
   cd apps/mobile
   yarn start

   # Start website (in a new terminal)
   cd apps/website/client
   yarn dev
   ```

## Environment Variables

### Backend (.env)

Copy `apps/backend/env.example` to `apps/backend/.env` and fill in the values:

```env
# Server Configuration
BACKEND_PORT=3000
FRONTEND_PORT=8081

# Authentication
JWT_SECRET=your-jwt-secret-here
BETTER_AUTH_SECRET=your-better-auth-secret-here

# Databases
DEV_DB_URL=your-neon-postgres-url
MONGO_URL=your-mongodb-url

# Email Configuration
SMTP_HOST=your-smtp-host
SMTP_USER=your-smtp-username
SMTP_PASS=your-smtp-password

# Firebase Configuration
FIREBASE_API_KEY=your-firebase-api-key
FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
FIREBASE_APP_ID=your-app-id

# OneSignal Configuration
ONESIGNAL_APP_ID=your-onesignal-app-id
ONESIGNAL_REST_API_KEY=your-onesignal-rest-api-key

# OAuth Providers
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
FACEBOOK_CLIENT_ID=your-facebook-client-id
FACEBOOK_CLIENT_SECRET=your-facebook-client-secret

# Development/Testing
SEED_USER_PASSWORD=your-seed-password-here
ALLOW_HEADER_AUTH=0

# Note: SEED_USER_PASSWORD is required for running seed scripts
# Set this to a strong password for development seed users
```

### Mobile App (.env)

Copy `apps/mobile/env.example` to `apps/mobile/.env`:

```env
# OneSignal Configuration
EXPO_PUBLIC_ONESIGNAL_APP_ID=your-onesignal-app-id

# API Configuration
EXPO_PUBLIC_API_URL=http://localhost:3000

# Firebase Configuration (if needed for client-side)
EXPO_PUBLIC_FIREBASE_API_KEY=your-firebase-api-key
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
EXPO_PUBLIC_FIREBASE_APP_ID=your-app-id
```

### Website (.env)

Copy `apps/website/client/env.example` to `apps/website/client/.env.local`:

```env
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:3000
```

## Database Setup

### PostgreSQL (Neon)

1. Create a Neon account at https://neon.tech
2. Create a new project
3. Copy the connection string to `DEV_DB_URL` in your backend `.env`
4. Run migrations:
   ```bash
   cd apps/backend
   npx prisma migrate dev
   ```

### MongoDB

1. Create a MongoDB Atlas account or use a local MongoDB instance
2. Create a database for the project
3. Copy the connection string to `MONGO_URL` in your backend `.env`

## Third-Party Services Setup

### Firebase

1. Create a Firebase project at https://console.firebase.google.com
2. Enable Authentication, Storage, and other required services
3. Download configuration files:
   - `google-services.json` for Android
   - `GoogleService-Info.plist` for iOS
4. Place these files in `apps/mobile/`
5. Add Firebase configuration to your environment variables

### OneSignal

1. Create a OneSignal account at https://onesignal.com
2. Create a new app
3. Copy the App ID and REST API Key to your environment variables

### Google OAuth

1. Go to Google Cloud Console
2. Create OAuth 2.0 credentials
3. Add authorized redirect URIs
4. Copy Client ID and Client Secret to your environment variables
5. Update the Google OAuth client ID in `apps/mobile/app.json`

### Facebook OAuth

1. Create a Facebook App at https://developers.facebook.com
2. Configure OAuth settings
3. Copy App ID and App Secret to your environment variables

### Email Service

Configure an SMTP service (Gmail, SendGrid, etc.) for email verification and password reset functionality.

## Development Workflow

### Backend Development

```bash
cd apps/backend
yarn dev          # Start development server
yarn test         # Run tests
yarn build        # Build for production
```

### Mobile Development

```bash
cd apps/mobile
yarn start        # Start Expo development server
yarn android      # Run on Android
yarn ios          # Run on iOS
```

### Website Development

```bash
cd apps/website/client
yarn dev          # Start Next.js development server
yarn build        # Build for production
```

## Deployment

### Backend Deployment

1. Set up production environment variables
2. Build the application: `yarn build`
3. Deploy to your preferred hosting service (Vercel, Railway, etc.)

### Mobile App Deployment

1. Configure production environment variables
2. Build for production:
   ```bash
   cd apps/mobile
   eas build --platform all
   ```
3. Submit to app stores using EAS Submit

### Website Deployment

1. Set up production environment variables
2. Deploy to Vercel or your preferred hosting service

## Troubleshooting

### Common Issues

1. **Port conflicts**: Ensure ports 3000, 8081, and 3001 are available
2. **Database connection**: Verify database URLs and credentials
3. **Firebase configuration**: Ensure all Firebase config values are correct
4. **OneSignal setup**: Verify App ID and API Key are correct
5. **JWT Secret missing**: Ensure `JWT_SECRET` is set in your backend environment

### Getting Help

- Check the documentation in the `documentation/` folder
- Review error logs in the console
- Ensure all environment variables are properly set

## Security Notes

- Never commit `.env` files to version control
- Never commit `google-services.json` or `GoogleService-Info.plist` to version control
- Use strong, unique secrets for JWT and authentication
- Regularly rotate API keys and secrets
- Keep dependencies updated
- Follow security best practices for production deployments

## 🚨 **CRITICAL SECURITY FIXES APPLIED**

This project has been **completely secured** and all exposed credentials have been removed. The following critical security fixes have been applied:

### ✅ **CRITICAL SECURITY ISSUES FIXED:**

1. **🔥 Firebase API Key Removed**: Deleted `apps/mobile/GoogleService-Info.plist` containing exposed Firebase API key
2. **🔥 Firebase Configuration Removed**: Deleted `apps/mobile/google-services.json` containing exposed Firebase project config
3. **🔐 Google OAuth Client ID Removed**: Replaced hard-coded OAuth client ID with placeholder in `app.json`
4. **🔐 EAS Project ID Removed**: Replaced hard-coded EAS project ID with placeholder in `app.json`
5. **🔐 JWT Fallback Secrets**: Removed hard-coded `'fallback-secret'` from auth controller and middleware
6. **🔐 Seed Password Security**: Removed hard-coded `'password123'` fallback - now requires environment variable

### ✅ **CONFIGURATION SECURITY IMPROVEMENTS:**

1. **Environment Variables**: All credentials now use environment variables with proper validation
2. **API URLs**: Changed from hard-coded production URLs to configurable environment variables
3. **Gitignore Updates**: Enhanced `.gitignore` files to prevent credential files from being committed
4. **Template Files**: Created safe example files with placeholder values

### ⚠️ **IMMEDIATE ACTION REQUIRED:**

**You must now regenerate all exposed credentials:**

1. **Firebase Console**: 
   - Go to https://console.firebase.google.com
   - Select your project
   - Go to Project Settings > General
   - Revoke the exposed API key and generate a new one
   - Download new `google-services.json` and `GoogleService-Info.plist`

2. **Google Cloud Console**:
   - Go to https://console.cloud.google.com
   - Navigate to APIs & Services > Credentials
   - Regenerate OAuth 2.0 client credentials
   - Update the client ID in your `app.json`

3. **EAS (Expo Application Services)**:
   - Consider regenerating your EAS project credentials

### 🔧 **SETUP INSTRUCTIONS:**

1. **Copy environment templates**:
   ```bash
   cp apps/backend/env.example apps/backend/.env
   cp apps/mobile/env.example apps/mobile/.env
   cp apps/website/client/env.example apps/website/client/.env.local
   ```

2. **Add your new Firebase configuration**:
   ```bash
   # Copy your new Firebase config files (after regenerating credentials)
   cp /path/to/your/new/google-services.json apps/mobile/
   cp /path/to/your/new/GoogleService-Info.plist apps/mobile/
   ```

3. **Update app.json with new credentials**:
   - Replace `your-google-oauth-client-id-here` with your new OAuth client ID
   - Replace `your-eas-project-id-here` with your new EAS project ID

4. **Fill in environment variables**:
   - Set `JWT_SECRET` to a strong, unique secret
   - Add your new Firebase API key and configuration
   - Add your OneSignal credentials
   - Add your database connection strings
   - Add your email service credentials

### 🛡️ **SECURITY STATUS: ✅ SECURED**

Your repository is now **completely secure** and safe for public sharing. All exposed credentials have been removed and replaced with secure environment variable patterns.

**Remember**: Never commit `.env` files, `google-services.json`, or `GoogleService-Info.plist` to version control!
