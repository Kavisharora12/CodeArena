# CodeArena — Project File Structure & Architecture Guide

This document provides a complete directory breakdown of the **CodeArena** codebase. It explains the responsibility and functionality of every major folder and file in the application, highlighting its **AWS-native architecture** (Amazon EC2, Amazon RDS PostgreSQL, Amazon Cognito, Docker, and Nginx).

---

## High-Level Directory Overview

```
Leetcode-Clone-main/
├── .github/                      # CI/CD workflows and repository templates
├── docs/                         # Architecture, AWS guides, project reports & slides
├── emails/                       # React Email notification templates
├── journals/                     # Team member individual progress logs
├── nginx/                        # Nginx reverse proxy & SSL production configuration
├── prisma/                       # PostgreSQL database schema & migrations (AWS RDS)
├── project-proposal/             # Original academic project specification
├── public/                       # Static images, icons, and SVG assets
├── src/                          # Next.js 15 application source code
│   ├── app/                      # App Router: layouts, pages, and REST API endpoints
│   ├── components/               # React UI components & problem workspace widgets
│   ├── context/                  # Client-side React context providers (Auth)
│   ├── helpers/                  # Helper utilities (email dispatch, date formatting)
│   ├── lib/                      # Core backend services, AWS clients, Prisma, code runners
│   ├── models/                   # Type definitions & data interfaces
│   ├── schemas/                  # Zod validation schemas for forms and API requests
│   ├── types/                    # Shared TypeScript interfaces & API response contracts
│   └── middleware.ts             # Edge route protection & auth redirection middleware
├── .dockerignore                 # Exclusions for Docker image builds
├── .env                          # Local development environment secrets (AWS RDS & Cognito)
├── .env.example                  # Template of required environment variables
├── .env.production               # Production secrets for Docker deployment
├── .env.production.example       # Template of production environment variables
├── .gitignore                    # Git file exclusions (secrets, builds, node_modules)
├── DEPLOY_EC2.md                 # Step-by-step AWS EC2 production deployment guide
├── docker-compose.yml            # Container orchestration for EC2 production
├── Dockerfile                    # Multi-stage production container build definition
├── FILE_STRUCTURE.md             # Complete project file structure & explanation (This file)
├── next.config.ts                # Next.js framework configuration (standalone build)
├── package.json                  # NPM dependencies, scripts, and build metadata
├── postcss.config.mjs            # PostCSS configuration for Tailwind CSS
├── README.md                     # Main repository introduction and setup guide
├── setup-ssl.sh                  # Automation script for Let's Encrypt SSL on EC2
└── tsconfig.json                 # TypeScript compiler configuration
```

---

## 1. Root Configuration & Deployment Files

| File / Folder | Description |
| :--- | :--- |
| **`Dockerfile`** | Multi-stage Docker configuration that builds the Next.js application in `standalone` mode on Node.js 24 Alpine/Debian, minimizing image footprint and securing runtime under a non-root `node` user. |
| **`docker-compose.yml`** | Defines the production container service (`app`), mounting `.env.production`, mapping port 3000 to localhost, and setting restart and log rotation policies. |
| **`DEPLOY_EC2.md`** | Comprehensive deployment manual covering Ubuntu EC2 setup, Security Groups, Docker installation, environment variable wiring, and Nginx proxying. |
| **`setup-ssl.sh`** | Shell script automating Certbot / Let's Encrypt SSL certificate provisioning and auto-renewal on the EC2 host. |
| **`next.config.ts`** | Next.js configuration enabling `output: "standalone"` for self-contained Docker packaging, React strict mode, and Monaco editor support. |
| **`package.json`** | Manages application dependencies (Prisma, AWS SDK, Next.js 15, React 19, Tailwind CSS, Monaco Editor, Lucide icons, Zod) and npm scripts (`dev`, `build`, `start`, `lint`). |
| **`tsconfig.json`** | Configures TypeScript compilation, path aliases (`@/*` pointing to `./src/*`), strict mode, and JSX transformation. |
| **`.gitignore`** | Safeguards private credentials (`.env*`, `*.pem`, `*.key`), compilation outputs (`.next/`, `dist/`), and dependencies from Git tracking. |
| **`.dockerignore`** | Prevents local cache files, Git metadata, documentation, and local credentials from polluting the Docker build context. |
| **`.env*`** | Holds credentials for AWS RDS PostgreSQL (`DATABASE_URL`), Amazon Cognito User Pool & App Client IDs, Resend API key, and Gemini AI key. |

---

## 2. Infrastructure & Database

### `nginx/`
- **`kavisharora.in.conf`**: Nginx server configuration for the production domain. Proxies incoming HTTPS traffic on ports 80/443 to the internal Next.js container (`http://127.0.0.1:3000`), configures HTTP/1.1 WebSocket upgrades, sets security headers (HSTS, X-Frame-Options), and directs Certbot ACME challenge verification.

### `prisma/`
- **`schema.prisma`**: The single source of truth for the **Amazon RDS PostgreSQL** database schema. Defines models and relational constraints:
  - `User`: User profile, username, email, Cognito `uid`, role (`admin`, `teacher`, `student`), and solve count.
  - `Problem`: Problem statements, difficulty (`EASY`, `MEDIUM`, `HARD`), test cases, code stubs, constraints, and hints.
  - `Submission`: Code submissions, verdict (`ACCEPTED`, `WRONG_ANSWER`, `TIME_LIMIT_EXCEEDED`, `COMPILATION_ERROR`), execution time, memory usage, and language.
  - `Contest` & `ContestParticipant`: Timed contests, visibility (`PUBLIC`, `PRIVATE`), access codes, participant registrations, and scoring.
  - `Discussion` & `DiscussionComment`: Community forum threads, nested replies, upvotes, and markdown posts.
  - `Solution`: Community and official editorial problem solutions.
  - `ActivityStreak`: Heatmap tracking user daily problem-solving streaks.
  - `Notification`: In-app alerts for contest announcements, discussion replies, and achievements.

---

## 3. Documentation (`docs/`) & Academic Records

- **`docs/AWS_SERVICES_AND_PROJECT_OVERVIEW.md`**: Architectural specification detailing how AWS services (EC2, RDS PostgreSQL, Cognito, Route 53, ACM) interact to deliver high availability and scalability.
- **`docs/CLOUD_EVAL_DATABASE_GUIDE.md`**: Deep dive comparing the previous NoSQL model with the relational PostgreSQL schema on AWS RDS, latency benchmarks, and disaster recovery policies.
- **`docs/SYSTEM_ARCHITECTURE.md`**: System diagrams showing data flow from client requests through Nginx, Dockerized Next.js, Cognito authentication tokens, and RDS connection pools.
- **`docs/PROJECT_REPORT.md`**: Complete academic capstone report including problem formulation, methodology, database modeling, security audits, and evaluation.
- **`docs/FINAL_PRESENTATION.md`**: Slide-by-slide defense deck for project presentations and viva examinations.
- **`project-proposal/proposal.md`**: Initial project proposal outlining feature goals, target milestones, and tech stack choices.
- **`journals/`**: Weekly development logs for each contributing team member documenting their assigned modules and deliverables.

---

## 4. Email Templates (`emails/`)

Built with `@react-email/components` and dispatched through the Resend API:
- **`VerificationEmail.tsx`**: Clean, responsive email template delivering account verification OTP codes during registration.
- **`ForgetPasswordEmail.tsx`**: Password reset template delivering recovery verification codes.

---

## 5. Application Source Code (`src/`)

### A. Next.js Routing (`src/app/`)

#### Client-Facing Route Groups
- **`src/app/page.tsx`**: Landing page highlighting platform stats, features, problem categories, and quick start links.
- **`src/app/layout.tsx`**: Master root layout injecting fonts, theme provider (Dark/Light mode), auth context, and toast notifications (`Sonner`).
- **`src/app/globals.css`**: Tailwind CSS v4 design tokens, custom scrollbars, animations, and typography rules.

#### Authentication (`src/app/(auth)/`)
- **`layout.tsx`**: Centered card layout for authentication views.
- **`sign-in/page.tsx`**: User login page integrating with Amazon Cognito to authenticate credentials and issue secure session cookies.
- **`sign-up/page.tsx`**: Registration form validating email, username, and password requirements, creating users in Cognito.
- **`verify/[userId]/page.tsx`**: 6-digit OTP verification screen confirming user email addresses.
- **`forget-password/page.tsx`**: Two-stage password recovery form (request code -> enter code & set new password).

#### Core Platform (`src/app/(app)/`)
- **`layout.tsx`**: Application layout wrapping internal pages with the navigation bar, streak tracker, and user profile drawer.
- **`problems/page.tsx`**: Problem catalogue featuring tag filtering, difficulty badges, search bar, and solve status indicators.
- **`problem/[problemId]/page.tsx`**: Interactive coding workspace featuring:
  - Resizable split-pane layout (`react-resizable-panels`).
  - Problem description, constraints, and example cases.
  - Embedded Monaco Code Editor with syntax highlighting, language switching, and keybindings.
  - Integrated testcase console for custom inputs.
  - Submissions tab with pass/fail breakdown and AI Assistant tab.
- **`add-problem/page.tsx`**: Admin portal to author new coding problems, define hidden test cases, boilerplates, and tags.
- **`update-problem/[problemId]/page.tsx`**: Admin editor for updating existing problem statements and test suites.
- **`contests/page.tsx`**: Contest lobby displaying active, upcoming, and past programming contests.
- **`contest/[contestId]/page.tsx`**: Timed contest arena with live countdown timers, problem sets, and dynamic leaderboards.
- **`all-submissions/page.tsx`**: Real-time log of recent code submissions across the platform.
- **`submission/[submissionId]/page.tsx`**: Detailed inspection view showing code diff, runtime (ms), memory (MB), and test results.
- **`discussions/page.tsx`**: Community forum overview with category filtering (general, interview prep, problem help).
- **`discussion/[discussionId]/page.tsx`**: Thread detail with upvoting, author badges, and nested comment replies.
- **`solutions/page.tsx`**: Curated repository of community solutions and explanations.
- **`solution/[solutionId]/page.tsx`**: Individual editorial view with markdown formatting and complexity analysis.
- **`add-solution/page.tsx`**: Solution authoring form with markdown preview.
- **`profile/page.tsx`**: User dashboard with activity streak calendar, difficulty solve distribution, and recent submissions.
- **`notifications/page.tsx`**: User notification feed for contest updates, comments, and system announcements.

---

### B. REST API Endpoints (`src/app/api/`)

#### Authentication API (`api/auth/`)
- **`session/route.ts`**: Verifies Cognito JWTs, sets HTTP-only `__codearena_session` cookies, and syncs user state into PostgreSQL.
- **`sign-up/route.ts`**: Creates users in the Amazon Cognito User Pool and inserts a corresponding record into RDS.
- **`verify-code/route.ts`**: Submits the confirmation OTP to Cognito to mark user emails as verified.
- **`forget-password/route.ts`**: Handles Cognito password reset initiation and confirmation.

#### Code Execution API (`api/code/`)
- **`run-code/route.ts`**: Executes user code against sample test cases in an isolated Node.js VM context with timeout and memory limits.
- **`submit-code/route.ts`**: Evaluates submitted code against all hidden test cases, records verdicts in RDS, updates user solve statistics, and triggers streak updates.
- **`get-submission/route.ts`**: Fetches the status and metrics of a single submission.
- **`fetch-submission/route.ts`**: Returns full submission details including source code for authorized users.
- **`get-user-allsubmissions/route.ts`**: Returns paginated submission history for the authenticated user.
- **`chat-output/route.ts`**: Integrates with Google Gemini API to explain compilation errors, suggest optimizations, and hint at solutions without giving away answers.

#### Problems & Contests API (`api/problem/`, `api/contests/`)
- **`problem/all-problems/route.ts`**: Queries RDS for filtered and paginated problem lists.
- **`problem/get-problem/route.ts`**: Fetches problem details, constraints, and starter code stubs.
- **`problem/add-problem/route.ts`**: Protected endpoint allowing administrators to create new challenges.
- **`problem/update-problem/route.ts`**: Allows administrators to modify problem attributes and test cases.
- **`problem/get-submitted-code/route.ts`**: Retrieves the user's latest saved code for a problem.
- **`problem/[problemId]/discussions/`**: CRUD endpoints for problem-specific discussions, comments, and votes.
- **`contests/route.ts`**: Lists upcoming contests or allows administrators to schedule new ones.
- **`contests/[contestId]/route.ts`**: Retrieves contest details and registered participants.
- **`contests/[contestId]/join/route.ts`**: Validates registration access codes and enrolls participants.
- **`contests/[contestId]/leaderboard/route.ts`**: Computes live contest standings based on score and time penalties.

#### User & Community API (`api/user/`, `api/solution/`, `api/notifications/`)
- **`user/get-user/route.ts`**: Fetches profile data, rankings, and problem statistics.
- **`user/update-user/route.ts`**: Updates profile information, biography, and avatar.
- **`user/streak/route.ts`**: Returns user daily submission activity for the heatmap calendar.
- **`solution/`**: Endpoints to list, view, and publish community problem solutions.
- **`notifications/route.ts`**: Fetches unread notifications and marks them as read.

---

### C. Libraries & Core Services (`src/lib/`)

- **`cognito.ts`**: AWS Cognito integration layer handling `SignUp`, `InitiateAuth`, `ConfirmSignUp`, `ForgotPassword`, and cryptographic JWT verification using public JWKS.
- **`prisma.ts`**: Singleton Prisma Client instance managing database connection pools to **Amazon RDS PostgreSQL**.
- **`firebaseSession.ts` & `firebaseSessionCookie.ts`**: Session management utility reading Cognito tokens from request cookies or `Authorization: Bearer` headers, checking role permissions (`isFirebaseAdmin`, `isContestManager`).
- **`javascriptRunner.ts`**: Safe JavaScript execution sandbox with execution timeouts (e.g., 2000ms), memory limits, and output capturing.
- **`codeGrading.ts`**: Test case evaluation engine comparing program outputs against expected outputs, detecting runtime errors, and calculating execution metrics.
- **`contestScoring.ts`**: Penalty-based scoring algorithms for competitive programming contests.
- **`contestAuthorization.ts` & `contestAccessCode.ts`**: Security guards for private contest access verification.
- **`executionGuard.ts`**: In-memory rate limiter protecting code execution endpoints against abuse.
- **`activityStreak.ts`**: Streak calculation algorithm tracking consecutive active days and milestone streaks.
- **`geminiChat.ts`**: Configures the Gemini AI model with prompt engineering rules tailored for DSA tutoring.
- **`resend.ts`**: Resend API client for transactional email delivery.
- **`utils.ts`**: Tailwind class merging helper (`cn` using `clsx` and `tailwind-merge`).

---

### D. UI Components (`src/components/`)

#### Problem Workspace
- **`CodeEditor.tsx`**: Monaco Editor wrapper supporting automatic theme switching, tab size settings, and font resizing.
- **`EditorHeader.tsx`**: Editor toolbar for selecting programming language, resetting boilerplate, and toggling fullscreen.
- **`Console.tsx`**: Tabbed terminal showing execution outputs, stdout, runtime, memory, and error stacks.
- **`DescriptionTab.tsx`**: Formatted problem statement with examples, constraints, hints, and company tags.
- **`TestCaseTab.tsx`**: UI to inspect provided test cases and add custom test inputs.
- **`SubmissionTab.tsx`**: Breakdown of all submissions for the current problem with verdict details.
- **`SolutionsTab.tsx`**: Community solutions tab allowing code comparisons.
- **`AIChatTab.tsx`**: Embedded AI coding assistant for interactive hints and code explanations.

#### Platform Navigation & Analytics
- **`Header.tsx`**: Global top navigation bar featuring active routes, contest status, and user avatar.
- **`NavLinks.tsx` & `NavDropdown.tsx`**: Responsive navigation items and dropdown menus.
- **`ActivityStreak.tsx`**: Flame icon indicator displaying current active solve streaks.
- **`SubmissionCalendar.tsx`**: GitHub-style activity contribution graph displaying daily solves over the past year.
- **`CircularProgress.tsx`**: Graphical solve ratio breakdown by difficulty (Easy, Medium, Hard).
- **`Stopwatch.tsx`**: Floating practice timer for timed problem solving.
- **`ThemeToggle.tsx`**: Dark/Light mode theme switcher.

#### Reusable UI Primitives (`src/components/ui/`)
Built with Radix UI and styled with Tailwind CSS:
- `button.tsx`, `input.tsx`, `dialog.tsx`, `dropdown-menu.tsx`, `tooltip.tsx`, `scroll-area.tsx`, `resizable.tsx`, `sheet.tsx`, `sonner.tsx`.

---

### E. Validation Schemas (`src/schemas/`)

Zod validation schemas guaranteeing request integrity on both client and server:
- **`signInSchema.ts` / `signUpSchema.ts`**: Form validation for authentication inputs.
- **`verifyCodeSchema.ts` / `forgetPasswordSchema.ts`**: Schema for OTP and password reset requests.
- **`createProblemSchema.ts`**: Validates problem creation payload (title, description, testcases).
- **`codeExecutionSchema.ts` / `codeSubmissionSchema.ts`**: Validates code size, language, and custom inputs.
- **`contestSchema.ts`**: Validates contest creation, start/end dates, and participant rules.
- **`discussionSchema.ts` / `solutionSchema.ts`**: Validates user markdown posts, replies, and titles.
- **`updateUserSchema.ts`**: Validates profile update payloads.

---

### F. Middleware (`src/middleware.ts`)

- **`middleware.ts`**: Next.js Edge Middleware that runs before requests complete:
  - Validates presence of the session cookie (`__codearena_session`).
  - Redirects unauthenticated users trying to access protected routes (`/dashboard`, `/profile`, `/add-problem`, `/submission`) to `/sign-in`.
  - Redirects already logged-in users away from auth pages (`/sign-in`, `/sign-up`) to `/problems`.

---

## Architecture Summary

```
                      [ User Browser ]
                             │
                      (HTTPS / Port 443)
                             │
                      [ AWS EC2 Host ]
                             │
                    [ Nginx Reverse Proxy ]
                             │
                     (HTTP / Port 3000)
                             │
           [ Docker Container : Next.js 15 App ]
             ├── Edge Middleware (Session Check)
             ├── Server Components & React 19 UI
             └── App Router API Endpoints
                    │                │
           (Cognito Tokens)     (Prisma ORM)
                    │                │
                    ▼                ▼
           [ Amazon Cognito ]  [ Amazon RDS ]
              (User Auth)     (PostgreSQL DB)
```
