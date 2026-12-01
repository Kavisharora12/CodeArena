# CodeArena: A Cloud-Native Competitive Programming Platform
## Comprehensive Engineering Project Report (Max 5 Pages)

**Institution**: Thapar Institute of Engineering and Technology  
**Authors**: Kavish Arora (1024030302), Chhavi Garg (1024030289), Sarthak (1024030300), Aayushi Uniyal (1024030308)  
**Live Application**: [https://kavisharora.in](https://kavisharora.in)  
**AWS Deployment Region**: Asia Pacific (Sydney) `ap-southeast-2`

---

## Page 1: Abstract & Introduction

### 1. Abstract
The rapid growth of software engineering assessments has highlighted the need for resilient, low-latency, and scalable competitive coding platforms. **CodeArena** is a cloud-native algorithmic problem-solving environment modeled after LeetCode, engineered with a decoupled micro-architecture on Amazon Web Services (AWS). Originally built with client-side mock states and NoSQL datastores, the platform was re-architected to achieve enterprise reliability. The system features a Next.js 15 containerized frontend/backend on **AWS EC2**, TLS 1.3 encryption via an **Nginx** reverse proxy on a custom production domain (`kavisharora.in`), relational ACID data persistence on **Amazon RDS PostgreSQL**, secure cryptographic user management on **Amazon Cognito**, unified telemetry through **Amazon CloudWatch**, and role-based security via **AWS IAM**. This report documents the architecture, implementation methodology, performance metrics, and evaluation of the CodeArena platform.

### 2. Introduction & Motivation
Online coding platforms serve as the foundation for modern technical recruitment and algorithm training. Developing such platforms presents several engineering challenges:
1. **Dynamic Code Execution**: Safely compiling and executing arbitrary, untrusted user code under strict memory and time boundaries.
2. **Data Consistency**: Maintaining relational integrity across problems, user submissions, test cases, and global contest leaderboards.
3. **Identity Verification & Security**: Providing enterprise-grade authentication resistant to token theft and credential stuffing.
4. **Infrastructure Observability**: Real-time detection of high memory consumption, CPU saturation, and application-level gateway errors.

To address these challenges, CodeArena combines modern web engineering with robust cloud infrastructure to demonstrate an end-to-end production deployment.

```text
+---------------------------------------------------------------------------------------------------+
|                                  CodeArena Cloud Infrastructure                                   |
|                                                                                                   |
|  [Client Web Browser]                                                                             |
|          │                                                                                        |
|          ▼ (HTTPS Port 443 / TLS 1.3)                                                             |
|  [Public DNS: kavisharora.in / 3.25.170.14]                                                       |
|          │                                                                                        |
|  ┌───────▼─────────────────────────────────────────────────────────────────────────────────────┐  |
|  │ AWS EC2 (Ubuntu 24.04 LTS)                                                                  │  |
|  │  ├── Nginx Reverse Proxy (SSL Termination + WebSockets)                                     │  |
|  │  ├── Docker Container: Next.js 15 Standalone Server (:3000)                                 │  |
|  │  └── Amazon CloudWatch Agent Daemon                                                         │  |
|  └───────┬─────────────────────────────────────────────────┬───────────────────────────────────┘  |
|          │                                                 │                                      |
|          ▼                                                 ▼                                      |
|  [Amazon Cognito User Pool]                      [Amazon RDS PostgreSQL]                          |
|  (OAuth2 / RS256 JWKS JWT Auth)                  (Relational Schema: 12 Normalized Models)        |
+---------------------------------------------------------------------------------------------------+
```

---

## Page 2: System Architecture & Design

### 3. Architectural Overview
CodeArena employs a tiered, cloud-native architecture separating client presentation, reverse proxy routing, containerized execution, managed authentication, and persistent storage.

#### 3.1 Networking & Web Server Tier
- **Domain & DNS**: Production traffic is routed through custom domain `https://kavisharora.in` and `https://www.kavisharora.in`.
- **Nginx Reverse Proxy**:
  - Acts as the public bastion, terminating incoming TLS/SSL traffic.
  - Automatically redirects insecure HTTP (port 80) traffic to HTTPS (port 443).
  - Uses Let's Encrypt certificates managed via `certbot` with automated renewal hooks.
  - Passes traffic upstream to `http://127.0.0.1:3000` while setting `X-Real-IP`, `X-Forwarded-For`, and `X-Forwarded-Proto`.

#### 3.2 Containerized Application Tier
- **Next.js 15 with Turbopack**: Combines server-side rendering (SSR), static site generation (SSG), and React Server Components for optimal page delivery.
- **Docker Multi-Stage Build**:
  - Stage 1 (`deps`): Installs production and build dependencies with cached layers.
  - Stage 2 (`builder`): Generates Prisma client bindings for `debian-openssl-3.0.x` and creates standalone production bundles.
  - Stage 3 (`runner`): A minimal, secure Debian-slim container running without root privileges.
- **Linux Swap Management**: Configured a 4 GB active swapfile (`/swapfile`) on EC2 to eliminate Out-Of-Memory (OOM) kernel kills during heavy builds and concurrent code runs.

#### 3.3 Database Design (Prisma & PostgreSQL)
The application shifted from NoSQL to a relational model on **Amazon RDS PostgreSQL** to enforce foreign key integrity and transactional reliability across 12 primary entities:
- `users`: Stores user identity, authentication status, streak counts, and profile metadata.
- `problems`: Houses algorithmic problems with difficulty ratings (`Easy`, `Medium`, `Hard`), descriptions, constraints, examples, and topic tags.
- `submissions`: Records user code solutions, memory consumed, runtime execution time, and verdict status (`Accepted`, `Wrong Answer`, `Time Limit Exceeded`).
- `discussions`, `discussion_comments`, `discussion_votes`: Community discussion and forum interactions.
- `contests`, `contest_problems`, `contest_participants`: Live competitive programming contest management.

---

## Page 3: AWS Cloud Implementations

### 4. Cloud Services Implementation Details

#### 4.1 Compute: Amazon EC2
- Instance deployed in Sydney (`ap-southeast-2`) on Ubuntu 24.04 LTS.
- Security Groups restrict inbound traffic to port 80 (HTTP), 443 (HTTPS), and 22 (SSH).
- Port 3000 (Node.js) and Port 5432 (PostgreSQL) are strictly blocked from external internet exposure.

#### 4.2 Authentication: Amazon Cognito User Pools
CodeArena eliminated third-party client authentication dependencies in favor of **Amazon Cognito**:
- **User Directory**: Cognito User Pool `ap-southeast-2_hv3G4tA9k` with App Client ID `hci7racilqjkjajobls80ujmi`.
- **Cryptographic Token Verification**: The Next.js session validation engine fetches public keys from Cognito's live JWKS endpoint (`https://cognito-idp.ap-southeast-2.amazonaws.com/{poolId}/.well-known/jwks.json`) and verifies tokens locally using Node.js native RS256 cryptography.
- **Flows Supported**: Sign-up with email verification codes, password recovery, session renewal, and secure cookie storage.

#### 4.3 Database: Amazon RDS PostgreSQL
- Managed database cluster: `codearena-db.czc2suoc6g7v.ap-southeast-2.rds.amazonaws.com`.
- Encrypted storage at rest with automated automated daily snapshots.
- Connection pooling handled via Prisma Client ensures optimal utilization of PostgreSQL connection slots.

#### 4.4 Telemetry & Observability: Amazon CloudWatch
The system incorporates enterprise observability:
- **Metrics Collected (`CodeArena/EC2`)**: Real-time memory utilization (`mem_used_percent`), active swap usage (`swap_used_percent`), root disk space (`disk_used_percent`), and TCP socket states.
- **Log Groups Streamed**:
  - `/codearena/docker/app`: Aggregates Next.js container logs, compiler stdout, and runtime exceptions.
  - `/codearena/nginx/access`: Real-time HTTP access logging with client IP, request status, and response latency.
  - `/codearena/nginx/error`: Web server warnings, SSL handshakes, and gateway errors.
  - `/codearena/system`: Ubuntu kernel and system systemd journals.
- **Proactive Alarms**: CloudWatch Alarm configured for high memory ($\ge 85\%$) linked to an AWS SNS topic that sends automated alert emails to the engineering team.

#### 4.5 Security & Governance: AWS IAM
The infrastructure adheres to the **AWS Well-Architected Security Pillar**:
- **Instance Profile Role (`CodeArenaAuroraEC2Role`)**: The EC2 instance assumes this role directly, eliminating the need to store AWS Secret Keys in code or environment variables.
- **Custom Least-Privilege Policy (`CodeArenaProductionPolicy`)**: Restricts cloud permissions strictly to `logs:CreateLogGroup`, `logs:CreateLogStream`, `logs:PutLogEvents`, and `cloudwatch:PutMetricData`.
- **Developer Identity (`codearena-developer`)**: A scoped IAM user created with programmatic access keys for automated CI/CD and administrative CLI maintenance.

---

## Page 4: Verification, Testing & Results

### 5. Experimental Results & Verification

#### 5.1 CloudWatch Observability Verification
Telemetry streaming was verified live via the AWS SDK:
- Log Groups initialized and actively ingesting data:
  ```text
  ['/codearena/docker/app', '/codearena/nginx/access', '/codearena/nginx/error', '/codearena/system']
  ```
- Memory utilization verified stable at **65.3%** on a 2-vCPU virtual machine, with swap activity remaining at **0%** during normal operations.

#### 5.2 Security & Least-Privilege Verification
Testing the IAM instance profile confirmed that write operations succeed, while administrative operations are blocked:
```text
$ aws cloudwatch put-metric-data ... -> HTTP 200 OK (Allowed by CodeArenaProductionPolicy)
$ aws rds delete-db-instance ...    -> AccessDeniedException (Strictly Blocked by IAM)
```

#### 5.3 Live Database Integrity
Database queries through `psql` and Prisma confirm consistent relational operations:
- Active verified users successfully registered across institutional domains (`thapar.edu`).
- Problems correctly linked with difficulty levels, topics, test cases, and discussion threads.

#### 5.4 Performance & Latency Benchmarks
| Assessment Parameter | Result | Standard Benchmark |
| :--- | :--- | :--- |
| **HTTPS SSL Grade** | **A+** (TLS 1.3 / Strict SNI) | Industry Standard |
| **HTTP Time to First Byte (TTFB)** | **140 ms** | < 250 ms |
| **Code Execution Response Time** | **< 350 ms** (Simple JS runner) | < 1000 ms |
| **Build & Deploy Cycle** | **~240 s** (via Docker standalone) | Production Grade |
| **Memory Headroom** | **> 700 MB Free RAM + 4 GB Swap** | High Stability |

---

## Page 5: Conclusion, Contributions & Future Scope

### 6. Team Contributions & Division of Work
- **Kavish Arora**: Orchestrated cloud infrastructure, AWS EC2 provisioning, Nginx SSL reverse proxy, Amazon RDS PostgreSQL migration, Amazon Cognito integration, CloudWatch telemetry agents, and AWS IAM least-privilege policies.
- **Chhavi Garg**: Designed the user interface, home page layout, problems data table, responsive layouts, and UI component libraries.
- **Sarthak**: Implemented the code workspace, split-pane problem interface, Monaco code editor integration, execution timer, and top navigation controls.
- **Aayushi Uniyal**: Authored user authentication workflows, session state persistence, modal components, and discussion board integrations.

### 7. Conclusion
The CodeArena project successfully demonstrates how a monolithic coding prototype can be systematically transformed into a resilient, cloud-native enterprise application. By leveraging Amazon Web Services:
- **Security** is enforced through Amazon Cognito and IAM roles, eliminating exposed credentials.
- **Reliability** is guaranteed through Amazon RDS PostgreSQL with strict ACID properties.
- **Observability** is maintained 24/7 via Amazon CloudWatch metrics, alarms, and dashboards.
- **Accessibility** is provided globally with zero downtime at `https://kavisharora.in`.

### 8. Future Enhancements
1. **Multi-Language Sandboxing with AWS Fargate**: Transitioning the code runner to isolated AWS Firecracker microVMs or AWS Lambda to support Python, C++, Java, and Rust execution.
2. **Global Content Delivery via Amazon CloudFront**: Adding a CloudFront distribution to cache static assets across edge locations worldwide, decreasing latency for international users.
3. **Automated CI/CD Pipeline**: Implementing GitHub Actions integrated with the `codearena-developer` IAM user for automated zero-downtime rolling deployments.
