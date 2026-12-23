# Architecture Notes

## Architectural style

The API uses a pragmatic modular layered architecture. Feature modules own their HTTP interface and business rules; shared infrastructure is kept outside feature modules.

```text
HTTP Request
    |
    v
Express Router
    |
    +--> Authentication (protected routes)
    |
    +--> Zod Validation
    |
    v
Controller (HTTP mapping only)
    |
    v
Service (business rules and orchestration)
    |
    v
Repository (database access)
    |
    v
Mongoose Model / MongoDB
```

## Module responsibilities

- `modules/authentication`: registration, login, email confirmation, password recovery, Google sign-in, and two-step login.
- `modules/user`: authenticated profile operations and messaging privacy preferences.
- `modules/message`: anonymous message creation, inbox operations, interactions, public replies, and explicit sharing.
- `modules/question`: public question retrieval, anonymous answers, owner management, and response-limit enforcement.
- `modules/identityRequest`: consent-based identity disclosure for messages sent by registered accounts.
- `modules/conversation`: private conversation operations after an identity request is accepted.

## Cross-cutting components

- `middleware/`: authentication, authorization, upload processing, validation, and error handling.
- `common/repository/`: shared Mongoose access abstractions and feature repositories.
- `common/services/`: cache and deterministic content-safety logic.
- `DB/models/`: persistence schemas and indexes.

## Important business flows

### Anonymous message submission

1. Validate recipient ID, text, and optional image attachments.
2. Load the recipient and apply their messaging preferences.
3. Run the centralized content-safety rules.
4. Persist the message without a sender account reference for guest submissions.
5. Return a recipient-safe projection that omits `senderId` and internal moderation metadata.

### Message interaction

Only the recipient can change the receiver-side reaction, archive state, pin state, and read timestamp. The update is scoped by both message ID and recipient ID so a different account cannot modify the inbox state.

### Anonymous question answers

1. Load an active question and validate its answer type.
2. Atomically increment `responseCount` only while the question is active, unexpired, and below its response limit.
3. Persist an answer without sender identity fields.
4. If answer persistence fails, compensate by decrementing the reserved counter.

This prevents the response count from exceeding the configured limit under concurrent requests. It is not a replacement for a multi-document transaction; if the data model later adds answer deletion or more complex accounting, move this flow to a transaction-capable MongoDB deployment.

## Design decisions and trade-offs

- **Keep existing module boundaries:** new features are added to the current layered structure rather than introducing a new architecture that would require a broad migration.
- **Centralize moderation rules:** the deterministic rules are isolated behind a service boundary so a real moderation provider can be integrated later.
- **Separate public projections:** sender identifiers and internal moderation metadata are not included in public/recipient-facing message responses.
- **Atomic response reservation:** a conditional MongoDB update protects question response limits without requiring a distributed lock.
- **Process-local rate limiter:** the current limiter is correct for a single API process. Multi-instance deployments need a shared Redis-backed store to enforce one global limit.

## Known limitations

- The content-safety rules are heuristic and currently cover a narrow set of English-language patterns; they are not a trained AI classifier.
- The rate-limit store is process-local, not distributed.
- The repository includes unit tests for the rules engine, but database-backed integration and end-to-end tests remain necessary.
- Uploaded file lifecycle cleanup and orphaned attachment deletion need a dedicated retention worker before production scale.
