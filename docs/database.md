# Campus Placement Copilot — Data Model

## Assumptions and boundaries

- This is a logical **document-database** schema because the requested unit is a collection. Database product, authentication provider, file storage, vector search, and exact retention periods are **To confirm**.
- Use generated IDs, UTC timestamps, server-side validation, and server-derived ownership. Never accept a student/user ID from a client as proof of ownership.
- Do not store plaintext passwords, raw resume files, or resume text in these collections. Store only bcrypt password hashes. Resume analysis is request-scoped; its temporary-file handling and deletion guarantees must be agreed before launch. Chat retention is also **To confirm** before persistent storage is enabled.
- `experiences` is a reserved, unapproved schema only. No experience data should be collected until the feature and privacy/approval workflow are added to requirements.

## Collections and fields

Types: `ObjectId`, `String`, `Boolean`, `Number`, `Date` (UTC), `Array<T>`, and `Object` (structured JSON). Unless stated optional, listed fields are required. `_id` is generated and required in every collection.

### `users`

| Field | Type | Required rules |
|---|---|---|
| `name` | String | Required; trimmed display name |
| `email` | String | Required; trimmed, lowercase, and unique |
| `passwordHash` | String | Required; bcrypt hash only; never return or log it |
| `role` | String | Required; `student` or `admin`; public registration always assigns `student` |
| `createdAt`, `updatedAt` | Date | Required; server-set |

Student profile data is stored as an optional embedded `profile` object on the owning `users` record. When present, all profile fields are required: `branch` (`Computer Science`, `Information Technology`, `Electronics and Telecommunication`, `Electrical Engineering`, `Mechanical Engineering`, `Civil Engineering`, `Artificial Intelligence and Data Science`, or `Artificial Intelligence and Machine Learning`), `cgpa` (0–10), `backlogs` (a non-negative integer), and `skills` (up to 20 non-empty, unique strings). An absent profile means the student has not filled it in; missing `cgpa` or `backlogs` must never be interpreted as zero. Eligibility-check answers remain request data and are not saved to `users` unless separately approved. Admin account provisioning is **To confirm**.

### `companies`

| Field | Type | Required rules |
|---|---|---|
| `name` | String | Required; non-empty |
| `description` | String | Optional |
| `criteriaStatus` | String | Required; `current` or `unavailable` |
| `criteria` | `Array<Object>` | Required; may be empty only when status is `unavailable` |
| `criteria[].key` | String | Required; unique within company; stable machine key |
| `criteria[].label` | String | Required; student-readable |
| `criteria[].valueType` | String | Required; `string`, `number`, `boolean`, or `date` |
| `criteria[].operator` | String | Required; `eq`, `gte`, `lte`, `in`, or `contains` |
| `criteria[].expectedValue` | JSON scalar or array | Required when status is `current`; type must match `valueType` and `operator` |
| `criteria[].required` | Boolean | Required |
| `criteria[].sourceDocumentId` | ObjectId | Optional; when present, must refer to a published document |
| `criteriaUpdatedAt` | Date | Required when criteria change |
| `createdBy`, `updatedBy` | ObjectId | Required; reference `users` with admin role |
| `createdAt`, `updatedAt` | Date | Required; server-set |

Criterion vocabulary and validation rules, including any range or exception operators, are **To confirm**. `unavailable` criteria must not produce a met/not-met result.

### `documents`

| Field | Type | Required rules |
|---|---|---|
| `title` | String | Required; non-empty |
| `description` | String | Optional |
| `sourceName` | String | Required; human-readable original/source name |
| `storageKey` | String | Required; private file-storage reference, never a public path |
| `mimeType` | String | Required; allowlisted type |
| `sizeBytes` | Number | Required; positive and within the configured upload limit |
| `approvalStatus` | String | Required; `draft`, `published`, or `retired` |
| `processingStatus` | String | Required; `queued`, `processing`, `ready`, or `failed` |
| `processingError` | String | Optional; sanitized, admin-visible error |
| `publishedAt`, `retiredAt` | Date | Optional; set on corresponding transition |
| `createdBy`, `updatedBy` | ObjectId | Required; reference admin `users` |
| `createdAt`, `updatedAt` | Date | Required; server-set |

Only published, successfully processed documents are eligible for answers and student citations. File bytes live in private file storage, not in this collection.

### `chunks`

Generated from documents by the ingestion process; students and admins do not edit chunks directly.

| Field | Type | Required rules |
|---|---|---|
| `documentId` | ObjectId | Required; reference `documents` |
| `chunkIndex` | Number | Required; non-negative and unique within document |
| `text` | String | Required; non-empty extracted text |
| `page` | Number | Optional; positive page number |
| `section` | String | Optional; extracted heading/section |
| `embedding` | `Array<Number>` | Optional until a vector provider/model is selected; dimensions must be consistent if used |
| `contentHash` | String | Required; supports deterministic reprocessing |
| `createdAt` | Date | Required; server-set |

### `experiences` — reserved; not approved for collection

Proposed fields only; do not expose a form or write data until the feature and moderation policy are approved.

| Field | Type | Required rules if later approved |
|---|---|---|
| `title` | String | Required; non-empty |
| `companyId` | ObjectId | Optional; reference `companies` |
| `content` | String | Required; subject to defined privacy/moderation rules |
| `submittedByUserId` | ObjectId | Required; reference student `users` |
| `status` | String | Required; `pending`, `approved`, or `rejected` |
| `reviewedByUserId` | ObjectId | Optional; reference admin `users` |
| `reviewedAt`, `createdAt`, `updatedAt` | Date | Server-set; review dates set only on decision |

Whether students can submit experiences, what admins can approve, retention, visibility, and consent are all **To confirm**.

### `chats`

Conversation messages and citations are embedded in the owning chat. Chat persistence/retention is **To confirm** and must be decided before enabling persistent history.

| Field | Type | Required rules |
|---|---|---|
| `studentId` | ObjectId | Required; reference student `users`; set from authenticated session |
| `messages` | `Array<Object>` | Required; ordered by `createdAt` |
| `messages[].messageId` | String | Required; unique within chat |
| `messages[].role` | String | Required; `student` or `assistant` |
| `messages[].content` | String | Required; non-empty |
| `messages[].answerStatus` | String | Required for assistant messages; `answered` or `not_enough_information` |
| `messages[].sources` | `Array<Object>` | Required for assistant messages; may be empty when no answer is supported |
| `messages[].sources[].documentId` | ObjectId | Required; published `documents` reference |
| `messages[].sources[].chunkId` | ObjectId | Optional; `chunks` reference |
| `messages[].sources[].title`, `section` | String | Required title; optional section/page label snapshot |
| `messages[].sources[].page` | Number | Optional; positive page number when available |
| `messages[].reports` | `Array<Object>` | Required, defaults empty; student report metadata only |
| `messages[].reports[].reportedAt` | Date | Required when reported |
| `messages[].reports[].reason` | String | Optional; bounded, sanitized text |
| `createdAt`, `updatedAt` | Date | Required; server-set |
| `expiresAt` | Date | Optional; do not configure TTL until retention is approved |

Do not place uploaded resume content or analysis data in chat messages. Admins cannot read student chats through admin APIs.

## Indexes

| Collection | Index |
|---|---|
| `users` | Unique `authSubject`; unique normalized `email`; `{role, status}` |
| `companies` | Unique normalized `name` (if one-company-per-name is confirmed); `{criteriaStatus, name}` |
| `documents` | `{approvalStatus, processingStatus, updatedAt}`; unique `storageKey`; text index on `title` and `description` for browse/search |
| `chunks` | Unique `{documentId, chunkIndex}`; `contentHash`; text index on `text` if supported; vector index on `embedding` only if chosen provider supports it |
| `experiences` | `{status, createdAt}` and `{submittedByUserId, createdAt}` only if the feature is approved |
| `chats` | `{studentId, updatedAt}`; no TTL index until retention is approved |

## Relationships and ownership

- An admin user creates/updates companies and documents; company criteria may reference source documents.
- One document has zero or more generated chunks. Retiring/unpublishing a document removes it from student retrieval; chunks must not remain searchable.
- One student owns zero or more chats. Every chat read/update is scoped to the authenticated student; a foreign or nonexistent chat returns the same not-found response.
- Experience submitter/reviewer relationships below are future-only and disabled until approval.
- Admins may manage companies and documents, but may not read student profiles beyond their approved identity needs, chats, or resume submissions.
- Resume upload and eligibility answers are processed for the requesting student only; they are not persisted by this schema.

```mermaid
erDiagram
    USERS ||--o{ COMPANIES : creates
    USERS ||--o{ DOCUMENTS : maintains
    DOCUMENTS ||--o{ CHUNKS : produces
    DOCUMENTS }o--o{ COMPANIES : criteria_sources
    USERS ||--o{ CHATS : owns
    USERS ||--o{ EXPERIENCES : submits_future
    USERS o|--o{ EXPERIENCES : reviews_future
    COMPANIES o|--o{ EXPERIENCES : relates_future
```
