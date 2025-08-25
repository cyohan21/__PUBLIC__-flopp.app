# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Structure

This is a monorepo for the "flopp" application with multiple sub-projects:

- **backend/** - Node.js/Express backend API with PostgreSQL (Prisma) and MongoDB
- **mobile/** - React Native/Expo mobile app
- **website/client/** - Next.js client/marketing website
- **mobile/web/** - Next.js web version of the mobile app

## Development Commands

### Backend (backend/)
```bash
# Development
npm run dev                    # Start dev server with hot reload
npm run build                  # Build TypeScript to dist/
npm start                      # Run production build
npm test                       # Run Vitest tests
npm run test:serial            # Run tests without parallelism
npm run demo:chat:ts           # Run chat demo client

# Database
npx prisma generate            # Generate Prisma client
npx prisma migrate dev         # Run database migrations
npx prisma studio              # Open Prisma Studio
```

### Mobile App (mobile/)
```bash
# Development
npm start                      # Start Expo dev server
expo start                     # Alternative start command
npm run android                # Run on Android
npm run ios                    # Run on iOS
npm run web                    # Run web version
npm run lint                   # ESLint check
npm run reset-project          # Reset to blank project
```

### Website Client (website/client/)
```bash
# Development
npm run dev                    # Next.js dev server
npm run build                  # Production build
npm start                      # Start production server
npm run lint                   # Next.js linting
```

### Web App (mobile/web/)
```bash
# Development
npm run dev                    # Next.js dev server
npm run build                  # Production build
npm start                      # Start production server
npm run lint                   # Next.js linting
```

## Architecture Overview

### Backend Architecture
- **Database**: Dual database setup - PostgreSQL (Prisma) for user data, MongoDB for chat/conversations
- **Authentication**: Custom JWT-based auth with Better Auth integration (currently commented out)
- **API Structure**: Express.js with modular routes (`/api/auth`, `/api/chat`)
- **Key Models**: User, Account (Prisma), Conversation, Message (MongoDB)
- **Testing**: Vitest with support for serial test execution

### Mobile App Architecture
- **Framework**: React Native with Expo (SDK 53)
- **Navigation**: Expo Router with file-based routing
- **Authentication**: Context-based auth using AsyncStorage
- **Firebase**: Integrated with Firebase Auth
- **Route Groups**: 
  - `(auth)/` - Login/auth screens
  - `(register)/` - Registration flow
  - `(protected)/` - Authenticated app screens

### Key File Locations
- Backend entry: `backend/src/index.ts`
- Mobile app entry: `mobile/app/_layout.tsx`
- Auth controllers: `backend/src/controllers/authController.ts`
- Chat controllers: `backend/src/controllers/chatController.ts`
- Mobile auth context: `mobile/app/contexts/authContext.tsx`
- Database schema: `backend/prisma/schema.prisma`

## Development Notes

- Backend uses dual databases: PostgreSQL for structured user data, MongoDB for chat messages
- Mobile app supports both development builds and Expo Go
- Authentication flow includes phone number verification
- Chat system supports conversations and message threading
- All apps use TypeScript with strict mode enabled
- Mobile app includes walkthrough completion tracking
- Testing configured for both unit and integration tests

## General Guidelines

- If you are uncertain/simply do not know the context of the conversation, you should always ask for further explanation/clarification.
- Feel free to make code edits to files, but please make sure to always ask before running commands in the terminal (unless you require files to be installed, that is fine, so long as you aren't installing a bunch of packages at once.)
- Look for bugs and inconsistencies you find in the code, and report it.
- DO NOT try to use any instances of betterAuth. This project no longer uses it.
- Whenever you are creating new screens for any of the tabs in (protected), put it in components, not in (protected) so that the bottom tab bar does not get affected.
- After you make code edits, if you ever need to run migrationss, dont run it yourself, just tell me to run it at the end once you're done with everything else.
