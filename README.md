# MyLife Backend

Backend API for **MyLife**, an all-in-one personal assistant Android
application. The backend provides authentication, personal productivity
modules, document storage, notifications, and dashboard/analytics APIs.

> **Current development status:** Local development is configured around
> Node.js, Express, and MongoDB. The Android client is developed
> separately in `mylife-android`.

---

# 👨‍💻 About Me

Hi, I'm **Satinder Singh Sall**, a Full-Stack Developer, AI Enthusiast, and MCA student passionate about building scalable digital products, intelligent software systems, and meaningful user experiences.

My journey spans across **Web Development, Mobile Applications, Artificial Intelligence, Cloud Technologies, and Creative Writing**. I enjoy transforming ideas into production-ready solutions using modern technologies while continuously exploring emerging fields like Machine Learning, Computer Vision, and Automation.

Currently, I'm pursuing my **Master of Computer Applications (MCA)** while actively developing full-stack applications, AI-powered solutions, and open-source learning resources. My work focuses on creating software that is not only functional but also scalable, maintainable, and impactful.

## 🚀 What I'm Building

- 🤖 AI-Powered Attendance System using Face Recognition & Voice Biometrics
- 🌐 Modern Full-Stack Web Applications
- 📱 Cross-Platform Mobile Applications
- 🎮 Exploring Game Development & Interactive Experiences
- 📚 Open-Source Learning Roadmaps and Technical Resources
- ✍️ Satinder Poetry — A platform for original poetry, essays, and creative writing

## 🛠️ Core Technologies

**Frontend:** React, Next.js, TypeScript, Tailwind CSS
**Backend:** Node.js, Express.js, REST APIs
**Databases:** MongoDB, PostgreSQL, MySQL, Firebase, Supabase
**DevOps & Cloud:** Docker, GitHub Actions, Vercel, Render
**Programming:** Python, Java, JavaScript, C++, C#, Kotlin
**AI / ML:** Python, Computer Vision, Face Recognition, Automation
**Mobile Apps:** High-Performance Android, iOS, Cross-Platform & Native Development

## 🌍 Connect With Me

🌐 Portfolio: https://satinder-portfolio.vercel.app

💻 GitHub: https://github.com/SatinderSinghSall

💼 LinkedIn: https://www.linkedin.com/in/satinder-singh-sall-b62049204/

🎥 YouTube: https://www.youtube.com/@satindersinghsall.3841

✍️ Satinder Poetry: https://satinderpoetry.com

🤖 AI Attendance Project: https://ai-attendance-app-satinder.vercel.app/

---

> _"I believe great software is built at the intersection of engineering excellence, continuous learning, creativity, and real-world problem solving."_

⭐ Always learning. Always building. Always improving.

---

## Table of Contents

- [Overview](#overview)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Running the Server](#running-the-server)
- [API Overview](#api-overview)
- [Authentication](#authentication)
- [Document Storage](#document-storage)
- [Reminder Scheduler](#reminder-scheduler)
- [Testing](#testing)
- [Development Notes](#development-notes)
- [Planned / Deferred Work](#planned--deferred-work)

## Overview

MyLife is designed to bring everyday personal management features into
one application. The backend is organized as a **modular monolith**:
each feature has its own module while sharing the same Express
application and MongoDB database.

The initial release targets these feature areas:

1.  Task management
2.  Reminders and notifications
3.  Expense tracking
4.  Notes and journal
5.  Goal tracking
6.  Document storage
7.  Habit tracking
8.  Calendar and events

All personal records must be associated with the authenticated user. API
queries and mutations must enforce user-level data isolation.

## Technology Stack

Area Technology

---

Runtime Node.js (use the project's supported LTS release)
API framework Express 5
Language JavaScript (ES modules)
Database MongoDB
ODM Mongoose
Validation Zod
Authentication JWT access and refresh tokens
Password hashing bcrypt
Email Nodemailer
Security middleware Helmet, CORS, express-rate-limit
Logging Pino and pino-http
File uploads Multer and file-type
Archive inspection yauzl
API testing Node.js test runner and Supertest

## Project Structure

```text
mylife-backend/
├── postman/                 # Postman collections/environments
├── scripts/
│   └── test-email.js        # Email transport test script
├── src/
│   ├── config/              # Environment, database, logger, Swagger config
│   ├── docs/                # API documentation resources
│   ├── jobs/                # Background jobs
│   ├── middleware/          # Authentication, validation, errors, 404
│   ├── modules/
│   │   ├── auth/            # Registration, login, OTP and sessions
│   │   ├── categories/
│   │   ├── dashboard/
│   │   ├── devices/
│   │   ├── documents/
│   │   ├── events/
│   │   ├── goals/
│   │   ├── habits/
│   │   ├── journal/
│   │   ├── notes/
│   │   ├── notifications/
│   │   ├── reminders/
│   │   ├── tasks/
│   │   ├── transactions/
│   │   ├── users/
│   │   ├── crud.routes.js
│   │   └── crud.schemas.js
│   ├── services/
│   │   ├── email/           # Nodemailer transport and email templates
│   │   ├── storage/         # Local document storage adapter
│   │   └── token/           # Token utilities
│   ├── utils/               # Shared helpers
│   ├── app.js               # Express app and route registration
│   └── server.js            # Server and database startup
├── storage/
│   └── documents/           # Private uploaded files (ignored by Git)
├── tests/
│   ├── integration/
│   └── unit/
├── .env                     # Local secrets; do not commit
├── .gitignore
├── package.json
└── package-lock.json
```

## Prerequisites

Install the following before starting:

- Node.js and npm
- MongoDB Community Server running locally, or a MongoDB connection
  URI
- Git (recommended)
- A Gmail account or another SMTP provider for email OTP delivery

## Getting Started

### 1. Open the backend directory

```bash
cd mylife-backend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the backend root. Start with the variables
below, then add any additional variables required by
`src/config/environment.js` and the email configuration.

```env
# Application
NODE_ENV=development
PORT=5000
API_PREFIX=/api/v1

# Database
MONGODB_URI=mongodb://127.0.0.1:27017/mylife_db

# JWT
JWT_ACCESS_SECRET=YOUR_EXISTING_ACCESS_SECRET
JWT_REFRESH_SECRET=YOUR_EXISTING_REFRESH_SECRET
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
EMAIL_FROM_NAME=MyLife
EMAIL_FROM_ADDRESS=

# OTP
OTP_LENGTH=6
OTP_EXPIRY_MINUTES=5
OTP_RESEND_COOLDOWN_SECONDS=60
OTP_MAX_ATTEMPTS=5
OTP_PEPPER=GENERATE_A_NEW_SEPARATE_SECRET

# Password Security
BCRYPT_SALT_ROUNDS=12

# CORS
CORS_ORIGINS=

# Logging
LOG_LEVEL=debug
```

**Important:** The application may require additional email/SMTP and
OTP-related environment variables. Check `src/config/environment.js`,
`src/services/email/email.transport.js`, and the OTP service before
starting the server. Use the exact variable names expected by the code.

Do not commit `.env`, SMTP credentials, JWT secrets, OTP peppers, or
other private values.

### 4. Start MongoDB

Make sure the MongoDB service is running and that the database URI in
`.env` is reachable.

### 5. Start the development server

```bash
npm run dev
```

The default local API base URL is:

```text
http://localhost:5000/api/v1
```

## Environment Variables

The application reads configuration through `src/config/environment.js`.
The known core settings are:

---

Variable Purpose Example

---

`NODE_ENV` Runtime environment `development`

`PORT` HTTP server port `5000`

`API_PREFIX` Versioned API prefix `/api/v1`

`MONGODB_URI` MongoDB connection `mongodb://127.0.0.1:27017/mylife_db`
string

`JWT_ACCESS_SECRET` Signs access tokens Use a strong random secret

`JWT_REFRESH_SECRET` Signs refresh tokens Use a different strong random secret

`JWT_ACCESS_EXPIRES_IN` Access token lifetime `15m`

`JWT_REFRESH_EXPIRES_IN` Refresh token lifetime `7d`

---

Email delivery settings are also required for OTP flows. Their exact
names and required values are defined in the environment and email
transport configuration files.

## Running the Server

### Development

```bash
npm run dev
```

Runs `src/server.js` with Nodemon.

### Production-style local start

```bash
npm start
```

Runs `src/server.js` with Node.js.

### Health checks

The Express application defines health endpoints:

```text
GET /api/v1/health/live
GET /api/v1/health/ready
```

- `live` checks whether the API process is responding.
- `ready` checks whether the API and its database connection are
  ready.

## API Overview

The API is versioned under `/api/v1`.

Area Base path

---

Authentication `/api/v1/auth`
Dashboard `/api/v1/dashboard`
Transaction analytics `/api/v1/transactions/analytics`
Habits `/api/v1/habits`
Notifications `/api/v1/notifications`
Documents `/api/v1/documents`
Devices `/api/v1/devices`
User profile and settings `/api/v1/users`
General CRUD resources `/api/v1`

The general CRUD router is registered after the dedicated feature
routers. Consult `src/modules/crud.routes.js` and each module's
`*.routes.js` file for the exact HTTP methods, route parameters, request
schemas, and response formats.

### API documentation

Swagger configuration is present at `src/config/swagger.js`. Once the
Swagger dependencies and UI routes are installed and mounted in
`src/app.js`, the interactive documentation can be served at `/api-docs`
and the OpenAPI JSON at `/api-docs.json`. These URLs are not guaranteed
to be active until that integration is completed.

## Authentication

The current authentication approach is **email and password only**.
Google Sign-In is not part of the current scope.

The authentication module includes the supporting models and services
for:

- Email OTP verification
- Password hashing with bcrypt
- JWT access and refresh tokens
- Refresh-token rotation and session revocation
- Password reset flow

The intended token lifetimes are:

- Access token: 15 minutes
- Refresh token: 7 days

Protected endpoints require an access token in the HTTP `Authorization`
header:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Never share real access tokens, refresh tokens, OTPs, passwords, or
secret values in screenshots, source control, or support messages.

## Document Storage

Uploaded documents are stored in the backend's private local storage
directory during development:

```text
storage/documents/
```

The directory is ignored by Git. Do not expose it as a public static
directory. Downloads should go through the authenticated document API so
that ownership checks are applied.

Local disk storage is intended for development. A cloud object-storage
adapter can replace it for cloud deployment without changing the Android
client contract.

## Reminder Scheduler

The backend contains a reminder scheduler at:

```text
src/jobs/reminder.scheduler.js
```

The scheduler processes due reminders and creates notifications. Keep
the scheduler lifecycle tied to the server lifecycle: start it after the
database connection is established and stop it during graceful server
shutdown.

Verify recurrence behavior, duplicate prevention, cancellation, and user
isolation when changing reminder or notification logic.

## Testing

The project uses the Node.js built-in test runner and Supertest.

Run all tests:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Test files belong in:

```text
tests/unit/
tests/integration/
```

At minimum, add tests for:

- Registration, OTP verification, login, refresh, logout, and password
  reset
- Authenticated access and user-level data isolation
- CRUD validation and error responses
- Reminder scheduling, recurrence, and duplicate prevention
- Document upload validation, download authorization, and deletion
- Device registration and session management
- Profile and settings updates

A successful server start or manual Postman request does not replace
automated regression tests.

## Development Notes

- Keep feature-specific routes, controllers, services, validations,
  and models inside their module.
- Keep shared middleware and reusable helpers in their existing shared
  directories.
- Validate incoming request data before it reaches service logic.
- Every personal-data query must be scoped to the authenticated user's
  ID.
- Never trust a `userId` supplied by the client for ownership; derive
  it from the verified access token.
- Keep uploaded files private and validate actual file content, not
  only the filename or declared MIME type.
- Store monetary amounts as integer paise to avoid floating-point
  currency errors.
- Use environment variables for secrets and environment-specific
  configuration.
- Add or update tests whenever an endpoint or business rule changes.

## Planned / Deferred Work

The following items are outside the current implementation scope or are
intended for a later stage:

- Android client integration and end-to-end testing
- Cloud deployment and production object storage
- Firebase Cloud Messaging push notifications
- Google Sign-In
- Final automated test coverage and production hardening
- Completion and verification of the Swagger/OpenAPI endpoint
  documentation

Update this section as these items are completed.

---

**Project:** MyLife\
**Component:** Backend API\
**Status:** Active development
