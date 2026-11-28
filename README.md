# Social Media App

A full-featured social media backend built with **Node.js**, **Express**, **TypeScript** and **MongoDB**, with real-time chat, notifications, file storage and a GraphQL layer.

## Features

### Authentication & Authorization
- Signup / login with email confirmation (OTP) and resend
- Signup / login with Google
- Access & refresh tokens (JWT), logout and token revocation using Redis
- Forgot / reset password flow
- Role-based authorization
- Credentials change invalidates old sessions

### Users
- Profile, profile cover picture and gallery
- Friends system
- Password hashing and phone number encryption

### Posts, Comments & Replies
- Create, update and list posts (with pagination and search)
- Post availability (public / friends / private) and user tagging
- Like / react to posts
- Comments and nested replies
- Image attachments

### Stories
- Create stories with media

### Real-time Chat (Socket.IO)
- Authenticated socket connections
- One-to-one chat and group chat (rooms)
- Message pagination (load older messages on scroll)
- Online / offline presence using Redis
- Real-time like notifications

### Notifications
- Push notifications with Firebase Cloud Messaging (FCM)
- FCM tokens stored in Redis

### File Storage (AWS S3)
- Upload files (small and large / multipart)
- Pre-signed URLs for upload and download
- Stream assets, delete files and folders by prefix
- AWS Lambda function for S3 events

### GraphQL
- Schema, queries and mutations
- Authentication, authorization and validation
- Post list and user profile

### Security & Performance
- Helmet security headers
- CORS with allowed origins
- Rate limiting (per IP and route, with geo-based limits)
- Request validation with Zod
- Global error handling with custom exceptions

## Tech Stack

| Area | Technology |
|------|-----------|
| Runtime | Node.js |
| Language | TypeScript |
| Framework | Express |
| Database | MongoDB + Mongoose |
| Cache | Redis |
| Real-time | Socket.IO |
| Validation | Zod |
| Storage | AWS S3 + Lambda |
| Notifications | Firebase Cloud Messaging |
| API | REST + GraphQL |

## Project Structure

```
src/
├── common/        # enums, interfaces, exceptions, services, utils
├── config/        # environment config
├── DB/            # connection, models, repositories
├── middleware/    # authentication, validation, error handler
├── modules/       # auth, user, post, comment, story, chat
├── app.bootstrap.ts
└── main.ts
```

## Getting Started

### Prerequisites
- Node.js 18+
- MongoDB
- Redis
- AWS account (S3) and Firebase project

### Installation

```bash
git clone <your-repo-url>
cd SochialMediaApp
npm install
```

### Environment Variables

Create `.env.development`:

```env
PORT=3000
DB_URI=
REDIS_URL=
ACCESS_TOKEN_SECRET_KEY=
REFRESH_TOKEN_SECRET_KEY=
SYSTEM_ACCESS_TOKEN_SECRET_KEY=
SYSTEM_REFRESH_TOKEN_SECRET_KEY=
ACCESS_TOKEN_EXPIRES_IN=
REFRESH_TOKEN_EXPIRES_IN=
ORIGINS=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_REGION=
AWS_BUCKET_NAME=
EMAIL=
EMAIL_PASSWORD=
```

### Run

```bash
npm run dev
npm run build
npm start
```

## API Overview

| Module | Base route |
|--------|-----------|
| Auth | `/auth` |
| User | `/user` |
| Post | `/post` |
| Comment | `/comment` |
| Story | `/story` |
| Chat | `/chat` |
| GraphQL | `/graphql` |

## Author

**Ziad Talat**
