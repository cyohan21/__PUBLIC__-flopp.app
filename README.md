# Flopp - Ottawa's Social Network

## Table of Contents
1. [Project Overview](#project-overview)
2. [Architecture Overview](#architecture-overview)
3. [Application Structure](#application-structure)
4. [Features & Functionality](#features--functionality)
5. [Database Design](#database-design)
6. [API Documentation](#api-documentation)
7. [Setup Instructions](#setup-instructions)
8. [Development Workflow](#development-workflow)
9. [Testing](#testing)

---

## Project Overview

**Flopp** is Ottawa's first ever social network where users can discover local spots, share experiences about restaurants, events, and activities, and connect with other Ottawa residents. The platform focuses on building a community around local experiences and recommendations.

### Core Value Proposition
- **Local Discovery**: Find and share the best spots in Ottawa
- **Community Building**: Connect with other Ottawa residents
- **Experience Sharing**: Post about restaurants, events, activities, and local experiences
- **Location-Based Content**: See what's happening around you in Ottawa
- **Social Interaction**: Like, comment, and engage with local content

### Target Users
- Ottawa residents looking to discover local spots
- People who want to share their local experiences
- Users seeking community connections in the Ottawa area
- Local businesses and event organizers

---

## Architecture Overview

### Technology Stack

#### Backend
- **Framework**: Node.js with Express.js
- **Language**: TypeScript
- **Databases**: 
  - PostgreSQL (via Prisma ORM) - User data, authentication, relationships, notifications
  - MongoDB (via Mongoose) - Chat conversations, messages, posts, polls
- **Authentication**: Custom JWT-based auth with email verification
- **File Storage**: Firebase Storage for media uploads
- **Push Notifications**: OneSignal integration for real-time notifications
- **Location Services**: OpenStreetMap integration for Ottawa-area location validation
- **Testing**: Vitest with serial test execution support

#### Mobile Application
- **Framework**: React Native with Expo (SDK 53)
- **Language**: TypeScript
- **Navigation**: Expo Router with file-based routing
- **State Management**: React Context API
- **Storage**: AsyncStorage for local data persistence
- **Authentication**: Firebase Auth integration for OTP verification
- **Push Notifications**: OneSignal SDK for real-time notifications
- **Location**: Expo Location for Ottawa-area location services
- **Maps**: React Native Maps for location-based features

#### Website (Marketing/Client)
- **Framework**: Next.js 15
- **Language**: TypeScript
- **Styling**: TailwindCSS
- **Purpose**: Marketing landing page and legal pages

#### Web Application
- **Framework**: Next.js 15 (separate from marketing site)
- **Purpose**: Web version of the mobile app functionality

### Dual Database Architecture

The application uses a dual database approach:

1. **PostgreSQL (Structured Data)**
   - User accounts and profiles
   - Follow relationships and requests
   - Notification preferences and settings
   - Account/authentication data
   - Transactional data requiring ACID compliance

2. **MongoDB (Document Data)**
   - Chat conversations and messages
   - Social media posts and interactions
   - Polls and voting data
   - Real-time features requiring flexible schemas

---

## Application Structure

### Monorepo Structure
```
apps/
├── backend/                 # Node.js/Express API server
├── mobile/                  # React Native/Expo mobile app
├── website/client/          # Next.js marketing website
├── mobile/web/             # Next.js web version of mobile app
└── CLAUDE.md               # Development guidelines
```

### Backend Structure (`backend/`)
```
src/
├── controllers/            # Business logic handlers
│   ├── authController.ts   # Authentication & user management
│   ├── chatController.ts   # Chat conversations & messages
│   ├── chatRequestController.ts # Chat request management
│   ├── followController.ts # Follow relationships
│   ├── friendController.ts # Friend relationships
│   ├── notificationController.ts # Push notifications & in-app notifications
│   ├── postController.ts   # Social media posts & polls
│   ├── bookmarkController.ts # Post bookmarking
│   ├── feedbackController.ts # User feedback
│   └── reportController.ts # Content reporting
├── models/                 # MongoDB schemas
│   ├── convo.ts           # Conversation model
│   ├── message.ts         # Message model
│   ├── post.ts            # Post model
│   └── chatRequest.ts     # Chat request model
├── routes/                 # API route definitions
├── middleware/             # Custom middleware
├── lib/                    # Utility libraries
├── config/                 # Configuration files
│   └── onesignal.ts       # OneSignal push notification service
└── utils/                  # Utility functions
```

### Mobile App Structure (`mobile/`)
```
app/
├── (auth)/                 # Authentication flow screens
├── (register)/             # Registration flow screens
├── (protected)/            # Main app screens (requires auth)
│   ├── home/              # Home tab with feed and map view
│   ├── friends/           # Friends management and discovery
│   ├── notifications/     # In-app notifications
│   ├── post/              # Post creation with polls and location
│   └── profile/           # User profile and settings
├── components/             # Reusable UI components
├── contexts/              # React Context providers
├── services/              # API service layers
└── hooks/                 # Custom React hooks
```

---

## Features & Functionality

### Authentication System
- **Email Registration**: Users register with email addresses
- **OTP Verification**: Firebase Auth handles email verification
- **Username System**: Unique usernames with validation rules
- **JWT Tokens**: 7-day expiration tokens for session management
- **Profile Management**: Name, email, username, privacy settings
- **Notification Preferences**: Customizable notification levels (none, messages_only, all)

### Social Features

#### Posts & Feed
- **Create Posts**: Text posts up to 300 characters with optional media
- **Location-Based Posts**: Ottawa-area location validation and tagging
- **Media Upload**: Image support via Firebase Storage
- **Social Interactions**: Like and comment on posts
- **Feed Algorithm**: Chronological feed of followed users' posts
- **Privacy Controls**: Public vs private account settings
- **Post Bookmarks**: Save and organize favorite posts
- **Content Reporting**: Report inappropriate content

#### Follow System
- **Follow/Unfollow**: Follow users to see their content
- **Follow Requests**: Send/receive/accept/decline follow requests for private accounts
- **Follower Management**: View followers and following lists
- **Privacy**: Private accounts require follow approval to view posts

#### Polls
- **Create Polls**: Interactive polls with 2-4 options
- **Voting**: Single or multiple vote options
- **Expiration**: Optional poll expiration dates
- **Real-time Results**: Live vote counting and percentages
- **Poll Notifications**: Notify post owners of new votes

#### Location Features
- **Ottawa-Area Validation**: All posts must be within Ottawa boundaries
- **Location Search**: OpenStreetMap integration for location selection
- **Map View**: Interactive map showing posts by location
- **Location Clustering**: Group nearby posts for better map experience
- **Location Safety**: Privacy controls for location sharing

#### Chat System
- **Direct Messaging**: One-on-one conversations between users
- **Chat Requests**: Request to start conversations with non-followers
- **Real-time Messaging**: Live message delivery and read receipts
- **Message History**: Persistent conversation history
- **Chat Notifications**: Push notifications for new messages

#### Notifications
- **Push Notifications**: OneSignal integration for real-time alerts
- **In-App Notifications**: Persistent notification history
- **Notification Types**: 
  - New followers
  - Follow requests
  - Post likes and comments
  - Poll votes
  - Mentions (@username)
  - Chat messages
- **Notification Preferences**: Customizable notification levels
- **Read/Unread Status**: Track notification engagement

#### User Interactions
- **Mentions**: @username mentions in posts and comments
- **User Search**: Find users by username or name
- **User Profiles**: View user information and posts
- **Content Discovery**: Explore posts by location and topic

### Core App Flows

#### Registration Flow
1. **Email Entry** (`register-email.tsx`)
2. **OTP Verification** (`register-otp.tsx`)
3. **Name Input** (`register-name.tsx`)
4. **Username Selection** (`register-username.tsx`)
5. **Password Creation** (`register-password.tsx`)

#### Authentication Flow
1. **Login Screen** (`login.tsx`)
2. **Email/Phone Login** (`login-email.tsx`)
3. **Password Entry** (`login-password.tsx`)
4. **OTP Verification** (if required)

#### Main App Features
- **Home Feed**: View followed users' posts and interactions
- **Map View**: Explore posts by location in Ottawa
- **Post Creation**: Create posts with text, media, polls, and location
- **Friends**: Manage follow relationships and requests
- **Chat**: Direct messaging with other users
- **Notifications**: View and manage all notifications
- **Profile**: View and edit user profile information
- **Bookmarks**: Save and organize favorite posts

---

## Database Design

### PostgreSQL Schema (Prisma)

#### User Model
```typescript
model User {
  id                     String          @id @default(uuid())
  name                   String
  email                  String?         @unique
  emailVerified          Boolean?        @default(false)
  phoneNumber            String          @unique
  phoneNumberVerified    Boolean?        @default(false)
  username               String?         @unique
  displayUsername        String?
  firstName              String?
  lastName               String?
  walkthroughCompleted   Boolean         @default(false)
  isPrivateAccount       Boolean         @default(false)
  usernameChangedAt      DateTime?
  oneSignalPlayerId      String?         // Push notification device ID
  notificationPreferences String         @default("all") // "none", "messages_only", "all"
  createdAt              DateTime        @default(now())
  updatedAt              DateTime        @default(now())
  
  // Relationships
  accounts               Account[]
  followers              Follow[]        @relation("Followers")
  following              Follow[]        @relation("Following")
  sentFollowRequests     FollowRequest[] @relation("SentFollowRequests")
  receivedFollowRequests FollowRequest[] @relation("ReceivedFollowRequests")
  notifications          Notification[]
  followNotifications    FollowNotification[]
}
```

#### Follow Relationships
```typescript
model Follow {
  id           String   @id @default(uuid())
  userId       String   // Follower
  targetUserId String   // Being followed
  createdAt    DateTime @default(now())
  
  user         User     @relation("Followers", fields: [userId], references: [id])
  targetUser   User     @relation("Following", fields: [targetUserId], references: [id])
  
  @@unique([userId, targetUserId])
  @@map("follow")
}

model FollowRequest {
  id         String   @id @default(uuid())
  senderId   String
  receiverId String
  status     String   @default("pending")
  createdAt  DateTime @default(now())
  
  sender     User     @relation("SentFollowRequests", fields: [senderId], references: [id])
  receiver   User     @relation("ReceivedFollowRequests", fields: [receiverId], references: [id])
  
  @@unique([senderId, receiverId])
  @@map("follow_request")
}

model FollowNotification {
  followerId    String
  targetUserId  String
  createdAt     DateTime @default(now())
  
  @@unique([followerId, targetUserId])
  @@map("follow_notification")
}
```

#### Notification System
```typescript
model Notification {
  id        String   @id @default(uuid())
  userId    String   // The user who receives this notification
  type      String   // 'follow_request', 'like', 'comment', 'mention', 'new_follower'
  title     String
  message   String?
  senderId  String?  // The user who triggered this notification
  postId    String?  // Related post ID (for likes, comments, mentions)
  read      Boolean  @default(false)
  createdAt DateTime @default(now())
  
  user      User     @relation(fields: [userId], references: [id])
  
  @@map("notification")
}
```

### MongoDB Schemas (Mongoose)

#### Post Model
```typescript
interface IPost {
  _id: string;
  userId: string;           // Reference to PostgreSQL User.id
  text: string;             // Post content (max 300 chars)
  mediaUrls: string[];      // Firebase Storage URLs
  location?: {              // Ottawa-area location
    latitude: number;
    longitude: number;
    name?: string;
  };
  poll?: {                  // Optional poll data
    question: string;
    options: PollOption[];
    allowMultipleVotes: boolean;
    expiresAt?: Date;
  };
  likes: string[];          // Array of user IDs who liked
  comments: Comment[];      // Embedded comments
  createdAt: Date;
  updatedAt: Date;
  isDeleted: boolean;
}

interface PollOption {
  id: string;
  text: string;
  votes: string[];          // User IDs who voted for this option
}
```

#### Conversation Model
```typescript
interface IConversation {
  _id: string;
  memberIds: string[];      // Exactly 2 PostgreSQL User IDs (sorted)
  lastMessageAt: Date;
  createdAt: Date;
  updatedAt: Date;
}
```

#### Message Model
```typescript
interface IMessage {
  _id: string;
  conversationId: ObjectId; // Reference to Conversation
  senderId: string;         // PostgreSQL User.id
  text: string;
  readByIds: string[];      // User IDs who read the message
  createdAt: Date;
}
```

#### Chat Request Model
```typescript
interface IChatRequest {
  _id: string;
  senderId: string;         // PostgreSQL User.id
  receiverId: string;       // PostgreSQL User.id
  message?: string;         // Optional message with request
  status: 'pending' | 'accepted' | 'declined';
  createdAt: Date;
  respondedAt?: Date;
}
```

---

## API Documentation

### Base URL
- Production: `https://server.flopp.app/api`
- Local Development: `http://localhost:3030/api`
    * Please note that for local development, you must reconfigure the files to use endpoints that start with localhost:3030, as they are currently using the production URL. This is not ideal, and a proper testing environment will be setup in the future.

### Authentication Endpoints (`/api/auth`)

#### POST `/auth/signup`
Register a new user account.
```typescript
Request Body:
{
  email: string;
  name: string;
  password: string;
  username: string;
}

Response:
{
  success: boolean;
  token: string;
  user: UserType;
}
```

#### POST `/auth/signin`
Authenticate existing user.
```typescript
Request Body:
{
  identifier: string; // email or phone
  password: string;
}

Response:
{
  success: boolean;
  token: string;
  user: UserType;
}
```

#### PUT `/auth/notification-preferences`
Update notification preferences.
```typescript
Request Body:
{
  level: 'none' | 'messages_only' | 'all';
}

Response:
{
  success: boolean;
  message: string;
}
```

### Social Features (`/api/posts`)

#### GET `/posts/feed`
Get paginated feed of posts from followed users.
```typescript
Query Parameters:
- page?: number (default: 1)
- limit?: number (default: 10)

Response:
{
  posts: Post[];
  pagination: {
    currentPage: number;
    totalPages: number;
    hasNextPage: boolean;
  }
}
```

#### POST `/posts`
Create a new post.
```typescript
Request Body:
{
  text?: string;
  mediaUrls?: string[];
  location?: {
    latitude: number;
    longitude: number;
    name?: string;
  };
  poll?: {
    question: string;
    options: string[];
    allowMultipleVotes?: boolean;
    expiresAt?: string;
  };
}

Response:
{
  success: boolean;
  post: Post;
}
```

#### POST `/posts/:id/vote`
Vote on a poll.
```typescript
Request Body:
{
  optionIds: string[];
}

Response:
{
  success: boolean;
  poll: PollData;
}
```

### Follow System (`/api/follows`)

#### POST `/follows/:userId`
Follow a user.
```typescript
Response:
{
  success: boolean;
  status: 'following' | 'requested';
}
```

#### DELETE `/follows/:userId`
Unfollow a user.
```typescript
Response:
{
  success: boolean;
}
```

#### POST `/follows/:userId/respond`
Respond to follow request.
```typescript
Request Body:
{
  action: 'accept' | 'decline';
}

Response:
{
  success: boolean;
}
```

### Chat System (`/api/chat`)

#### GET `/chat/conversations`
Get user's conversation list.
```typescript
Response:
{
  conversations: ConversationWithDetails[];
}
```

#### POST `/chat/conversations`
Start a new conversation.
```typescript
Request Body:
{
  recipientId: string;
}

Response:
{
  conversation: Conversation;
}
```

#### GET `/chat/conversations/:id/messages`
Get messages for a conversation.
```typescript
Query Parameters:
- page?: number
- limit?: number

Response:
{
  messages: Message[];
  pagination: PaginationInfo;
}
```

### Notifications (`/api/notifications`)

#### GET `/notifications`
Get user's notifications.
```typescript
Query Parameters:
- page?: number
- limit?: number

Response:
{
  notifications: Notification[];
  pagination: PaginationInfo;
}
```

#### PUT `/notifications/mark-read`
Mark notifications as read.
```typescript
Request Body:
{
  notificationIds: string[];
}

Response:
{
  success: boolean;
}
```

#### GET `/notifications/unread-count`
Get unread notification count.
```typescript
Response:
{
  count: number;
}
```

### User Management (`/api/users`)

#### GET `/users/search`
Search users by username or name.
```typescript
Query Parameters:
- q: string (search query)

Response:
{
  users: UserType[];
}
```

#### GET `/users/:username`
Get user profile by username.
```typescript
Response:
{
  user: UserType;
  posts: Post[];
  isFollowing: boolean;
  followStatus: 'following' | 'requested' | 'none';
}
```

### Bookmarks (`/api/bookmarks`)

#### GET `/bookmarks`
Get user's bookmarked posts.
```typescript
Response:
{
  bookmarks: BookmarkedPost[];
}
```

#### POST `/bookmarks/:postId`
Bookmark a post.
```typescript
Response:
{
  success: boolean;
}
```

#### DELETE `/bookmarks/:postId`
Remove bookmark.
```typescript
Response:
{
  success: boolean;
}
```

---

## Setup Instructions

### Prerequisites
- Node.js 18+ and npm
- PostgreSQL database
- MongoDB database
- Firebase project (for authentication and storage)
- OneSignal project (for push notifications)
- Expo CLI (for mobile development)

### Environment Variables

#### Backend (.env)
```bash
# Database
DATABASE_URL="postgresql://..."
MONGODB_URI="mongodb://..."

# Authentication
JWT_SECRET="your-jwt-secret"
FIREBASE_PROJECT_ID="your-firebase-project"

# OneSignal
ONESIGNAL_APP_ID="your-onesignal-app-id"
ONESIGNAL_REST_API_KEY="your-onesignal-rest-api-key"

# Server
PORT=3030
NODE_ENV=development
```

#### Mobile (app.config.js)
```javascript
export default {
  expo: {
    // ... other config
    plugins: [
      [
        "onesignal-expo-plugin",
        {
          mode: "development",
        },
      ],
    ],
    extra: {
      oneSignalAppId: "your-onesignal-app-id",
    },
  },
};
```

### Installation & Running

#### 1. Backend Setup
```bash
cd backend
npm install
npm run dev                 # Start development server on port 3030
```

#### 2. Mobile App Setup
```bash
cd mobile
npm install
npx expo start                   # Start Expo development server
# Choose platform: ios, android, or web
```

#### 3. Website Client Setup
```bash
cd website/client
npm install
npm run dev                 # Start Next.js dev server on port 3000
```

#### 4. Web App Setup
```bash
cd mobile/web
npm install
npm run dev                 # Start Next.js dev server
```

### Firebase Configuration
1. Create a Firebase project at https://console.firebase.google.com
2. Enable Authentication with Email provider
3. Enable Cloud Storage
4. Download the following configuration files, and add them to /mobile:
   - `google-services.json` → `mobile/android/app/`
   - `GoogleService-Info.plist` → `mobile/ios/Flopp/`

### OneSignal Configuration
1. Create a OneSignal project at https://onesignal.com
2. Configure your app with the OneSignal App ID
3. Set up the REST API key for server-side notifications
4. Configure notification templates and settings

---

## Development Workflow

### Running Tests
```bash
# Backend tests
cd backend
npm test                    # Run all tests
npm run test:serial         # Run tests without parallelism

# Mobile app linting
cd mobile
npm run lint
```

### Database Operations
```bash
# Generate Prisma client after schema changes
cd backend
npx prisma generate

# Push databases changes
npx prisma db push

# View database in Prisma Studio
npx prisma studio
```

### Building for Production
```bash
# Backend
cd backend
npm run build
npm start

# Mobile app
cd mobile
npm run android             # Build for Android
npm run ios                 # Build for iOS

# Website
cd website/client
npm run build
npm start
```

---

## Testing

### Backend Testing
- **For the backend, there currently isn't a testing environment setup. This will be done at a later date.**

### Mobile App Testing
- **Linting**: ESLint with Expo configuration
- **Manual Testing**: Expo Go app on physical devices
- **Run**: `npm run lint`

### Key Test Areas
- Authentication flows
- API endpoint functionality
- Database operations
- User registration and login
- Follow relationships
- Chat functionality
- Post creation and feed
- Poll creation and voting
- Location validation
- Push notifications
- Mention functionality
- Bookmark system

---

## Additional Notes

### Security Considerations
- JWT tokens expire after 7 days
- Email verification required for registration
- Input validation on all API endpoints
- Private account functionality for user privacy
- Location validation restricted to Ottawa area
- No sensitive data logged or exposed
- Rate limiting on API endpoints

### Performance Optimizations
- Database indexing on frequently queried fields
- Image optimization and compression for uploads
- Pagination for feed and message lists
- Efficient follow relationship queries
- Location clustering for map performance
- Push notification batching

### Location Safety
- All posts require Ottawa-area location validation
- Location data is fuzzed for privacy when needed
- Users are warned about location sharing
- Map pins are snapped to nearby public places for safety

---

This design document serves as a comprehensive guide for understanding, setting up, and contributing to the Flopp application. For specific implementation details, refer to the individual files mentioned throughout this document.
