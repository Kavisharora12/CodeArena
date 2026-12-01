# CodeArena 🚀
### A Cloud-Native Competitive Programming & Technical Interview Platform

[![Live Application](https://img.shields.io/badge/Live_Site-kavisharora.in-blue?style=for-the-badge&logo=google-chrome)](https://kavisharora.in)
[![Next.js](https://img.shields.io/badge/Next.js_15-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
[![AWS EC2](https://img.shields.io/badge/AWS_EC2-FF9900?style=for-the-badge&logo=amazon-ec2&logoColor=white)](https://aws.amazon.com/ec2/)
[![AWS RDS](https://img.shields.io/badge/AWS_RDS_PostgreSQL-527FFF?style=for-the-badge&logo=amazon-rds&logoColor=white)](https://aws.amazon.com/rds/)
[![Amazon Cognito](https://img.shields.io/badge/Amazon_Cognito-FF4F8B?style=for-the-badge&logo=amazon-aws&logoColor=white)](https://aws.amazon.com/cognito/)
[![AWS CloudWatch](https://img.shields.io/badge/AWS_CloudWatch-FF4F8B?style=for-the-badge&logo=amazon-cloudwatch&logoColor=white)](https://aws.amazon.com/cloudwatch/)

---

## 🌟 Live Deployment
* **Primary URL**: [https://kavisharora.in](https://kavisharora.in)
* **Secondary Domain**: [https://www.kavisharora.in](https://www.kavisharora.in)
* **Cloud Region**: AWS Asia Pacific (Sydney) `ap-southeast-2`
* **Server**: Ubuntu 24.04 LTS on AWS EC2 (`3.25.170.14`) reverse-proxied by Nginx with TLS 1.3 Let's Encrypt SSL.

---

## 📖 Overview
**CodeArena** is a full-stack, cloud-native LeetCode clone designed for students, competitive programmers, and technical candidates to master data structures and algorithms. The platform features an interactive coding workspace, real-time code evaluation, algorithmic discussion forums, contests, and user streak analytics.

Originally prototyped with Firebase and client-side mocks, CodeArena was re-engineered and modernized into an enterprise-grade cloud architecture on **Amazon Web Services (AWS)**.

---

## ✨ Key Features
* **💻 Interactive Problem Solving**: Split-pane layout with problem descriptions, examples, constraints, Monaco code editor, test case runner, and real-time execution outputs.
* **🛡️ Cloud-Native Authentication**: Fully powered by **Amazon Cognito User Pools** with OAuth2/JWT tokens, email verification codes, password resets, and cryptographically verified sessions.
* **🗄️ Relational Database (Amazon RDS PostgreSQL)**: High-performance data persistence with 12 normalized models managed by **Prisma ORM**.
* **📊 Full Observability & Monitoring**: Unified **Amazon CloudWatch** integration streaming system metrics (RAM, Swap, Disk, CPU) and Docker/Nginx log groups with automated high-memory SNS alarms.
* **🔒 Enterprise IAM Governance**: Zero hardcoded secrets on the server; the EC2 instance assumes an IAM Role (`CodeArenaAuroraEC2Role`) governed by a custom least-privilege policy.
* **🎨 Modern Dark UI**: Tailored with Tailwind CSS, Lucide Icons, and responsive component design.
* **🤖 AI Problem Hints**: Integrated with Google Gemini API for intelligent, contextual coding guidance.

---

## 🏗️ System Architecture
```text
[ Browser / Client ] 
        │ (HTTPS / Port 443)
        ▼
[ Public DNS: kavisharora.in ]
        │
        ▼
[ AWS EC2 Instance: 3.25.170.14 (Ubuntu 24.04 LTS) ]
  ├── [ Nginx Reverse Proxy + Let's Encrypt SSL ]
  │         │ (HTTP / Port 3000)
  │         ▼
  ├── [ Docker Container: codearena-app-1 ]
  │     └── Next.js 15 Standalone + Prisma ORM + Sandboxed Code Runner
  │
  └── [ Amazon CloudWatch Agent Daemon ]
            │ (Assumes CodeArenaAuroraEC2Role via AWS IAM)
            ├── Push Host Metrics (RAM, Swap, Disk) ──► [ CloudWatch Metrics & Alarms ]
            └── Pipe Container & Nginx Logs        ──► [ CloudWatch Log Groups ]

[ AWS Managed Services (Sydney ap-southeast-2) ]
  ├── Amazon Cognito User Pool ──► User Directory & RS256 JWT Authentication
  └── Amazon RDS PostgreSQL   ──► Relational Schema (Users, Problems, Submissions)
```
*Detailed architecture documentation can be viewed in [docs/SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md), [docs/AWS_SERVICES_AND_PROJECT_OVERVIEW.md](docs/AWS_SERVICES_AND_PROJECT_OVERVIEW.md), and [docs/CLOUD_EVAL_DATABASE_GUIDE.md](docs/CLOUD_EVAL_DATABASE_GUIDE.md).*

---

## 🛠️ Technology Stack
| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Monaco Editor |
| **Backend** | Next.js Server Actions & API Routes, Node.js 24, Prisma ORM |
| **Database** | Amazon RDS PostgreSQL (`codearena-db`) |
| **Authentication** | Amazon Cognito User Pools (JWKS RS256 verification) |
| **Containerization** | Docker, Docker Compose (Multi-stage build) |
| **Web Server / SSL** | Nginx Reverse Proxy, Let's Encrypt Certbot SSL/TLS |
| **Cloud Provider** | Amazon Web Services (AWS EC2, RDS, Cognito, CloudWatch, IAM) |
| **Monitoring** | Amazon CloudWatch Agent, CloudWatch Alarms, CloudWatch Dashboards |
| **Email Service** | Resend API (Transactional Verification Emails) |
| **AI Integration** | Google Gemini API |

---

## 💻 Local Development Setup

### Prerequisites
* Node.js 20+ installed
* Docker & Docker Compose (optional for local containers)
* PostgreSQL database (or remote RDS instance)

### 1. Clone the Repository
```bash
git clone https://github.com/kavisharora/Leetcode-Clone.git
cd Leetcode-Clone
```

### 2. Install Dependencies
```bash
npm install --legacy-peer-deps
```

### 3. Configure Environment Variables
Create a `.env` file in the root directory:
```env
DATABASE_URL="postgresql://postgres:<PASSWORD>@<RDS_ENDPOINT>:5432/postgres?schema=public"

COGNITO_REGION=ap-southeast-2
COGNITO_USER_POOL_ID=ap-southeast-2_hv3G4tA9k
COGNITO_CLIENT_ID=hci7racilqjkjajobls80ujmi
NEXT_PUBLIC_COGNITO_REGION=ap-southeast-2
NEXT_PUBLIC_COGNITO_USER_POOL_ID=ap-southeast-2_hv3G4tA9k
NEXT_PUBLIC_COGNITO_CLIENT_ID=hci7racilqjkjajobls80ujmi

RESEND_API_KEY="your-resend-api-key"
GEMINI_API_KEY="your-gemini-api-key"
```

### 4. Push Prisma Schema to Database
```bash
npx prisma db push
```

### 5. Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🚀 AWS Production Deployment

### 1. Docker Production Build
```bash
sudo docker compose up -d --build
```

### 2. Nginx Reverse Proxy Setup
```bash
sudo cp nginx/kavisharora.in.conf /etc/nginx/sites-available/kavisharora.in
sudo ln -s /etc/nginx/sites-available/kavisharora.in /etc/nginx/sites-enabled/
sudo certbot --nginx -d kavisharora.in -d www.kavisharora.in
sudo systemctl reload nginx
```

### 3. CloudWatch Telemetry
```bash
sudo /opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl \
  -a fetch-config -m ec2 -s -c file:/opt/aws/amazon-cloudwatch-agent/etc/amazon-cloudwatch-agent.json
```

---

## 👥 Project Team
* **Kavish Arora** (Roll: 1024030302) — Cloud Architecture, AWS Infrastructure, Database & Auth Migration.
* **Chhavi Garg** (Roll: 1024030289) — UI/UX Design, Home Page, Problems Catalog.
* **Sarthak** (Roll: 1024030300) — Coding Interface Workspace, Problem Runner, Topbar.
* **Aayushi Uniyal** (Roll: 1024030308) — Authentication Workflows, Session Security, User State.

**Institution**: Thapar Institute of Engineering and Technology
