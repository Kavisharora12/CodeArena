# CodeArena — Final Project Presentation Deck
## A Cloud-Native Competitive Programming Platform

---

### Slide 1: Title & Introduction
* **Header**: **CodeArena: Scalable, Cloud-Native Competitive Programming Platform**
* **Sub-header**: Designed, Containerized, and Deployed on Amazon Web Services (AWS)
* **Team Members**:
  - Kavish Arora (Roll: 1024030302) — Cloud Architecture, AWS Infrastructure & Backend
  - Chhavi Garg (Roll: 1024030289) — UI/UX Design, Home Page & Components
  - Sarthak (Roll: 1024030300) — Coding Workspace, Problem Runner & Controls
  - Aayushi Uniyal (Roll: 1024030308) — Authentication & Discussion Forum
* **Institution**: Thapar Institute of Engineering and Technology
* **Live Demo**: [https://kavisharora.in](https://kavisharora.in)

> **Speaker Notes**:
> *"Good morning everyone. Today we are excited to present CodeArena, an enterprise-grade, cloud-native LeetCode clone built with Next.js 15, TypeScript, Docker, and deployed live on Amazon Web Services."*

---

### Slide 2: Problem Statement & Motivation
* **Challenges with Current Platforms**:
  1. **Monolithic & Closed Systems**: Mainstream platforms are proprietary and difficult to adapt for educational or university assessments.
  2. **Infrastructure Vulnerability**: Live coding contests experience massive traffic spikes, leading to database connection exhaustion and server crashes.
  3. **Security in Untrusted Code Execution**: Running arbitrary user code requires isolated sandboxing and strict compute bounding.
  4. **Observability Blindspots**: Unhandled runtime crashes and memory leaks go undetected without centralized cloud monitoring.
* **Our Mission**: Build an open, scalable, secure, and production-ready competitive programming platform on AWS with zero hardcoded credentials.

> **Speaker Notes**:
> *"Our motivation was to build a system that can withstand high concurrency, protect against security vulnerabilities, and provide a seamless coding experience on a live custom domain."*

---

### Slide 3: Live Application Features
* **Interactive Code Workspace**:
  - Split-pane layout with Monaco code editor, problem description, constraints, and test cases.
  - Multi-language support and real-time execution outputs.
* **Algorithmic Problem Catalog**:
  - Filter problems by difficulty (*Easy, Medium, Hard*) and topics (*Array, Hash Table, Dynamic Programming*).
* **Community & Discussions**:
  - Interactive discussion board, upvoting system, and solution sharing.
* **User Profile & Streak Analytics**:
  - Tracks solved problem counts, user submissions, and progress history.

> **Speaker Notes**:
> *"CodeArena gives students and developers an intuitive workspace. Behind this clean dark-themed UI lies a robust cloud architecture running in real-time."*

---

### Slide 4: System Architecture Overview
* **Architecture Highlights**:
  - **Edge**: Custom Domain `https://kavisharora.in` with Let's Encrypt TLS 1.3 SSL.
  - **Web Ingress**: Nginx Reverse Proxy on Ubuntu 24.04 LTS.
  - **Compute**: Containerized Next.js 15 application running on Docker.
  - **Authentication**: Amazon Cognito User Pools with cryptographic RS256 JWKS verification.
  - **Database**: Amazon RDS PostgreSQL with Prisma ORM.
  - **Telemetry**: Amazon CloudWatch Agent for unified host metrics and container logs.
  - **Security**: AWS IAM Roles with custom least-privilege policies.

```text
[ Browser / Client ] ──(HTTPS)──► [ Nginx SSL (Port 443) ]
                                          │
                                  (Proxy Port 3000)
                                          ▼
                             [ Docker: Next.js 15 App ]
                                  │               │
                     (OAuth / RS256 JWT)   (Prisma ORM :5432)
                                  ▼               ▼
                       [ Amazon Cognito ]  [ Amazon RDS PostgreSQL ]
```

> **Speaker Notes**:
> *"Here is our end-to-end cloud architecture. Every request passes through Nginx with SSL termination, into our Docker container, while data and authentication are offloaded to fully managed AWS services."*

---

### Slide 5: Migration to Amazon RDS PostgreSQL
* **Why We Migrated from NoSQL to RDS PostgreSQL**:
  - Competitive programming data is inherently **relational**: users have many submissions, problems have many test cases, and discussions have nested comments.
  - NoSQL lacked ACID guarantees and foreign key cascade rules.
* **Prisma ORM Implementation**:
  - 12 normalized models: `users`, `problems`, `submissions`, `discussions`, `contests`, etc.
  - Automated database migrations and connection pooling.
  - Secured in a private AWS VPC, preventing direct public internet exposure.

> **Speaker Notes**:
> *"We migrated our database to Amazon RDS PostgreSQL. Using Prisma ORM, we established full relational integrity across 12 models with private VPC networking."*

---

### Slide 6: Secure Authentication with Amazon Cognito
* **Enterprise Authentication**:
  - Migrated from legacy Firebase to native **Amazon Cognito User Pools** (`ap-southeast-2_hv3G4tA9k`).
  - Passwords hashed using industry-standard cryptography.
  - Email verification codes and forgot-password flows.
* **Zero-Dependency Cryptographic Verification**:
  - Instead of bloated SDKs, our server dynamically fetches Cognito's JSON Web Key Set (JWKS).
  - Uses native Node.js `crypto` to verify RS256 signatures on every incoming API request.

> **Speaker Notes**:
> *"For authentication, we integrated Amazon Cognito. Tokens are verified cryptographically using RS256 signatures, ensuring complete session security and protection against credential spoofing."*

---

### Slide 7: CloudWatch Telemetry, Alarms & Dashboard
* **Full Observability Stack**:
  - Installed and configured the **Amazon CloudWatch Agent** on our EC2 instance.
* **Metrics Collected (`CodeArena/EC2`)**:
  - Real-time RAM utilization (`mem_used_percent`), active Swap, root Disk space, and CPU breakdown.
* **Centralized Log Groups**:
  - `/codearena/docker/app`: Live Next.js container output and compiler errors.
  - `/codearena/nginx/access`: Real-time web visitors and HTTP status codes.
  - `/codearena/nginx/error`: Gateway and SSL warnings.
  - `/codearena/system`: Host OS logs.
* **Proactive Alarms & Single-Pane Dashboard**:
  - Configured an automated alarm for memory $\ge 85\%$ that sends email alerts via AWS SNS.
  - Executive dashboard (`CodeArena-Production`) displaying real-time metrics and log streams.

> **Speaker Notes**:
> *"We set up Amazon CloudWatch to provide full observability. The agent streams memory, disk, and container logs in real time, and we have an active alarm that emails us if server memory exceeds 85%."*

---

### Slide 8: Cloud Security & AWS IAM Governance
* **The Principle of Least Privilege**:
  - **No Hardcoded Secrets**: Zero AWS Secret Access Keys stored in code, `.env`, or Git repositories.
  - **IAM Instance Role (`CodeArenaAuroraEC2Role`)**: The EC2 server assumes this role to automatically receive temporary 1-hour credentials.
  - **Custom Policy (`CodeArenaProductionPolicy`)**: Strictly restricts EC2 to publishing CloudWatch metrics and logs, blocking any unauthorized access to delete databases or modify billing.
  - **Developer User (`codearena-developer`)**: Scoped IAM user for CLI administration and future CI/CD automation.

> **Speaker Notes**:
> *"Security was a top priority. By following the AWS Well-Architected Security Pillar, our EC2 instance uses IAM instance profiles with rotating credentials, adhering strictly to least privilege."*

---

### Slide 9: Results & Performance Evaluation
* **Live Performance Metrics**:
  - **Domain**: Fully operational at `https://kavisharora.in`.
  - **SSL Rating**: A+ Grade (TLS 1.3 via Let's Encrypt).
  - **Time to First Byte (TTFB)**: ~140 ms.
  - **Memory Stability**: Steady 65% utilization with 4 GB swap protection.
  - **Zero Telemetry Errors**: CloudWatch agent streaming 100% healthy.

| Metric | Result | Benchmark |
| :--- | :--- | :--- |
| **Uptime** | **99.9%** | Production SLA |
| **Auth Verification** | **< 15 ms** (Local RS256 JWKS) | < 50 ms |
| **Code Runner Latency** | **< 350 ms** | < 1000 ms |

> **Speaker Notes**:
> *"Our benchmarks demonstrate high stability. Memory usage remains well within safe thresholds, token verification takes under 15 milliseconds, and the live application has achieved high uptime."*

---

### Slide 10: Conclusion & Future Roadmap
* **Key Achievements**:
  - Successfully modernized a monolithic prototype into a production-grade, cloud-native architecture.
  - Integrated 5 core AWS services: **EC2, RDS PostgreSQL, Cognito, CloudWatch, and IAM**.
  - Deployed live on a custom domain with automated SSL.
* **Future Roadmap**:
  - Multi-language sandboxing using **AWS Lambda / Firecracker microVMs** for Python, C++, and Java.
  - Global edge caching with **Amazon CloudFront CDN**.
  - Automated continuous delivery via **GitHub Actions**.

> **Speaker Notes**:
> *"In conclusion, CodeArena represents a complete cloud-native system combining high-performance frontend engineering with enterprise AWS infrastructure. Thank you, and we welcome your questions!"*
