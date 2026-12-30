# Campus Placement Copilot — Requirements

**Project constraint:** One student developer, 8 weeks. Keep the first release focused on a single campus and a small, approved document set. All scope and policy details below are **To confirm** with students and the placement coordinator.

## 1. Problem statement

Students need a reliable way to find campus placement information, check whether they meet company criteria, and identify resume gaps. Information may be spread across documents, and unclear or outdated answers can lead to missed opportunities. The app should answer from coordinator-approved documents with citations, show eligibility against published company criteria, and give practical resume suggestions. The coordinator needs a small admin area to maintain the source documents and company criteria.

## 2. Interview questions

### Students
1. Where do you currently look for placement information?
2. What placement questions are hardest to get a timely answer to?
3. Which sources do you trust, and how do you tell whether information is current?
4. What would make a sourced answer useful to you?
5. What do you do when an answer is missing or sources conflict?
6. How do you currently check eligibility for a company?
7. Which eligibility criteria are confusing or easy to overlook?
8. What resume feedback do you receive, and what gaps would you want identified?
9. What resume information would you be comfortable sharing with this app?
10. What device or accessibility needs should the app support?

### Placement coordinator
1. Which documents are authoritative, and who approves them?
2. How often do documents and company criteria change, and how should outdated items be retired?
3. Which company eligibility rules must be represented, including exceptions?
4. What should the app do when approved sources are incomplete or contradictory?
5. Who may administer the app, and what student data may be collected or retained?

## 3. Features and 4. Must-have stories and acceptance criteria

| Area | Feature | Priority |
|---|---|---|
| Student | Ask placement questions; receive answers grounded in approved documents, with source references | Must have |
| Student | Check company eligibility against published criteria | Must have |
| Student | Get resume gap suggestions based on a supplied resume and selected role/company | Must have |
| Student | Browse/search approved placement documents directly | Should have |
| Student | Save answers or track application progress | Later |
| Admin | Add, update, publish, and retire approved documents | Must have |
| Admin | Add and update companies and their eligibility criteria | Must have |
| Admin | Review usage analytics and export reports | Later |

### Must-have user stories and acceptance criteria

**Grounded Q&A**
- **Story:** As a student, I want an answer with citations so I can verify placement guidance.
- **Acceptance criteria:** Answers cite one or more approved sources when available; citations identify the source and relevant section/page where available. If sources do not support an answer, the app says it cannot answer from the available documents rather than inventing guidance. Students can report a missing or unclear answer.

**Eligibility check**
- **Story:** As a student, I want to compare my details with a company’s criteria so I can understand whether I appear eligible.
- **Acceptance criteria:** The result displays the criteria checked and labels each as met, not met, or unknown when required information is missing. It shows the source or last-updated date for the criteria and does not present an estimate as an official decision.

**Resume gap suggestions**
- **Story:** As a student, I want suggestions comparing my resume with a selected role or company criteria so I can decide what to improve.
- **Acceptance criteria:** Suggestions identify the resume evidence and relevant role/criteria they relate to; the app does not invent qualifications or guarantee selection. The student can review suggestions without publishing their resume. Resume retention and deletion behavior must be stated before launch (**To confirm**).

**Document administration**
- **Story:** As an authorized coordinator, I want to manage approved documents so student answers use current information.
- **Acceptance criteria:** An authorized admin can add a document with a title and approval/status information, update its metadata, publish it, and retire it. Retired or unpublished documents are excluded from student answers; the admin can identify current status.

**Company administration**
- **Story:** As an authorized coordinator, I want to maintain company criteria so eligibility checks reflect published requirements.
- **Acceptance criteria:** An authorized admin can add and edit a company and its structured criteria, and mark the criteria current or unavailable. Student results use the currently published criteria and indicate when criteria are missing or need confirmation.

## 5. Out of scope

- Applying to jobs, submitting resumes to employers, or making hiring decisions.
- Guarantees of eligibility, interview selection, or resume improvement.
- Integrations with university/student-information systems, job boards, or employer systems.
- Mobile apps, multi-campus rollout, and automated application tracking.
- General-purpose career coaching beyond placement-document Q&A and basic resume-to-criteria gap suggestions.

## 6. Risks and open questions

- **Student privacy:** Resumes and eligibility details may contain personal or sensitive information. Minimize collection, restrict admin access, use secure transport/storage, define retention and deletion, and avoid using student data for model training. Exact controls, consent, and applicable campus policy are **To confirm**.
- **Incorrect or stale guidance:** Bad source documents or criteria can mislead students. Require coordinator approval, show citations/updated dates, and provide a safe “not enough information” response.
- **Resume suggestion errors or bias:** Suggestions can be incomplete or unfair and must not be framed as decisions. Validate examples with students/coordinator; fairness review and policy are **To confirm**.
- **Unauthorized access:** Admin functions and student data need access controls. Admin identity/provisioning and authentication requirements are **To confirm**.
- **Eight-week delivery risk:** Document processing, answer quality, and privacy controls may take longer than expected. Limit the pilot to a small document set and a few companies; exact pilot size is **To confirm**.
- **Operational ownership:** Someone must approve and maintain content after launch. Coordinator responsibility and update cadence are **To confirm**.
