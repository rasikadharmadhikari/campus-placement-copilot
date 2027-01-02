# Campus Placement Copilot — REST API

## Conventions

- Base path: `/api/v1`; JSON unless a file upload is specified. All timestamps are ISO 8601 UTC.
- Authentication provider, account provisioning, session mechanism, upload limits, supported file types, and chat/resume retention are **To confirm**. Proposed sign-in uses a secure, HttpOnly session cookie; do not return submitted passwords or store them unhashed in application collections.
- Roles: **Public** = signed out; **Student** = signed-in student; **Admin** = authorized placement coordinator; **Student/Admin** = either authenticated role. Authorization is enforced server-side.
- Ownership is derived from the authenticated identity: students can access only their own profile, chats, and submitted resume data. Never accept `studentId`/`userId` from a request to select an owner. Admins cannot fetch student chats or resumes.
- Chat endpoints that create/read `chatId` resources are conditional on an approved retention policy. Until then, Q&A must remain request/session-scoped and must not write persistent chat records.
- Errors use `{ "error": { "code": "MACHINE_CODE", "message": "Safe explanation", "fields": {} } }`; `fields` is optional. Do not leak whether a foreign-owned resource exists. Use `404 NOT_FOUND` for foreign or nonexistent private chats.

## Authentication and identity

| Method and path | Allowed role | Request body | Success | Error codes |
|---|---|---|---|---|
| `POST /api/auth/register` | Public | `{ "name": "Alex Student", "email": "student@example.edu", "password": "…" }` | `201`; `{ "user": { "id": "…", "name": "Alex Student", "email": "student@example.edu", "role": "student" } }`; password is hashed and never returned | `400 VALIDATION_ERROR`, `409 DUPLICATE_EMAIL` |
| `POST /api/auth/login` | Public | `{ "email": "student@example.edu", "password": "…" }` | `200`; sets an HttpOnly `placement_token` cookie containing a 15-minute JWT; `{ "user": { "id": "…", "name": "…", "email": "…", "role": "student" } }` | `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS` (same message for unknown email and wrong password), `429 RATE_LIMITED`, `503 AUTH_UNAVAILABLE` |
| `POST /api/auth/forgot-password` | Public | `{ "email": "student@example.edu" }` | `200`; `{ "message": "If an account with that email exists, password reset instructions have been sent." }`; same message whether or not the account exists; emailed reset links expire after 15 minutes and are single-use | `400 VALIDATION_ERROR`, `429 RATE_LIMITED`, `503 PASSWORD_RESET_UNAVAILABLE` |
| `POST /api/auth/reset-password` | Public | `{ "token": "…", "password": "…" }`; password must be at least 8 characters | `200`; `{ "message": "Your password has been reset. You can now log in." }`; token is invalidated upon use | `400 VALIDATION_ERROR` or `INVALID_RESET_TOKEN`, `429 RATE_LIMITED`, `503 PASSWORD_RESET_UNAVAILABLE` |
| `POST /api/auth/logout` | Student/Admin | None | `204`; expires `placement_token` using matching cookie options | `401 UNAUTHENTICATED` |
| `GET /api/auth/me` | Student/Admin | None | `200`; own safe profile `{ "id": "…", "name": "…", "email": "…", "role": "student" }` | `401 UNAUTHENTICATED`, `503 SERVICE_UNAVAILABLE` |

Self-registration is implemented at `POST /api/auth/register` for the current scope; it always creates a student account, even if a request includes another role. Login, forgot-password, and reset-password are limited to five attempts per IP per 15 minutes. Password reset tokens are stored as SHA-256 hashes and removed atomically when used.

## Student endpoints

| Method and path | Allowed role | Request body | Success | Error codes |
|---|---|---|---|---|
| `GET /companies` | Student | None; optional `cursor`, `limit` query | `200`; `{ "items": [{ "id": "…", "name": "…", "criteriaUpdatedAt": "…", "criteriaStatus": "current" }], "nextCursor": null }`; only current criteria | `401 UNAUTHENTICATED`, `503 SERVICE_UNAVAILABLE` |
| `GET /api/profile` | Student | None | `200`; `{ "profile": null }` when not yet filled in, or `{ "profile": { "branch": "Computer Science", "cgpa": 8.2, "backlogs": 0, "skills": ["JavaScript"] } }` | `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `503 SERVICE_UNAVAILABLE` |
| `PUT /api/profile` | Student | `{ "branch": "Computer Science", "cgpa": 8.2, "backlogs": 0, "skills": ["JavaScript"] }`; all fields required, branch allowlisted, CGPA 0–10, backlogs a non-negative integer, up to 20 trimmed unique skills; unknown fields rejected | `200`; `{ "profile": { ... } }` with the saved profile | `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `503 SERVICE_UNAVAILABLE` |
| `GET /companies/{companyId}` | Student | None | `200`; company name, current criteria, source references and updated date | `401 UNAUTHENTICATED`, `404 NOT_FOUND`, `409 CRITERIA_UNAVAILABLE` |
| `POST /companies/{companyId}/eligibility-checks` | Student | `{ "answers": { "gpa": 3.2 } }`; keys must match published criteria and values must use the criterion's declared type | `200`; `{ "overall": "met|not_met|unknown", "criteria": [{ "key": "…", "label": "…", "result": "met|not_met|unknown", "source": { "documentId": "…", "title": "…" } }] }`; not an official decision; do not persist answers | `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `404 NOT_FOUND`, `409 CRITERIA_UNAVAILABLE`, `422 INVALID_CRITERION_VALUE` |
| `GET /documents` | Student | None; optional `q`, `cursor`, `limit` query | `200`; `{ "items": [{ "id": "…", "title": "…", "updatedAt": "…" }], "nextCursor": null }`; published documents only | `401 UNAUTHENTICATED`, `503 SERVICE_UNAVAILABLE` |
| `GET /documents/{documentId}` | Student/Admin | None | `200`; published document metadata and permitted source/view link for students; admins may view draft/retired metadata | `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND` |
| `POST /chats` | Student | `{ "question": "…" }` | `201`; `{ "chat": { "id": "…", "messages": [{ "messageId": "…", "role": "student", "content": "…" }, { "messageId": "…", "role": "assistant", "content": "…", "answerStatus": "answered|not_enough_information", "sources": [{ "documentId": "…", "title": "…", "section": "…", "page": 4 }] }] } }`; only approved sources | `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `422 EMPTY_QUESTION`, `503 ANSWER_UNAVAILABLE` |
| `GET /chats/{chatId}` | Student | None | `200`; own chat and source references | `401 UNAUTHENTICATED`, `404 NOT_FOUND`, `503 SERVICE_UNAVAILABLE` |
| `POST /chats/{chatId}/messages` | Student | `{ "content": "…" }` | `200`; appended student message and grounded assistant answer with citations, same response shape as chat creation | `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `404 NOT_FOUND`, `422 EMPTY_MESSAGE`, `503 ANSWER_UNAVAILABLE` |
| `POST /chats/{chatId}/messages/{messageId}/reports` | Student | `{ "reason": "Missing or unclear source" }`; reason optional | `202`; `{ "accepted": true }`; report is attached to the owned assistant message | `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `404 NOT_FOUND`, `409 ALREADY_REPORTED`, `422 REPORT_TARGET_INVALID` |
| `POST /resume-analyses` | Student | `multipart/form-data`: `file` (resume), `companyId` (selected company/criteria) | `200`; `{ "suggestions": [{ "gap": "…", "resumeEvidence": "…", "criterion": "…" }] }`; processed for requester only; no resume or result persistence in this schema | `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `404 NOT_FOUND`, `413 FILE_TOO_LARGE`, `415 UNSUPPORTED_FILE_TYPE`, `422 ANALYSIS_INPUT_INVALID`, `503 ANALYSIS_UNAVAILABLE` |

`GET /documents` supports the requirements' Should-have browse/search feature, but the wireframes contain no document-list/search screen. `GET /documents/{documentId}` supports opening a citation when available.

## Admin endpoints

| Method and path | Allowed role | Request body | Success | Error codes |
|---|---|---|---|---|
| `GET /api/admin/ping` | Admin | None | `200`; `{ "status": "ok" }` | `401 UNAUTHENTICATED`, `403 FORBIDDEN` |
| `GET /admin/dashboard` | Admin | None | `200`; `{ "documentCounts": { "draft": 0, "published": 0, "retired": 0 }, "companyCount": 0 }` | `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `503 SERVICE_UNAVAILABLE` |
| `GET /admin/companies` | Admin | None; optional `cursor`, `limit` query | `200`; `{ "items": [company records], "nextCursor": null }` | `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `503 SERVICE_UNAVAILABLE` |
| `POST /admin/companies` | Admin | `{ "name": "Example Co", "description": "…", "criteriaStatus": "current", "criteria": [{ "key": "gpa", "label": "Minimum GPA", "valueType": "number", "operator": "gte", "expectedValue": 3.0, "required": true, "sourceDocumentId": "…" }] }` | `201`; created company | `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `409 DUPLICATE_COMPANY`, `422 INVALID_CRITERIA` |
| `PATCH /admin/companies/{companyId}` | Admin | Any allowed editable company fields, e.g. `{ "criteriaStatus": "unavailable", "criteria": [] }` | `200`; updated company and `criteriaUpdatedAt` | `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 INVALID_STATUS_TRANSITION`, `422 INVALID_CRITERIA` |
| `GET /admin/documents` | Admin | None; optional `status`, `cursor`, `limit` query | `200`; `{ "items": [document records with approvalStatus and processingStatus], "nextCursor": null }` | `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `503 SERVICE_UNAVAILABLE` |
| `POST /admin/documents` | Admin | `multipart/form-data`: `file`, `title`, optional `description`; creates draft | `201`; document metadata with `approvalStatus: "draft"` and `processingStatus: "queued"` | `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `413 FILE_TOO_LARGE`, `415 UNSUPPORTED_FILE_TYPE`, `503 STORAGE_UNAVAILABLE` |
| `PATCH /admin/documents/{documentId}` | Admin | Editable metadata and/or `{ "approvalStatus": "published|retired" }`; publish only after processing is `ready` | `200`; updated document metadata/status | `400 VALIDATION_ERROR`, `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 DOCUMENT_NOT_READY`, `422 INVALID_STATUS_TRANSITION` |
| `PUT /admin/documents/{documentId}/file` | Admin | `multipart/form-data`: replacement `file`; reprocessing begins and publication is disabled until ready | `202`; updated document with `processingStatus: "queued"` | `401 UNAUTHENTICATED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `413 FILE_TOO_LARGE`, `415 UNSUPPORTED_FILE_TYPE`, `503 STORAGE_UNAVAILABLE` |

There are **no experience endpoints**: both experience screens are placeholders and the feature is not in the approved requirements. Do not create, list, submit, approve, or reject experiences until scope, consent, and moderation are confirmed.

## Wireframe-to-API coverage and gaps

| Wireframe screen | APIs needed / coverage | Gap or note |
|---|---|---|
| Login | `POST /api/auth/login` | Uses a short-lived JWT session cookie. |
| Register | `POST /api/auth/register` | Implemented for the current scope; always creates a student account. |
| Forgot password and reset password | `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` | Reset links use the configured client URL; SMTP settings must be configured on the server. |
| Student dashboard | `GET /api/auth/me` | Dashboard has no other data in the current wireframe; chat history is unconfirmed. |
| Profile | `GET /api/auth/me`, `GET /api/profile`, `PUT /api/profile` | Identity is read-only; student profile fields are editable through the profile endpoints. |
| Company list | `GET /companies` | Covered. |
| Company detail and eligibility result | `GET /companies/{companyId}`, `POST /companies/{companyId}/eligibility-checks`, `GET /documents/{documentId}` for citation | Criterion schema/operators need coordinator confirmation. |
| Chat with sources | `POST /chats`, `GET /chats/{chatId}`, `POST /chats/{chatId}/messages`, report endpoint, `GET /documents/{documentId}` | Persistent chat access depends on approved retention; sources must only reference published documents. |
| Chat history | None | Intentional placeholder; listing/searching past chats is not approved. |
| Resume analysis | `POST /resume-analyses` | Resume retention/deletion, upload limits, file types, and processing guarantees are **To confirm**; no fetch/history endpoint is designed. |
| Interview experiences | None | Intentional out-of-scope placeholder. |
| Admin dashboard | `GET /admin/dashboard` | Counts support its loading/empty states. |
| Manage companies | `GET /admin/companies`, `POST /admin/companies`, `PATCH /admin/companies/{companyId}` | Covered; authorized admin provisioning is **To confirm**. |
| Manage documents | `GET /admin/documents`, `POST /admin/documents`, `PATCH /admin/documents/{documentId}`, `PUT /admin/documents/{documentId}/file` | Covers upload, metadata, publish/retire, and replacement; ingestion happens asynchronously. |
| Approve experiences | None | Intentional out-of-scope placeholder; no workflow/API. |
| Logout | `POST /api/auth/logout` | Available to every authenticated screen through shared session handling. |

The wireframe set also lacks a student document-browse/search screen even though that feature is **Should have** in the requirements; `GET /documents` is designed, but a screen is still needed if that feature is included in the pilot.
