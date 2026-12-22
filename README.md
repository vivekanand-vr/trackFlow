# TrackFlow

**TrackFlow** is a job application tracker that runs entirely in your browser. Add the roles you've applied for, follow each one through its hiring stages, see which applications need a follow-up, and draft recruiter emails. There are no accounts and no server: your data stays on your device.

<img width="1915" height="1030" alt="image" src="https://github.com/user-attachments/assets/4134e64d-c581-4072-8b4e-55b7497bedcc" />


## Features

### Tracking applications
* **Add, edit and delete applications**: Record the company, position, CTC, location, status, date applied, job posting link, key skills, recruiter details and notes. You're asked to confirm before anything is deleted.
* **Optional details**: Leave the CTC empty if it isn't listed. Saved jobs don't need an applied date; it's filled in when you move them to another status.
* **Statuses**: Saved (not applied yet), Applied, Pending, Scheduled, Interviewing, Offered, Rejected and Withdrawn. Each has its own colour, used everywhere in the app.
* **Hiring stages**: Add up to six stages per application (aptitude test, online assessment, assignment, interview, managerial interview, HR round), each with a status, a date and an optional time. A timeline shows your progress, for example "2/6 stages".

### Add to calendar
Put interviews and other hiring stages on your calendar, from a computer or a phone.

* **Three options for every event**:
  * **Google**: opens Google Calendar, or the Google Calendar app on a phone.
  * **Outlook**: opens Outlook on the web (Outlook.com / Microsoft 365).
  * **Apple / .ics**: downloads a calendar file for Apple Calendar on Mac and iPhone, Outlook desktop, or most Android calendar apps.
* **Timed or all-day**: A stage with a time becomes a 1-hour event with a reminder 30 minutes before. A stage without a time becomes an all-day event.
* **Where to find it**:
  * The 📅 button on any table row or card opens **Add to calendar** for that application. Upcoming stages are listed first, past stages are tucked behind a toggle, and a follow-up reminder is included for applications still waiting on the company. **All upcoming (.ics)** adds every upcoming stage and the follow-up reminder in one file.
  * A purple **Next** badge (for example "Interview · 10 Dec, 14:30") marks the next stage still to come. Click it to open Add to calendar. On the board, the badge is how you reach it.
  * Upcoming stages in the hiring-stages timeline have their own calendar buttons.
* Events include the role, company, stage number, job posting link and recruiter details.

### Table and Kanban board
* **Table view**: Every application in one table, with status badges and a link to the job posting.
* **Board view**: One column per status. Drag a card to another column to change its status, or use the card's **Move to** menu on phones and with a keyboard.
* The app remembers which view you used last.

### Search, filters and sorting
* **Search** by company, position, skill, location, recruiter or notes. Search sits in the same row as the filter buttons.
* **Filter by status**, and **sort** by newest, oldest, or CTC (high to low or low to high). Sorting only changes the display; your saved data keeps its order.
* **No results**: The board keeps its columns and shows them empty. The table keeps its headers and shows a "No matching applications" message with a link to clear the search and filters.

### Follow-up reminders
* An application is flagged **Follow up · Nd** when it's waiting on the company (Applied, Pending, Scheduled, Interviewing or no status) and nothing has happened for 7+ days. "Something happening" means you applied, a hiring stage took place, its status or stages changed, or you marked an email as sent. Other edits, like fixing a note, don't reset it.
* A hiring stage with a future date counts as activity, so an application with an interview next week isn't flagged.
* The **Follow-ups** button shows only the flagged applications. The summary strip shows how many are due.

### Email drafter
Write recruiter emails and referral requests you can copy and send yourself. Open it from the header for a blank draft, or from the ✉ icon on any application to pre-fill the company, position, job link and recruiter.

* **Who it's for**: a **Recruiter** toggle and a **Referral** toggle.
  * **Recruiter**: emails to the recruiter or hiring manager.
  * **Referral**: emails asking someone who works at the company to refer you. Add their name and email, an optional line about how you know them (it becomes the opening sentence), and an optional job ID for the referral form. Referral contacts are kept separate, so a job's recruiter is never used in a referral email.
* **Two kinds of email**, for either recipient:
  * **Application**: the first email. For a recruiter it's a cold application; for a referral it's the referral request.
  * **Follow-up**: a short check-in. For a recruiter it mentions when you applied; for a referral it's a gentle nudge about your earlier request. It opens by default for applications that are due a follow-up.
* **Pitch profile dropdown**: Pick which of your pitch profiles (see [Email profile](#email-profile)) the email is written from. When opened from an application, the drafter picks the profile whose keywords best match the position and key skills.
* **Inputs**: position, company, job link, recruiter name and email, notice period and experience. The last two are saved to your details.
* **Edit before sending**: The subject and body can be edited by hand. **Reset** brings back the generated text.
* **Sending**: Copy the subject, body or whole email, or open a pre-filled draft in **Gmail** or your **mail app**.
* **Resume**: The chosen profile's resume is shown with the draft. Gmail and mail app links can't carry attachments, so those buttons also download the resume for you to add. To send it already attached, use **Share** (phones and supported browsers; you add the recipient) or **Email file (.eml)**, a draft for Outlook and other desktop mail apps. Follow-ups don't include a resume.
* **Mark as sent**: TrackFlow can't see what you send, so mark it yourself. The application then lists the email with its date, recipient, profile and resume, and its follow-up reminder is reset.
* **Placeholder check**: If an email still contains **[bracketed]** placeholder text, the drafter warns you before you send it.

### Email profile
Everything personal in the emails comes from your profile, so anyone can use TrackFlow without touching the code. Open it with **Profile** in the header, or from the drafter. Until a profile is set up, the drafter shows a short two-step guide.

* **Your details**: name, phone, experience, notice period, portfolio, LinkedIn and GitHub. Used in every email's introduction and signature.
* **Pitch profiles**: one per kind of role you apply for, for example "Backend" and "Frontend". Each has:
  * a **name**, a **default job title** and a **subject tag** (e.g. "Java & Node.js", which reads "3+ years Java & Node.js" in the subject)
  * an **introduction**, where `{experience}` is replaced with your experience
  * up to five **highlights** (referral emails use the first three)
  * a one-line **follow-up summary**
  * **keywords** used to pick the profile automatically for a job
  * a **resume** (PDF or Word, up to 5 MB)
* **Templates**: Start a new profile from **Blank**, **Backend**, **Frontend** or **Full Stack**. Templates use **[bracketed]** placeholders, and you're warned until they're all replaced.
* **Live preview**: See the application and follow-up email for a sample job while you edit.
* **Duplicate, delete, import and export**: Share or back up profiles as a `.json` file. Profiles are also included in the main **Export**. Both files contain your resumes and contact details, so check before sharing them.

The email wording itself (greetings, structure, sign-off) lives in [`emailTemplates.js`](trackFlow/src/utils/emailTemplates.js) and is the same for everyone.

### Insights
* **Summary strip**: Total applications, active applications, interviews, offers and follow-ups due.
* **Insights charts**: A donut chart of applications by status and a bar chart of CTC ranges in LPA. The charts load only when you open them, to keep the app fast.

### Your data
* **Saved automatically** in the browser's local storage. Resumes are kept in the browser's IndexedDB. If saving fails, for example because storage is full, a warning stays on screen until it works again, with a button to export your data.
* **Several tabs**: Changes made in one tab show up in the others, and tabs don't overwrite each other's changes.
* **Export** your applications, your details, your pitch profiles and their resumes to one dated `.json` file. **Import** a file back in and choose to **Merge** (keep what you have and update anything with the same ID; your details are only filled in if they're empty) or **Replace** everything. Import also accepts profiles-only files. Invalid files show an error message and change nothing.
* **Backup reminder**: If you haven't exported in 7+ days, the app reminds you when it opens. The footer always shows when you last exported.
* **Older data still works**: Exports from earlier versions are converted automatically. Recruiter details stored as one combined field are split into name and contact, and the retired **Paused** status becomes **Pending**.

### Design
* A clean black-and-white interface, with colour used only for status, follow-ups and alerts.
* **Works on phones**: Applications show as cards, popups open as sheets from the bottom of the screen, the board scrolls sideways one column at a time, and the toolbar fits on a small screen.
* Built from a small set of shared components (button, popup, dropdown, select, toggle, status badge, form field) in [`src/components/design`](trackFlow/src/components/design), so every screen looks the same.

## Tech stack

* [React 18](https://react.dev/) with [Vite](https://vitejs.dev/)
* [Tailwind CSS](https://tailwindcss.com/) with the Inter font
* [Recharts](https://recharts.org/) for charts and [React Icons](https://react-icons.github.io/react-icons/) for icons
* The browser's local storage and IndexedDB for saving data (no backend)

## Project structure

```
trackFlow/src
├── Dashboard.jsx             # Main page: header, summary, toolbar, views, popups
├── components
│   ├── design/               # Shared components (Button, Modal, Dropdown, Select, …)
│   ├── modals/               # Email drafter, calendar, confirm, notes and backup-reminder popups
│   ├── profile/              # Email profile: your details, pitch profile editor, shared state
│   ├── actionButtons/        # Import / export footer
│   ├── JobList.jsx           # Table view (cards on small screens)
│   ├── JobBoard.jsx          # Kanban board view
│   ├── JobCard.jsx           # Application card, follow-up badge, row actions
│   ├── JobForm.jsx           # Add / edit application form
│   ├── HiringStages.jsx      # Stage editor and timeline
│   └── Charts.jsx            # Insights charts (loaded on demand)
└── utils
    ├── jobs.js               # Statuses, data conversion, import checks, follow-up rules, export
    ├── calendar.js           # Calendar events, Google / Outlook links and .ics export
    ├── emailTemplates.js     # Email wording for recruiter and referral emails
    ├── profiles.js           # Your details and pitch profiles: storage, templates, matching
    ├── profilesContext.js    # useProfiles() hook
    ├── storage.js            # Saves to local storage, keeps tabs in sync, reports failed saves
    ├── resumes.js            # Resume files: checks, IndexedDB storage, export / import
    ├── emailFile.js          # .eml drafts with the resume attached
    └── Functions.js          # Sorting helpers
```

## Installation

To run **TrackFlow** locally:

1. Clone the repository. The app lives in the inner `trackFlow` folder:

```
git clone https://github.com/vivekanand-vr/trackFlow.git
cd trackFlow/trackFlow
```

2. Install the dependencies:

```
npm install
```

3. Start the development server:

```
npm run dev
```

4. Open your browser at:

```
http://localhost:5173
```

Other scripts: `npm run build` creates a production build, `npm run preview` serves that build, and `npm run lint` runs ESLint.

## Contribution Guidelines

Contributions are welcome! If you'd like to contribute to **TrackFlow**, follow these steps:

1. Fork the repository.
2. Create a new branch for your feature or bug fix:

```
git checkout -b feature/your-feature-name
```

3. Make your changes, run `npm run lint`, and commit them with a descriptive message.
4. Push to your forked repository:

```
git push origin feature/your-feature-name
```

5. Open a pull request, and your changes will be reviewed.

## Tests

```
npm test
```

Runs the unit tests for import and export, follow-up rules, saving, resumes and email files.
