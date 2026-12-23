# Sarahah — Anonymous Feedback API

A modular REST API for receiving anonymous messages, managing feedback, publishing selected messages, and collecting anonymous answers to custom questions. The project is built with **Node.js, Express 5, MongoDB/Mongoose, Redis, and JavaScript ES Modules**.

> This repository contains the backend API. It does not include a frontend application.

## Contents

- [Highlights](#highlights)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Architecture Decision Notes](docs/architecture.md)
- [Features](#features)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Running the API](#running-the-api)
- [API Overview](#api-overview)
- [Message Privacy Model](#message-privacy-model)
- [Content Safety](#content-safety)
- [Testing](#testing)
- [Production Notes](#production-notes)
- [Project Structure](#project-structure)

## Highlights

- Anonymous and authenticated message submission.
- Message inbox, sent-message history, read state, archive, pin, reactions, and deletion.
- Optional public sharing of selected messages and owner-written public replies.
- Per-account messaging controls.
- Anonymous open-ended questions and multiple-choice questions.
- Response limits and optional question expiration.
- Lightweight content-safety checks for obvious threats and common spam patterns.
- JWT-based authentication, email OTP flows, Google sign-in, and two-step verification (existing project functionality).
- Identity-request workflow for messages sent by registered users, followed by a private conversation (existing project functionality).

## Technology Stack

| Area | Technology |
|---|---|
| Runtime | Node.js (ES Modules) |
| HTTP API | Express 5 |
| Database | MongoDB + Mongoose |
| Cache / OTP / token state | Redis |
| Validation | Zod |
| Authentication | JSON Web Tokens, Google OAuth verification |
| Password hashing | Argon2 / bcrypt utilities from the existing codebase |
| File uploads | Multer |
| Security middleware | Helmet, CORS, express-rate-limit |
| Tests | Node.js built-in test runner |

## Architecture

The codebase follows a modular layered structure. Existing misspelled folder names were normalized during cleanup:

- **`modules/`** — feature modules. Each module owns its routes/controllers, validation, and service-level business logic.
- **`common/repository/`** — database access functions that wrap Mongoose models and shared repository operations.
- **`DB/models/`** — Mongoose schemas and indexes.
- **`middleware/`** — authentication, request validation, upload handling, and centralized error responses.
- **`common/services/`** — cross-module services such as cache access and content-safety analysis.
- **`config.js`** — environment configuration.

A typical request flows through the router, authentication (where required), Zod validation, controller, service, repository, and Mongoose model. Controllers remain thin; business rules belong in services.

## Features

### Anonymous messaging

- Send a message to a recipient without creating an account.
- Authenticated users can also send messages.
- Text and up to three image attachments are supported by the existing upload middleware.
- The recipient can list, read, archive, pin, react to, and delete received messages.
- The sender can list their sent messages when authenticated.
- A recipient can optionally publish a selected message and add an owner-written public reply.

### Messaging privacy controls

Authenticated users can configure:

| Setting | Default | Meaning |
|---|---:|---|
| `allowAnonymousMessages` | `true` | Accept messages from unauthenticated visitors. |
| `allowRegisteredMessages` | `true` | Accept messages from authenticated accounts. |
| `allowPublicReplies` | `true` | Allow the account owner to publish replies to received messages. |
| `positiveFeedbackOnly` | `false` | Apply the basic positive-language check to incoming text. |

### Questions and answers

- Create open-ended or multiple-choice questions.
- Optionally set an expiration date and maximum response count.
- Accept anonymous answers.
- Activate/deactivate or delete questions.
- View paginated answers as the question owner.
- Response counters are reserved atomically to prevent the configured response limit from being exceeded by concurrent submissions.

### Content safety

A small deterministic rules engine flags a limited set of explicit threats and common spam patterns. It is a baseline safeguard, **not a trained AI model**, and it cannot reliably understand context, sarcasm, coded language, or every language. Production deployments should use a maintained moderation provider and human review for high-risk reports.

## Getting Started

### Prerequisites

- Node.js 20 or newer (Node.js 22 LTS or later recommended).
- MongoDB instance.
- Redis instance.
- An SMTP account if email OTP flows are used.
- Google OAuth client ID if Google sign-in is used.

### Installation

```bash
git clone <your-repository-url>
cd SARAHA-Final
npm ci
cp .env.example .env.development
```

On Windows PowerShell, use:

```powershell
Copy-Item .env.example .env.development
```

Update `.env.development` with your local configuration. Never commit real environment files or credentials.

### Generate an encryption key

`ENC_KEY` must be a 32-byte key represented as 64 hexadecimal characters for AES-256 operations. Generate one with:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Use a different strong value for every environment. Do not rotate it without a migration plan for encrypted data.

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `NODE_ENV` | No | Environment name; defaults to `development`. |
| `PORT` | No | HTTP port; defaults to `9000`. |
| `DB_URI` | Yes | MongoDB connection URI. |
| `REDIS_URI` | Yes | Redis connection URI. |
| `ENC_KEY` | Yes for encrypted fields | 32-byte hex encryption key. |
| `IV_LENGTH` | No | Encryption IV length; defaults to `16`. |
| `ACCESS_USER_TOKEN_SIGNTURE` | Yes | User access-token signing secret. |
| `ACCESS_ADMIN_TOKEN_SIGNTURE` | Yes | Admin access-token signing secret. |
| `REFRESH_USER_TOKEN_SIGNTURE` | Yes | User refresh-token signing secret. |
| `REFRESH_ADMIN_TOKEN_SIGNTURE` | Yes | Admin refresh-token signing secret. |
| `ACCESS_TOKEN_EXPIRES_IN` | No | Access-token lifetime in seconds. |
| `REFRESH_TOKEN_EXPIRES_IN` | No | Refresh-token lifetime in seconds. |
| `WEB_CLIENT_IDS` | Google sign-in | Comma-separated Google OAuth client IDs. |
| `APP_EMAIL` | Email features | SMTP sender email. |
| `APP_PASSWORD` | Email features | SMTP app password / credential. |
| `ORIGINS` | Browser clients | Comma-separated allowed CORS origins. |
| `FACEBOOK_LINK` | No | Optional social link configuration. |
| `TWITTER_LINK` | No | Optional social link configuration. |
| `INSTGRAM_LINK` | No | Optional social link configuration. |

The existing token configuration uses the original `SIGNTURE` spelling. Keep these exact variable names until the token utility and deployment configuration are migrated together.

## Running the API

```bash
npm run start:dev
```

```bash
npm run start:prod
```

The API listens on the configured port. Useful endpoints:

- `GET /` — basic API welcome response.
- `GET /health` — process health response.

MongoDB and Redis must be reachable before the HTTP server starts.

## API Overview

All JSON endpoints use the common response envelope:

```json
{
  "message": "Done",
  "status": 200,
  "data": {}
}
```

Authenticated endpoints expect `Authorization: Bearer <access-token>` unless stated otherwise. Request bodies are validated with Zod.

### Authentication — `/auth`

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/auth/signup` | Register with email and password. |
| `PATCH` | `/auth/confirm-email` | Confirm email using OTP. |
| `PATCH` | `/auth/resend-confirm-email` | Request a new email confirmation OTP. |
| `POST` | `/auth/login` | Login with email and password. |
| `POST` | `/auth/signup-with-gmail` | Sign in / register using a Google ID token. |
| `POST` | `/auth/login/2-step-verification` | Complete login using OTP. |
| `POST` | `/auth/forgot-password` | Start password recovery. |
| `POST` | `/auth/verifiy-forgot-password` | Verify recovery OTP. |
| `PATCH` | `/auth/reset-password` | Set a new password. |

### User settings — `/user`

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/user` | Get the authenticated profile. |
| `PATCH` | `/user/messaging-settings` | Update messaging privacy controls. |
| `GET` | `/user/messaging-settings` | Read messaging privacy controls. |
| `PATCH` | `/user/profile-image` | Upload a profile image. |
| `POST` | `/user/rotate-token` | Rotate access / refresh credentials. |
| `POST` | `/user/logout` | Logout from a device or all sessions. |
| `POST` | `/user/2-step-verification` | Send two-step verification OTP. |
| `POST` | `/user/2-step-verification/confirm` | Enable two-step verification. |

Example settings request:

```http
PATCH /user/messaging-settings
Authorization: Bearer <access-token>
Content-Type: application/json
```

```json
{
  "allowAnonymousMessages": false,
  "allowRegisteredMessages": true,
  "allowPublicReplies": true,
  "positiveFeedbackOnly": false
}
```

### Messages — `/message`

| Method | Endpoint | Auth | Purpose |
|---|---|---:|---|
| `POST` | `/message` | Optional | Send an anonymous or authenticated message. |
| `GET` | `/message` | Yes | List received / sent messages using `type=0`, `type=1`, or `type=2`. |
| `GET` | `/message/:messageId` | Yes | Read a received message; records its read time. |
| `PATCH` | `/message/:messageId/interaction` | Yes | Set reaction, archive, pin, or read state. |
| `POST` | `/message/:messageId/reply` | Yes | Add an owner-written public reply. |
| `PATCH` | `/message/:messageId/share` | Yes | Enable or disable public sharing. |
| `DELETE` | `/message/:messageId` | Yes | Delete a received message. |
| `GET` | `/message/public/:userId` | No | List messages explicitly shared by a user. |

Message list query parameters:

- `type=0`: received messages (default).
- `type=1`: messages sent by the authenticated user.
- `type=2`: messages involving the authenticated user; sender identity is excluded from the returned projection.
- `page`: page number (default `1`).
- `size`: page size (1–50; default `10`).
- `archived=true|false`: filter received messages by archive state.

Example message interaction:

```json
{
  "reaction": "love",
  "isArchived": false,
  "isPinned": true,
  "isRead": true
}
```

Allowed reactions: `like`, `love`, `laugh`, `support`, `insightful`, or `null` to remove a reaction.

### Questions — `/questions`

| Method | Endpoint | Auth | Purpose |
|---|---|---:|---|
| `POST` | `/questions` | Yes | Create an open or multiple-choice question. |
| `GET` | `/questions` | Yes | List the authenticated user's questions. |
| `GET` | `/questions/:questionId` | No | Read an active question before answering. |
| `POST` | `/questions/:questionId/answers` | No | Submit an anonymous answer. |
| `GET` | `/questions/:questionId/answers` | Yes | View answers as the owner. |
| `PATCH` | `/questions/:questionId` | Yes | Edit prompt, expiration, or active state. |
| `DELETE` | `/questions/:questionId` | Yes | Delete a question. |

Open question example:

```json
{
  "prompt": "What is one thing I could improve?",
  "type": "open",
  "responseLimit": 250,
  "expiresAt": "2027-01-01T00:00:00.000Z"
}
```

Multiple-choice example:

```json
{
  "prompt": "Which topic should I cover next?",
  "type": "multiple_choice",
  "options": ["Node.js", "Databases", "System Design"],
  "responseLimit": 500
}
```

Open-answer body: `{ "content": "Communicate project updates more often." }`.

Multiple-choice answer body: `{ "selectedOption": "System Design" }`.

### Identity requests — `/identity-request`

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/identity-request/:messageId` | Request the identity of a registered sender. |
| `GET` | `/identity-request` | List identity requests received by the sender. |
| `PATCH` | `/identity-request/:requestId` | Accept or reject an identity request. |
| `GET` | `/identity-request/:requestId/identity` | View identity after acceptance. |

Guest-anonymous messages do not have a sender account and cannot reveal an identity.

### Conversations — `/conversation`

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/conversation/:conversationId/messages` | Send a message in an accepted conversation. |
| `GET` | `/conversation/:conversationId/messages` | List conversation messages. |

## Message Privacy Model

- Anonymous visitors do not need an account to submit a message.
- A recipient-facing message response omits `senderId`.
- The public message endpoint only returns messages that the recipient explicitly shared.
- Public replies are written by the recipient; they do not reveal the original sender.
- Identity disclosure remains a separate, consent-based identity-request flow for registered senders.
- Do not add IP addresses, device fingerprints, or location hints to user-facing message responses.

## Content Safety

The local rules engine currently blocks a narrow set of explicit threat and spam patterns. This should be treated as an initial guardrail, not a complete harassment classifier. The rules are centralized in `src/common/services/content-moderation.service.js` so they can be expanded or replaced behind the same service boundary.

## Testing

Run the automated unit tests:

```bash
npm test
```

The current automated tests cover the deterministic content-safety rules. Database-backed integration tests should be added using an isolated test MongoDB and Redis instance before production deployment.

## Production Notes

Before a public production launch:

1. Use strong unique secrets and a managed MongoDB / Redis deployment.
2. Configure exact allowed CORS origins and HTTPS.
3. Replace the process-local rate-limit store with a shared Redis store when running multiple API instances.
4. Add a production moderation provider and a human review / appeal workflow.
5. Add integration and end-to-end tests for authentication, message privacy, identity requests, and question response concurrency.
6. Add structured logging, metrics, tracing, backups, and alerting.
7. Add a retention and deletion policy for uploaded attachments and user data.
8. Review existing authentication, email OTP, file-upload, and identity-request flows before exposing the service publicly.

## Project Structure

```text
src/
├── common/
│   ├── enum/
│   ├── events/
│   ├── exceptions/
│   ├── repository/
│   ├── security/
│   ├── services/
│   └── utils/
├── DB/
│   ├── models/
│   ├── database.connection.js
│   └── redis.connection.js
├── middleware/
├── modules/
│   ├── authentication/
│   ├── conversation/
│   ├── identityRequest/
│   ├── message/
│   ├── question/
│   └── user/
├── config.js
└── main.js

docs/
├── architecture.md
├── API.md
└── openapi.yaml
```

## License

No open-source license has been selected yet. Add a `LICENSE` file before accepting external contributions or redistributions.
