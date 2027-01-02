# Campus Placement Copilot — Day 2 Wireframes

Mobile-first: single-column screens, stacked cards, large tap targets, and a compact bottom navigation for signed-in students. Admin screens use the same responsive layout. Role assignment, self-registration policy, password-reset method, profile editing, and chat-history retention are **To confirm**. Screens not supported by a listed requirement are non-functional placeholders until confirmed; no employer decisions or application tracking are shown.

## Authentication

### Login
```text
+------------------------------+
| Campus Placement Copilot     |
| Email                        |
| [________________________]   |
| Password                     |
| [________________________]   |
| [ Log in ]                   |
| Register | Forgot password?  |
+------------------------------+
```
- **Elements/actions:** Email and password fields; submit credentials.
- **Access:** Signed-out visitors.
- **States:** Loading: submit disabled, “Signing in…”. Empty: blank fields with hints. Error: inline validation, invalid-credentials, rate-limit, or service message; preserve email. A successful registration shows a confirmation message here.
- **Destinations:** Log in → signed-in name/role placeholder for Day 10 (student/admin dashboards follow later). Register → register. Forgot password? → forgot password.

### Register
```text
+------------------------------+
| Create student account       |
| Name                         |
| [________________________]   |
| Email                        |
| [________________________]   |
| Password                     |
| [________________________]   |
| [ Registration not enabled ]|
| Back to login                |
+------------------------------+
```
- **Elements/actions:** Name, email, and password fields; creates a student account through the current registration API.
- **Access:** Signed-out visitors.
- **States:** Loading: submit disabled and “Creating account…”. Empty: blank fields with hints. Error: inline validation, duplicate-account, or service message.
- **Destinations:** Submit → login with a success message. Back to login → login.

### Forgot password
```text
+------------------------------+
| Reset password               |
| Enter account email          |
| [________________________]   |
| [ Reset flow not configured ]|
| Back to login                |
+------------------------------+
```
- **Elements/actions:** Proposed email field and reset request; reset mechanism is **To confirm** and is not active until approved.
- **Access:** Signed-out visitors.
- **States:** Loading: none until reset flow is approved. Empty: explain that password reset is not configured pending confirmation. Error: show service error if an approved reset flow is later enabled.
- **Destinations:** Reset flow not configured → no navigation. If reset is approved, submit → confirmation on this screen (**To confirm**). Back to login → login.

## Student

### Student dashboard
```text
+------------------------------+
| Campus Placement Copilot   ☰ |
| Hello, [Name]                 |
| Ask a placement question     |
| [________________________]   |
| [ Ask ]                       |
| Companies | Resume analysis  |
| Profile                 Logout|
+------------------------------+
```
- **Elements/actions:** Question field and Ask; student navigation to companies, resume analysis, and profile. Chat history is **To confirm** and is not shown on the dashboard.
- **Access:** Signed-in student.
- **States:** Loading: skeleton cards. Empty: “Ask your first question.” Error: retry message for dashboard data; question entry remains available.
- **Destinations:** Ask → chat with the submitted question. Companies → company list. Resume analysis → resume analysis. Profile → profile. Logout → login.

### Profile
```text
+------------------------------+
| Dashboard         Profile    |
| Name: [account name]         |
| Email: [account email]       |
| Branch            [Select ▼] |
| CGPA              [________] |
| Backlogs          [________] |
| Skills            [________] |
| [Skill tag] [Remove] [Add]   |
| [ Save profile ]             |
| Logout                       |
+------------------------------+
```
- **Elements/actions:** View read-only signed-in account identity; edit branch, CGPA, backlogs, and up to 20 unique skills; add/remove skills as tags and save the profile.
- **Access:** Signed-in student, own profile only.
- **States:** Loading: account/profile loading indicator. Empty: blank editable fields when no profile is saved. Saving: disabled save button and progress label. Success: saved confirmation. Error: explain load/save failure and allow retry; validation errors are shown beside fields. A 401 returns to login.
- **Destinations:** ← Dashboard → student dashboard. Logout → login.

### Company list
```text
+------------------------------+
| ← Dashboard      Companies  |
| [Company name]               |
| Criteria updated: [date]     |
| [ View details ]             |
| ...                          |
| Home | Chat | Resume | Profile|
+------------------------------+
```
- **Elements/actions:** Browse published companies and open a company. List only current/published criteria available for student checks.
- **Access:** Signed-in student.
- **States:** Loading: company-card skeletons. Empty: “No companies available.” Error: retry loading companies.
- **Destinations:** View details/company card → company detail. Home → student dashboard. Chat → new chat. Resume → resume analysis. Profile → profile.

### Company detail with eligibility result
```text
+------------------------------+
| ← Companies   [Company name] |
| Criteria source / updated    |
| Eligibility details          |
| Required detail [Enter value]|
| Other criteria [fields____]  |
| [ Check eligibility ]        |
| Result: [Met / Not met /     |
|          Unknown]            |
| Criteria and checked values  |
+------------------------------+
```
- **Elements/actions:** Company criteria and source/update date; only inputs required by the published criteria; check eligibility. Result is indicative, not an official decision.
- **Access:** Signed-in student.
- **States:** Loading: criteria skeleton. Empty: “Criteria unavailable; check back later.” Error: criteria/check error with retry. Before a check, no result; missing inputs are marked Unknown rather than inferred.
- **Destinations:** ← Companies → company list. Check eligibility → result displayed on this screen. Source reference → source details/link if available; otherwise non-interactive source label.

### Chat with sources
```text
+------------------------------+
| ← Chats          New chat    |
| You: [question]              |
| Answer (or cannot answer)    |
| Sources                      |
| [Document — section/page]    |
| [ Report unclear answer ]    |
| [Ask another question____]   |
| [ Send ]                     |
+------------------------------+
```
- **Elements/actions:** Conversation, grounded answer/refusal, source citations, report-missing-or-unclear action, question composer.
- **Access:** Signed-in student.
- **States:** Loading: “Finding approved sources…” and disabled composer while responding. Empty: prompt to ask a placement question. Error: explain response unavailable and allow retry; do not display an unsupported success-shaped answer. No supporting sources → clearly say the available approved documents do not answer.
- **Destinations:** ← Chats → chat history. New chat → blank chat. Citation → cited document section/page when available. Report unclear answer → confirmation on this screen. Send → answer appended to this conversation.

### Chat history — availability to confirm
```text
+------------------------------+
| ← Dashboard     Chat history|
| Chat history is not confirmed|
| in the approved requirements.|
| [ New chat ]                 |
| Home | Companies | Resume    |
+------------------------------+
```
- **Elements/actions:** Non-functional placeholder for conversation history; history storage/search is not in the approved requirements. New chat is available.
- **Access:** Signed-in student.
- **States:** Loading: none. Empty: explain history is not confirmed; offer New chat. Error: if the route fails, show retry/back message.
- **Destinations:** ← Dashboard/Home → student dashboard. New chat → blank chat. Companies → company list. Resume → resume analysis. History search/open controls are absent pending confirmation.

### Resume analysis
```text
+------------------------------+
| ← Dashboard   Resume analysis|
| Choose role/company          |
| [Select company/criteria ▼]  |
| Resume file                  |
| [ Choose file ]              |
| [ Analyze gaps ]             |
| Suggestions                  |
| • Evidence / gap / criterion |
+------------------------------+
```
- **Elements/actions:** Select a company/role criteria set, provide a resume, request analysis, review evidence-linked suggestions. No resume publication or employer submission.
- **Access:** Signed-in student; only own supplied resume.
- **States:** Loading: analysis progress; prevent duplicate submissions. Empty: instructions to select criteria and resume. Error: explain unsupported file/analysis failure and allow correction or retry. No detected gaps → say so without implying selection odds.
- **Destinations:** ← Dashboard → student dashboard. Select company/criteria → company list or criteria picker on this screen. Choose file → device file picker. Analyze gaps → suggestions on this screen. Citation/criterion reference → relevant company detail when available.

### Interview experiences — not in current scope
```text
+------------------------------+
| ← Dashboard   Experiences   |
| Not available in this pilot  |
| This feature is not in the   |
| approved requirements.       |
| [ Back to dashboard ]        |
+------------------------------+
```
- **Elements/actions:** Explanatory placeholder only; no experience browsing or submission controls.
- **Access:** Student route placeholder; no experience data.
- **States:** Loading: none. Empty: placeholder above. Error: if route fails, show retry/back message.
- **Destinations:** Back to dashboard/← Dashboard → student dashboard. No other links.

## Admin

### Admin dashboard
```text
+------------------------------+
| Placement Copilot Admin    ☰|
| Documents                    |
| [ Manage documents ]         |
| Companies                    |
| [ Manage companies ]         |
| Experiences                  |
| [ Approve experiences ]      |
| Logout                       |
+------------------------------+
```
- **Elements/actions:** Entry points to document and company management. Experiences link is a non-functional scope placeholder only.
- **Access:** Authorized admin/coordinator only.
- **States:** Loading: summary skeletons. Empty: explain no documents/companies yet and link to management. Error: retry dashboard data.
- **Destinations:** Manage documents → manage documents. Manage companies → manage companies. Approve experiences → approve experiences placeholder. Logout → login.

### Manage companies
```text
+------------------------------+
| ← Admin       Manage companies|
| [Company] [Current/Unavailable]|
| [ Edit ]                     |
| [ Add company ]              |
+------------------------------+
```
- **Elements/actions:** List companies and status; add a company, edit its structured criteria, and mark criteria current or unavailable.
- **Access:** Authorized admin/coordinator only.
- **States:** Loading: list skeleton. Empty: “No companies yet” with Add company. Error: retry; save errors preserve form input.
- **Destinations:** ← Admin → admin dashboard. Add company → company form on this screen. Edit → selected company/criteria form. Save → list with updated status. Cancel → manage companies list.

### Manage documents
```text
+------------------------------+
| ← Admin      Manage documents|
| [Title] [Draft/Published/    |
|         Retired] [ Edit ]    |
| [ Add document ]             |
+------------------------------+
```
- **Elements/actions:** List documents and approval status; add document title/file and approval/status metadata; edit metadata; publish or retire.
- **Access:** Authorized admin/coordinator only.
- **States:** Loading: document list skeleton. Empty: “No documents yet” with Add document. Error: retry; upload/save errors preserve metadata and explain failure.
- **Destinations:** ← Admin → admin dashboard. Add document → document form on this screen. Edit → selected document form. Publish/Retire → update status in list after confirmation. Cancel → manage documents list.

### Approve experiences — not in current scope
```text
+------------------------------+
| ← Admin     Approve experiences|
| Not available in this pilot  |
| Experience approval is not   |
| in the approved requirements.|
| [ Back to admin ]            |
+------------------------------+
```
- **Elements/actions:** Explanatory placeholder only; no queue, approval, or rejection actions.
- **Access:** Admin route placeholder; no experience records.
- **States:** Loading: none. Empty: placeholder above. Error: if route fails, show retry/back message.
- **Destinations:** Back to admin/← Admin → admin dashboard. No other links.

## Navigation

```mermaid
flowchart TD
    Login -->|Register| Register
    Login -->|Forgot password| Forgot[Forgot password]
    Register -.->|If enabled; To confirm| StudentDashboard[Student dashboard]
    Register -->|Back to login| Login
    Forgot -->|Back to login| Login
    Login -->|Student sign-in| StudentDashboard
    Login -->|Admin sign-in| AdminDashboard[Admin dashboard]

    StudentDashboard --> Profile
    StudentDashboard --> CompanyList[Company list]
    CompanyList --> CompanyDetail[Company detail and eligibility]
    StudentDashboard --> Chat[Chat with sources]
    Chat -.->|If history enabled; To confirm| ChatHistory[Chat history placeholder]
    ChatHistory -->|New chat| Chat
    StudentDashboard --> Resume[Resume analysis]
    StudentDashboard --> Experiences[Interview experiences placeholder]

    AdminDashboard --> ManageCompanies[Manage companies]
    AdminDashboard --> ManageDocuments[Manage documents]
    AdminDashboard --> ApproveExperiences[Approve experiences placeholder]

    StudentDashboard -->|Logout| Login
    Profile -->|Logout| Login
    AdminDashboard -->|Logout| Login
    ManageCompanies --> AdminDashboard
    ManageDocuments --> AdminDashboard
    Experiences --> StudentDashboard
    ApproveExperiences --> AdminDashboard
```
