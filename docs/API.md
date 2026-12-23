# API Reference

Base URL: `http://localhost:9000`

Authenticated requests use `Authorization: Bearer <access-token>`. JSON request bodies use `Content-Type: application/json`, except multipart message and image uploads.

## Authentication

| Method | Path | Authentication |
|---|---|---|
| POST | `/auth/signup` | Public |
| PATCH | `/auth/confirm-email` | Public |
| PATCH | `/auth/resend-confirm-email` | Public |
| POST | `/auth/login` | Public |
| POST | `/auth/signup-with-gmail` | Public |
| POST | `/auth/login/2-step-verification` | Public |
| POST | `/auth/forgot-password` | Public |
| POST | `/auth/verifiy-forgot-password` | Public |
| PATCH | `/auth/reset-password` | Public |

## User

| Method | Path | Authentication |
|---|---|---|
| GET | `/user` | Required |
| GET | `/user/messaging-settings` | Required |
| PATCH | `/user/messaging-settings` | Required |
| PATCH | `/user/profile-image` | Required |
| POST | `/user/rotate-token` | Refresh token |
| POST | `/user/logout` | Required |
| POST | `/user/2-step-verification` | Required |
| POST | `/user/2-step-verification/confirm` | Required |

Messaging settings are optional booleans: `allowAnonymousMessages`, `allowRegisteredMessages`, `allowPublicReplies`, and `positiveFeedbackOnly`.

## Messages

| Method | Path | Authentication | Description |
|---|---|---|---|
| POST | `/message` | Optional | Send a message. Supports `content`, `receiverId`, and up to three image attachments (`attachments`). |
| GET | `/message` | Required | List messages. Query: `type`, `page`, `size`, `archived`. |
| GET | `/message/:messageId` | Required | Read a received message. |
| PATCH | `/message/:messageId/interaction` | Required | Update `reaction`, `isArchived`, `isPinned`, and/or `isRead`. |
| POST | `/message/:messageId/reply` | Required | Publish an owner-written reply. Body: `{ "content": "..." }`. |
| PATCH | `/message/:messageId/share` | Required | Set `isPubliclyShared` to true/false. |
| DELETE | `/message/:messageId` | Required | Delete a received message. |
| GET | `/message/public/:userId` | Public | List explicitly shared messages. Query: `page`, `size`. |

`type=0` means received messages, `type=1` means sent messages, and `type=2` means messages involving the current user. Sender identity is excluded from recipient-facing and public projections.

## Questions

| Method | Path | Authentication | Description |
|---|---|---|---|
| POST | `/questions` | Required | Create a question. |
| GET | `/questions` | Required | List owned questions. |
| GET | `/questions/:questionId` | Public | Get an active question. |
| POST | `/questions/:questionId/answers` | Public | Submit an anonymous answer. |
| GET | `/questions/:questionId/answers` | Owner | List answers. |
| PATCH | `/questions/:questionId` | Owner | Update question. |
| DELETE | `/questions/:questionId` | Owner | Delete question. |

Question types: `open` and `multiple_choice`. Multiple-choice questions require 2–10 options. Optional `responseLimit` is 1–10,000; optional `expiresAt` must be in the future at creation time.

## Identity requests and conversations

| Method | Path | Authentication |
|---|---|---|
| POST | `/identity-request/:messageId` | Required |
| GET | `/identity-request` | Required |
| PATCH | `/identity-request/:requestId` | Required |
| GET | `/identity-request/:requestId/identity` | Required |
| POST | `/conversation/:conversationId/messages` | Required |
| GET | `/conversation/:conversationId/messages` | Required |

Identity request status values are `pending`, `accepted`, and `rejected`.
