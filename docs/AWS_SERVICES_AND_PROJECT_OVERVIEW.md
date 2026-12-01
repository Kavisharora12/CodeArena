# CodeArena: Project Overview & AWS Cloud Architecture

---

## 1. Project Overview

### 1.1 What is CodeArena?
**CodeArena** is a full-stack, cloud-native competitive programming and algorithmic practice platform (inspired by **LeetCode** and modernized with the high-tech.

It provides students, software engineers, and candidates with:
- An interactive, in-browser algorithmic problem-solving workspace.
- Real-time code compilation and test case execution.
- Curated DSA preparation sheets (Blind 75, Top Interview 150, Dynamic Programming).
- Global user profiles, daily streak counters, and submission histories.
- Algorithmic discussion forums, code solutions, and live contests.

### 1.2 Live Production Deployment
- **Primary Domain**: [https://kavisharora.in](https://kavisharora.in)
- **Secondary Domain**: [https://www.kavisharora.in](https://www.kavisharora.in)
- **AWS Region**: Asia Pacific (Sydney) `ap-southeast-2`
- **Security / SSL**: TLS 1.3 Let's Encrypt SSL with automated renewal
- **Tech Stack**: Next.js 15 (App Router, Turbopack, React 19), TypeScript, Tailwind CSS, Prisma ORM, Docker, Nginx, PostgreSQL, Amazon Web Services (AWS).

---

## 2. Cloud Architecture Diagram

```mermaid
flowchart TD
    subgraph Clients ["End Users & Developers"]
        USER["Browser Client (Desktop / Mobile)"]
        ADMIN["Developer / CI/CD (GitHub Actions)"]
    end

    subgraph AWS_Cloud ["AWS Cloud Infrastructure (Region: ap-southeast-2 Sydney)"]
        subgraph Ingress ["Edge & Networking"]
            DNS["Public DNS (kavisharora.in / www.kavisharora.in)"]
        end

        subgraph Compute_Host ["AWS EC2 Host (Ubuntu 24.04 LTS — 3.25.170.14)"]
            NGINX["Nginx Reverse Proxy<br/>- Ports 80 & 443 (TLS 1.3 Let's Encrypt)<br/>- Auto HTTP -> HTTPS 301 Redirect<br/>- Forwards traffic to :3000"]
            
            subgraph Docker_Engine ["Docker Container Runtime"]
                APP["CodeArena Next.js 15 Standalone Server<br/>(Container: codearena-app-1 :3000)<br/>- Server Actions & App Router<br/>- Sandboxed In-Browser Code Runner<br/>- Prisma ORM Engine"]
            end

            SWAP["Linux Swapfile (4 GB)<br/>- Memory stabilization & OOM prevention"]
            CW_AGENT["Amazon CloudWatch Agent<br/>- System daemon monitoring host & logs"]
        end

        subgraph Identity_Auth ["Identity & Authentication Layer"]
            COGNITO["Amazon Cognito User Pool<br/>(Pool: ap-southeast-2_hv3G4tA9k)<br/>- App Client: hci7racilqjkjajobls80ujmi<br/>- User directory & hashed credentials<br/>- Email verification codes & password resets<br/>- RS256 JWT Token issuer & JWKS endpoint"]
            
            IAM["AWS IAM (Identity & Access Management)<br/>- Instance Role: CodeArenaAuroraEC2Role<br/>- Custom Policy: CodeArenaProductionPolicy<br/>- Developer User: codearena-developer"]
        end

        subgraph Database_Tier ["Relational Persistence Layer"]
            RDS["Amazon RDS PostgreSQL (codearena-db)<br/>- Endpoint: codearena-db.czc2suoc6g7v...<br/>- Port 5432 (Isolated in Private VPC)<br/>- 12 Relational Tables (ACID Compliant)<br/>- Prisma ORM Connection Pooling"]
        end

        subgraph Observability_Tier ["Monitoring & Telemetry Layer"]
            CW_LOGS["Amazon CloudWatch Log Groups<br/>- /codearena/docker/app (Next.js & compiler logs)<br/>- /codearena/nginx/access (HTTP traffic)<br/>- /codearena/nginx/error (Gateway errors)<br/>- /codearena/system (Syslog)"]
            
            CW_METRICS["CloudWatch Metrics (Namespace: CodeArena/EC2)<br/>- RAM (mem_used_percent)<br/>- Swap (swap_used_percent)<br/>- Disk (disk_used_percent)<br/>- CPU & Active TCP connections"]
            
            CW_ALARM["CloudWatch Alarms & SNS<br/>- High Memory Alert (RAM >= 85%)<br/>- Email dispatch via Amazon SNS"]
            
            CW_DASH["CloudWatch Executive Dashboard<br/>(CodeArena-Production)"]
        end
    end

    subgraph External_Services ["External Services"]
        RESEND["Resend Email API (Transaction Verification)"]
        GEMINI["Google Gemini API (AI Problem Hints)"]
    end

    %% Ingress flow
    USER -->|HTTPS 443| DNS
    DNS --> NGINX
    NGINX -->|HTTP Proxy :3000| APP
    ADMIN -->|AWS CLI / Access Keys| IAM

    %% Application Service Connections
    APP -->|Sign-up / Sign-in / Verify JWT| COGNITO
    APP -->|Prisma Connection Pooling :5432| RDS
    APP -->|Send Welcome & Reset Emails| RESEND
    APP -->|AI Hint Generation| GEMINI

    %% CloudWatch & Host connections
    CW_AGENT -->|Assumes Instance Role| IAM
    CW_AGENT -->|Stream Docker JSON & Nginx logs| CW_LOGS
    CW_AGENT -->|Push Host RAM/Swap/Disk/CPU| CW_METRICS
    CW_METRICS --> CW_ALARM
    CW_METRICS --> CW_DASH
    CW_LOGS --> CW_DASH
```

---

## 3. Deep-Dive: AWS Services Used in CodeArena

---

### Service 1: AWS EC2 (Elastic Compute Cloud)

#### What is it?
Amazon EC2 provides scalable, resizable virtual compute capacity in the cloud. It acts as the backbone server running the CodeArena application.

#### How CodeArena Uses EC2:
* **Instance ID**: `i-053434e1823786427`
* **Region**: `ap-southeast-2` (Sydney, Australia)
* **Public IP**: `3.25.170.14`
* **Operating System**: Ubuntu 24.04 LTS
* **Virtualization & Runtime**:
  - **Docker & Docker Compose**: The Next.js 15 application is packaged into an isolated multi-stage container (`codearena-app-1`) running on internal port `3000`.
  - **Linux Swap Space (4 GB)**: Configured a dedicated `/swapfile` to ensure zero Out-Of-Memory (OOM) crashes during concurrent code runs and builds on a lightweight virtual machine.
  - **Nginx Web Server**: Configured as a high-performance reverse proxy handling incoming traffic on ports 80 (HTTP) and 443 (HTTPS), terminating TLS with Let's Encrypt certificates, and forwarding traffic to Docker port 3000.
* **Security Groups**:
  - `Port 80 (HTTP)`: Open to `0.0.0.0/0` (auto-redirects to HTTPS).
  - `Port 443 (HTTPS)`: Open to `0.0.0.0/0` (secure encrypted web traffic).
  - `Port 22 (SSH)`: Restricted for remote administrative shell access.
  - `Port 3000` & `Port 5432`: **Strictly blocked** from the public internet for security.

---

### Service 2: Amazon RDS PostgreSQL (Relational Database Service)

#### What is it?
Amazon RDS is a managed relational database service that automates provisioning, patching, backup, recovery, and scaling of PostgreSQL databases.

#### How CodeArena Uses RDS:
* **Database Engine**: PostgreSQL 16
* **Database Identifier**: `codearena-db`
* **Endpoint**: `codearena-db.czc2suoc6g7v.ap-southeast-2.rds.amazonaws.com:5432`
* **Database Name**: `postgres`
* **ORM Used**: **Prisma ORM** (`prisma/schema.prisma`)
* **Why We Migrated from NoSQL to RDS PostgreSQL**:
  Competitive programming data is deeply relational:
  - A **User** has many **Submissions**, **SolvedProblems**, and **Discussions**.
  - A **Problem** has many **TestCases**, **Solutions**, and **ContestProblems**.
  - A **Contest** has many **Participants** and **Leaderboard Scores**.
  NoSQL lacked ACID transaction guarantees and relational cascade deletes, making PostgreSQL the ideal engine.
* **12 Relational Tables Managed**:
  1. `users` — User profiles, emails, usernames, solved problem counts, roles.
  2. `problems` — Problem titles, difficulties (`Easy`, `Medium`, `Hard`), topic tags, descriptions, examples, constraints.
  3. `submissions` — Code solutions, execution runtimes, memory usage, verdict (`Accepted`, `Wrong Answer`).
  4. `discussions` — Community forum threads for each algorithmic problem.
  5. `discussion_comments` — Threaded replies to discussions.
  6. `discussion_votes` — Upvote/downvote tracking per user.
  7. `contests` — Scheduled timed programming competitions.
  8. `contest_problems` — Mapping of problems to specific contests.
  9. `contest_participants` — Registered users in contests with real-time scoring.
  10. `solutions` — Official editorial and community solutions.
  11. `user_solved_problems` — Tracking solved status per user.
  12. `notifications` — Real-time user alert notifications.
* **Network Isolation**: The RDS instance is deployed inside an AWS VPC Security Group, completely hidden from public access. Only the EC2 instance can communicate with the database over port 5432.

---

### Service 3: Amazon Cognito (User Identity & Authentication)

#### What is it?
Amazon Cognito is an enterprise-grade customer identity and access management (CIAM) service supporting secure sign-up, sign-in, multi-factor authentication, and token verification.

#### How CodeArena Uses Cognito:
* **User Pool ID**: `ap-southeast-2_hv3G4tA9k`
* **App Client ID**: `hci7racilqjkjajobls80ujmi`
* **Region**: `ap-southeast-2`
* **Authentication Flows Supported**:
  - User Sign-Up with password complexity rules.
  - Email confirmation via 6-digit verification codes (`ConfirmSignUp`).
  - Secure login (`InitiateAuth`) generating **ID Tokens**, **Access Tokens**, and **Refresh Tokens**.
  - Password recovery and reset flows (`ForgotPassword` & `ConfirmForgotPassword`).
* **Zero-Dependency Native Cryptographic Verification**:
  - Rather than importing heavy, bloated client SDKs, CodeArena's Next.js backend uses Node.js native `crypto` to verify Cognito **RS256 JWT signatures**.
  - The server fetches public keys from Cognito's live JWKS (JSON Web Key Set) endpoint:
    ```text
    https://cognito-idp.ap-southeast-2.amazonaws.com/ap-southeast-2_hv3G4tA9k/.well-known/jwks.json
    ```
  - Incoming requests validate the signature against the public modulus (`n`) and exponent (`e`). This prevents session hijacking, token forgery, and eliminates credential leaks.
* **Automatic Database Synchronization**: When a user successfully authenticates through Cognito, CodeArena's session handler automatically upserts the user into the Amazon RDS PostgreSQL `users` table.

---

### Service 4: Amazon CloudWatch (Observability, Telemetry & Alarms)

#### What is it?
Amazon CloudWatch provides full-stack monitoring, centralized log ingestion, custom metric tracking, and automated alerting across AWS infrastructure.

#### How CodeArena Uses CloudWatch:
* **Unified CloudWatch Agent (`amazon-cloudwatch-agent`)**:
  - Downloaded, installed, and configured directly as an active systemd service on the Ubuntu EC2 host.
  - Configured with `run_as_user: root` to monitor both host OS metrics and Docker container JSON log streams.
* **Custom Metrics (Namespace: `CodeArena/EC2`)**:
  *(By default, EC2 only reports CPU. Memory and Disk require the CloudWatch Agent).*
  - `mem_used_percent`: Real-time percentage of RAM consumed.
  - `mem_available`: Free RAM remaining in MB.
  - `swap_used_percent`: Percentage of the 4 GB swapfile utilized.
  - `disk_used_percent`: Root disk `/` space utilized.
  - `netstat_tcp_established`: Count of active HTTP/HTTPS connections.
* **Centralized CloudWatch Log Groups**:
  - **`/codearena/docker/app`**: Live stdout and stderr from the Next.js container (API calls, compiler executions, runtime errors). Retention: 14 days.
  - **`/codearena/nginx/access`**: Live web visitor traffic, client IPs, URLs, HTTP status codes, and latency. Retention: 14 days.
  - **`/codearena/nginx/error`**: SSL handshakes, Nginx gateway errors, and 5xx alerts. Retention: 14 days.
  - **`/codearena/system`**: Ubuntu host syslog and kernel events. Retention: 7 days.
* **Automated CloudWatch Alarm**:
  - **Alarm Name**: `CodeArena-EC2-HighMemory-Alert`
  - **Trigger Condition**: When `mem_used_percent` $\ge 85\%$ for 5 consecutive minutes.
  - **Action**: Publishes an alert to an **Amazon SNS (Simple Notification Service)** topic, sending an immediate email notification to the engineering team.
* **Executive Unified Dashboard (`CodeArena-Production`)**:
  - Single-pane dashboard displaying live graphs for CPU utilization, RAM usage, Disk consumption, and live tables of Docker and Nginx logs.

---

### Service 5: AWS IAM (Identity and Access Management)

#### What is it?
AWS IAM securely controls access to AWS resources by governing identities (who can sign in) and permissions (who can access which services).

#### How CodeArena Uses IAM:
* **The "Zero Hardcoded Secrets" Standard**:
  In legacy applications, developers save AWS secret keys in `.env` files. If the server is hacked or the code repository is exposed, those keys are stolen. CodeArena eliminates static keys on the server entirely by using **IAM Instance Profiles**.
* **1. EC2 Instance Role (`CodeArenaAuroraEC2Role`)**:
  - Attached directly to the virtual machine `i-053434e1823786427`.
  - The EC2 server automatically retrieves temporary 1-hour credentials directly from the AWS Instance Metadata Service (IMDSv2).
* **2. Custom Least-Privilege Policy (`CodeArenaProductionPolicy`)**:
  - In accordance with the **AWS Well-Architected Security Pillar**, the server only has permission to perform its exact job:
  ```json
  {
    "Version": "2012-10-17",
    "Statement": [
      {
        "Sid": "CodeArenaCloudWatchAccess",
        "Effect": "Allow",
        "Action": [
          "logs:CreateLogGroup",
          "logs:CreateLogStream",
          "logs:PutLogEvents",
          "logs:DescribeLogStreams",
          "cloudwatch:PutMetricData"
        ],
        "Resource": "*"
      }
    ]
  }
  ```
  - **Everything else is blocked**: Even if an attacker gains shell access to the EC2 server, they cannot delete the RDS database, cannot modify IAM users, and cannot view billing.
* **3. Programmatic Developer User (`codearena-developer`)**:
  - A dedicated developer IAM user created with programmatic Access Key credentials for automated CI/CD deployments (GitHub Actions) and administrative AWS CLI commands.

---



## 4. Security & Engineering Best Practices Summary

1. **Principle of Least Privilege (PoLP)**: Scoped IAM roles ensure resources only access what they need.
2. **ACID Relational Compliance**: PostgreSQL RDS guarantees data consistency for submissions, contests, and discussions.
3. **Cryptographic Token Verification**: Amazon Cognito tokens are verified locally with RS256 JWKS public key pairs.
4. **VPC Network Segmentation**: Database port 5432 is strictly private; only Nginx ports 80/443 are exposed.
5. **Memory Resilience**: 4 GB active Linux swap prevents Out-Of-Memory kernel kills during concurrent compilation.
6. **24/7 Cloud Telemetry**: Amazon CloudWatch automatically captures metrics, logs, and triggers email alarms.

---

