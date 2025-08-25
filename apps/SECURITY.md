# Flopp Security Guide

## Overview
This document outlines the security measures and best practices for the Flopp application, covering Firebase Storage, MongoDB, OneSignal, and general application security.

---

## Firebase Storage Security

### 1. Firebase Storage Rules
Create secure rules in Firebase Console → Storage → Rules:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    // Only authenticated users can upload
    match /users/{userId}/{allPaths=**} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Profile pictures - users can only upload to their own folder
    match /profile-pictures/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Post media - users can only upload to their own posts
    match /posts/{userId}/{postId}/{allPaths=**} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

### 2. Firebase Storage Settings
- **Enable Object Versioning** for backup/recovery
- **Set Lifecycle Rules** to delete old files automatically
- **Enable CORS** only for your domains
- **Use Signed URLs** for temporary access instead of public URLs
- **Enable Bucket Lock** for critical data
- **Set up Monitoring** for unusual access patterns

### 3. Firebase Authentication Security
- **Email Verification**: Require email verification for all accounts
- **Password Policies**: Enforce strong password requirements
- **Session Management**: Implement proper session handling
- **Rate Limiting**: Prevent brute force attacks

---

## MongoDB Security

### 1. Network Security
- **IP Whitelist**: Only allow your server IPs to connect
- **VPC/Private Network**: Use private subnets if on cloud
- **SSL/TLS**: Force encrypted connections
- **Authentication**: Use strong username/password

### 2. Database Security Configuration
```javascript
// In your MongoDB connection
const mongoOptions = {
  ssl: true,
  sslValidate: true,
  authSource: 'admin',
  retryWrites: true,
  w: 'majority',
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
};
```

### 3. User Permissions
Create a dedicated app user with minimal permissions:
```javascript
// Only read/write to specific collections
db.createUser({
  user: "flopp_app",
  pwd: "strong_password_here",
  roles: [
    { role: "readWrite", db: "flopp" }
  ]
});
```

### 4. MongoDB Atlas Security (if using Atlas)
- **Network Access**: Restrict to specific IP addresses
- **Database Access**: Use dedicated database users
- **Encryption**: Enable encryption at rest and in transit
- **Backup**: Enable automated backups with encryption
- **Monitoring**: Set up alerts for suspicious activity

---

## OneSignal Security

### 1. API Key Protection
- Store `ONESIGNAL_REST_API_KEY` in environment variables
- Never commit API keys to git
- Use different keys for dev/staging/production
- Rotate keys regularly (every 90 days)
- Monitor API usage for anomalies

### 2. App ID Security
- Use different App IDs for dev/production
- Restrict API access by IP if possible
- Monitor API usage for anomalies
- Implement rate limiting on notification endpoints

### 3. Notification Content Security
- Validate all notification content server-side
- Sanitize user input before sending
- Rate limit notification sending per user
- Implement notification preferences
- Log all notification activities

### 4. OneSignal Configuration
```javascript
// Server-side notification sending with validation
const sendNotification = async (userId, message, data) => {
  // Validate user exists and has notification preferences
  const user = await getUser(userId);
  if (!user || user.notificationPreferences === 'none') {
    return;
  }
  
  // Sanitize message content
  const sanitizedMessage = sanitizeContent(message);
  
  // Rate limit check
  if (await isRateLimited(userId, 'notification')) {
    return;
  }
  
  // Send notification
  await OneSignalService.sendToUserIds([userId], sanitizedMessage, data);
};
```

---

## Environment Variables Security

### 1. Required Environment Variables
```bash
# Database
DATABASE_URL=postgresql://user:pass@host:port/db
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/flopp

# Authentication
JWT_SECRET=your_super_strong_jwt_secret_here
FIREBASE_PROJECT_ID=your-project-id

# OneSignal
ONESIGNAL_APP_ID=your-app-id
ONESIGNAL_REST_API_KEY=your-rest-api-key

# Server
PORT=3030
NODE_ENV=production
```

### 2. Environment Variable Best Practices
- **Never commit .env files** to version control
- **Use different values** for dev/staging/production
- **Rotate secrets regularly**
- **Use secret management services** (AWS Secrets Manager, GCP Secret Manager)
- **Validate environment variables** on startup

---

## API Security

### 1. Rate Limiting
```javascript
// Implement rate limiting on all endpoints
const rateLimit = require('express-rate-limit');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  message: 'Too many authentication attempts'
});

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100 // limit each IP to 100 requests per windowMs
});
```

### 2. Input Validation
```javascript
// Validate all user inputs
const { body, validationResult } = require('express-validator');

const validatePost = [
  body('text').trim().isLength({ max: 300 }),
  body('location.latitude').isFloat({ min: 45.2, max: 45.6 }),
  body('location.longitude').isFloat({ min: -76.1, max: -75.3 }),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    next();
  }
];
```

### 3. CORS Configuration
```javascript
// Restrict CORS to your domains
const corsOptions = {
  origin: [
    'https://flopp.app',
    'https://www.flopp.app',
    'flopp://'
  ],
  credentials: true,
  optionsSuccessStatus: 200
};
```

### 4. Security Headers
```javascript
// Add security headers
const helmet = require('helmet');

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));
```

---

## Authentication Security

### 1. JWT Security
- **Short-lived tokens**: 7 days maximum
- **Secure token storage**: HttpOnly cookies
- **Token rotation**: Implement refresh tokens
- **Token invalidation**: Proper logout handling

### 2. Password Security
```javascript
// Use bcrypt with high rounds
const bcrypt = require('bcryptjs');
const SALT_ROUNDS = 12;

const hashPassword = async (password) => {
  return await bcrypt.hash(password, SALT_ROUNDS);
};

const verifyPassword = async (password, hash) => {
  return await bcrypt.compare(password, hash);
};
```

### 3. Session Management
- **Secure session storage**
- **Automatic logout** on inactivity
- **Multi-device session handling**
- **Session invalidation** on password change

---

## Data Security

### 1. Data Encryption
- **Encryption at rest**: Enable for all databases
- **Encryption in transit**: TLS 1.3 everywhere
- **Field-level encryption**: For sensitive data
- **Key management**: Secure key storage and rotation

### 2. Data Sanitization
```javascript
// Sanitize user inputs
const sanitizeHtml = require('sanitize-html');

const sanitizeContent = (content) => {
  return sanitizeHtml(content, {
    allowedTags: [],
    allowedAttributes: {}
  });
};
```

### 3. SQL Injection Prevention
- **Parameterized queries**: Use Prisma ORM
- **Input validation**: Validate all inputs
- **Escape special characters**: Sanitize user inputs
- **Least privilege**: Database user permissions

### 4. XSS Prevention
- **Output encoding**: Encode all user-generated content
- **Content Security Policy**: Implement CSP headers
- **Input sanitization**: Clean all user inputs
- **HttpOnly cookies**: Prevent XSS cookie theft

---

## Monitoring & Logging

### 1. Security Logging
```javascript
// Log security events
const securityLogger = {
  logAuthAttempt: (userId, success, ip) => {
    console.log(`AUTH: ${success ? 'SUCCESS' : 'FAILED'} - User: ${userId}, IP: ${ip}`);
  },
  
  logSuspiciousActivity: (userId, activity, details) => {
    console.log(`SUSPICIOUS: User: ${userId}, Activity: ${activity}, Details: ${details}`);
  }
};
```

### 2. Error Tracking
- **Implement Sentry** or similar error tracking
- **Log all errors** with context
- **Monitor for patterns** in errors
- **Alert on critical errors**

### 3. Access Monitoring
- **Log all API requests**
- **Monitor for unusual patterns**
- **Track failed authentication attempts**
- **Monitor file upload/download patterns**

---

## Infrastructure Security

### 1. Server Security
- **Regular security updates**
- **Firewall configuration**
- **SSH key authentication**
- **Disable root login**
- **Fail2ban implementation**

### 2. Network Security
- **VPC configuration**
- **Security groups**
- **Load balancer security**
- **DDoS protection**

### 3. Backup Security
- **Encrypted backups**
- **Off-site storage**
- **Regular backup testing**
- **Backup access controls**

---

## Mobile App Security

### 1. Certificate Pinning
```javascript
// Implement certificate pinning
import { Platform } from 'react-native';

const pinCertificates = () => {
  if (Platform.OS === 'ios') {
    // iOS certificate pinning
  } else {
    // Android certificate pinning
  }
};
```

### 2. Secure Storage
- **Use Keychain** (iOS) / **Keystore** (Android)
- **Encrypt sensitive data**
- **Secure API key storage**
- **Biometric authentication**

### 3. Code Protection
- **Code obfuscation**
- **Anti-debugging measures**
- **Root/jailbreak detection**
- **App integrity checks**

---

## Privacy & Compliance

### 1. Data Minimization
- **Only collect necessary data**
- **Anonymize data** where possible
- **Data retention policies**
- **User consent management**

### 2. GDPR Compliance (if applicable)
- **Right to be forgotten**
- **Data portability**
- **Consent management**
- **Privacy by design**

### 3. Location Data Security
- **Ottawa-area validation only**
- **Location data encryption**
- **User consent for location**
- **Location data retention limits**

---

## Incident Response

### 1. Security Incident Plan
1. **Immediate containment**
2. **Assessment and analysis**
3. **Communication plan**
4. **Recovery procedures**
5. **Post-incident review**

### 2. Contact Information
- **Security team contacts**
- **External security contacts**
- **Legal team contacts**
- **PR team contacts**

---

## Regular Security Tasks

### Daily
- **Monitor security logs**
- **Check for failed login attempts**
- **Review error reports**

### Weekly
- **Update dependencies**
- **Review access logs**
- **Check backup status**

### Monthly
- **Security audit**
- **Access review**
- **Update security policies**

### Quarterly
- **Penetration testing**
- **Security training**
- **Incident response drills**

### Annually
- **Full security review**
- **Compliance audit**
- **Security policy updates**

---

## Security Checklist

### Immediate Actions Required
- [ ] Set up Firebase Storage security rules
- [ ] Configure MongoDB IP whitelist
- [ ] Rotate OneSignal API keys
- [ ] Implement rate limiting
- [ ] Add security headers
- [ ] Set up error monitoring
- [ ] Configure backup encryption
- [ ] Implement input validation

### Ongoing Security Tasks
- [ ] Regular dependency updates
- [ ] Security log monitoring
- [ ] Access control reviews
- [ ] Security testing
- [ ] Incident response planning
- [ ] User security training

---

## Resources

### Security Tools
- **OWASP ZAP**: Web application security testing
- **Nmap**: Network security scanning
- **Wireshark**: Network traffic analysis
- **Metasploit**: Penetration testing framework

### Security Standards
- **OWASP Top 10**: Web application security risks
- **NIST Cybersecurity Framework**: Security best practices
- **ISO 27001**: Information security management
- **SOC 2**: Security compliance framework

### Security Contacts
- **Security Team**: security@flopp.app
- **Emergency Contact**: +1-XXX-XXX-XXXX
- **External Security**: [Your security vendor]

---

*Last Updated: [Current Date]*
*Next Review: [Next Review Date]*
