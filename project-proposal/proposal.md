# CodeArena — Cloud-Native Coding & Competitive Programming Platform
## Project Proposal: Problem Statement & Objectives

---

### 1. Executive Summary
**CodeArena** is a cloud-native, high-performance competitive programming and technical interview preparation platform (similar to LeetCode). Built with Next.js 15, TypeScript, Docker, and deployed on Amazon Web Services (AWS), CodeArena allows developers and students to practice algorithmic problem-solving, execute code in a sandboxed runtime, participate in coding contests, and engage in technical discussions.

---

### 2. Problem Statement
Aspiring software engineers, computer science students, and competitive programmers face several critical hurdles when preparing for technical assessments:
1. **Monolithic & Proprietary Platforms**: Mainstream platforms are closed-source, heavily monetized behind paywalls, and lack customizable environments for university or enterprise coding assessments.
2. **Infrastructure Scalability & Reliability Under Peak Loads**: Coding platforms experience extreme traffic spikes during live contests. Monolithic or serverless-only backends often suffer from high cold-start latencies, connection exhaustion on relational databases, and unpredictable cost surges.
3. **Security in Code Execution & Authentication**: Allowing untrusted user-submitted code to execute requires stringent sandboxing, resource bounding, and rate-limiting to prevent Denial of Service (DoS) attacks. Furthermore, decentralized authentication often exposes systems to credential stuffing and identity spoofing.
4. **Lack of End-to-End Observability**: Production failures, memory leaks, and unhandled 5xx gateway errors during coding contests go undetected without unified application and infrastructure telemetry.

---

### 3. Project Objectives
The primary goal of CodeArena is to design, engineer, and deploy an enterprise-grade, cloud-native coding platform utilizing modern AWS infrastructure.

#### Key Objectives:
1. **Cloud-Native Deployment & High Availability**:
   - Deploy CodeArena on an AWS EC2 instance reverse-proxied by Nginx with TLS/SSL encryption on a custom production domain (`https://kavisharora.in`).
   - Containerize the entire application lifecycle using Docker and Docker Compose for reliable staging and production parity.
2. **Enterprise Relational Data Management**:
   - Migrate from unstructured NoSQL to **Amazon RDS PostgreSQL** using Prisma ORM to guarantee ACID compliance for submissions, contests, user statistics, and relations.
3. **Secure Identity & Access Management**:
   - Implement **Amazon Cognito User Pools** with OAuth2/JWT verification, multi-factor authentication capability, and cryptographically verified session tokens.
   - Enforce least-privilege cloud security using **AWS IAM Roles** and custom policies for EC2 without hardcoded secrets.
4. **Real-Time Code Execution Engine**:
   - Provide an in-browser code workspace with syntax highlighting, language selection, input/output test case execution, and CPU/memory bounded sandboxing.
5. **Full-Stack Observability & Telemetry**:
   - Integrate **Amazon CloudWatch Agent** to collect host OS metrics (RAM, Swap, Disk, CPU), live Docker container logs, Nginx traffic logs, automated high-memory alarms, and a unified executive dashboard.

---

### 4. Scope of the Project
- **In-Scope**:
  - Full-stack web application (Next.js 15, React, Tailwind CSS, Prisma ORM).
  - AWS Infrastructure: EC2, RDS PostgreSQL, Cognito, CloudWatch, IAM, Nginx with Let's Encrypt SSL.
  - Problem catalog, filtering by difficulty/topic, interactive IDE, test runner.
  - User profiles, streak tracking, submission histories, and discussion forums.
- **Out-of-Scope (Future Enhancements)**:
  - Distributed multi-region auto-scaling clusters (EKS/ECS Fargate).
  - Microservice isolation of compiler workers using AWS Firecracker microVMs.

---

### 5. Team Details & Module Division
* **Institution**: Thapar Institute of Engineering and Technology
* **Project Team**:
  - **Kavish Arora** (Roll: 1024030302) — Cloud Architecture, AWS Deployment (EC2, Nginx SSL, RDS, Cognito, CloudWatch, IAM), Database & API Integration.
  - **Chhavi Garg** (Roll: 1024030289) — UI/UX Design, Home Page, Problems Table, Navigation & Component Architecture.
  - **Sarthak** (Roll: 1024030300) — Coding Interface Workspace, Problem Runner, Timer, Topbar & Mock Systems.
  - **Aayushi Uniyal** (Roll: 1024030308) — Authentication Workflows, Session Security, User State Management & Discussion Modals.
