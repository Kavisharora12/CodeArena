# CodeArena — System Architecture & Cloud Infrastructure

---

## 1. High-Level Architectural Diagram

```mermaid
flowchart TD
    subgraph Users ["Clients & Users"]
        A["Browser / Client (Desktop / Mobile)"]
        DEV["Developer / CI/CD (GitHub Actions)"]
    end

    subgraph AWS_Cloud ["AWS Cloud (Region: ap-southeast-2 Sydney)"]
        subgraph Edge_Networking ["Edge & Domain Layer"]
            DNS["Public DNS (kavisharora.in / www.kavisharora.in)"]
        end

        subgraph EC2_Host ["AWS EC2 Virtual Machine (Ubuntu 24.04 LTS - 3.25.170.14)"]
            NGINX["Nginx Reverse Proxy (Port 80 / 443)<br/>Let's Encrypt SSL Auto-Renewal"]
            
            subgraph Docker_Runtime ["Docker Container Runtime"]
                APP["Next.js 15 Standalone Server<br/>(Container: codearena-app-1 :3000)<br/>- App Router & Server Actions<br/>- Sandboxed Code Runner<br/>- Prisma ORM Client"]
            end

            CW_AGENT["Amazon CloudWatch Agent<br/>(Metrics & Log Streamer Daemon)"]
        end

        subgraph Managed_Security ["Security & Identity Layer"]
            COGNITO["Amazon Cognito User Pool<br/>(Pool: ap-southeast-2_hv3G4tA9k)<br/>- User Directory & Passwords<br/>- JWT Token Issuer & JWKS RS256<br/>- Verification & Reset Flows"]
            IAM["AWS IAM (Identity & Access Management)<br/>- Instance Role: CodeArenaAuroraEC2Role<br/>- Custom Policy: CodeArenaProductionPolicy<br/>- Developer User: codearena-developer"]
        end

        subgraph Managed_Database ["Data Persistence Layer"]
            RDS["Amazon RDS PostgreSQL (codearena-db)<br/>- Port 5432 (VPC Private)<br/>- Schema: users, problems, submissions,<br/>discussions, contests, solutions"]
        end

        subgraph Observability ["Telemetry & Monitoring Layer"]
            CW_LOGS["CloudWatch Log Groups<br/>- /codearena/docker/app<br/>- /codearena/nginx/access<br/>- /codearena/nginx/error<br/>- /codearena/system"]
            CW_METRICS["CloudWatch Metrics & Alarms<br/>- Namespace: CodeArena/EC2<br/>- RAM (mem_used_percent)<br/>- Swap & Disk Utilization<br/>- High-Memory Alarm (>85%)"]
            CW_DASH["CloudWatch Executive Dashboard<br/>(CodeArena-Production)"]
        end
    end

    subgraph External_APIs ["Third-Party External Services"]
        RESEND["Resend Email API (Transaction Verification)"]
        GEMINI["Google Gemini API (AI Problem Hints)"]
    end

    %% Network flows
    A -->|HTTPS 443 / TLS 1.3| DNS
    DNS --> NGINX
    NGINX -->|HTTP Proxy :3000| APP
    DEV -->|AWS CLI / Access Key| IAM

    %% Application Service Connections
    APP -->|Sign-up / Sign-in / Verify JWT| COGNITO
    APP -->|Prisma Connection Pooling :5432| RDS
    APP -->|Send Welcome & Reset Emails| RESEND
    APP -->|AI Hint Generation| GEMINI

    %% Host & Agent flows
    CW_AGENT -->|Assumes Instance Role| IAM
    CW_AGENT -->|Tails Docker JSON logs & Nginx logs| CW_LOGS
    CW_AGENT -->|Pushes RAM/Disk/Swap/CPU data| CW_METRICS
    CW_METRICS --> CW_DASH
    CW_LOGS --> CW_DASH
```

---

## 2. Layer-by-Layer Architectural Breakdown

### 2.1 Networking & Ingress Layer
- **Domain Resolution**: `kavisharora.in` and `www.kavisharora.in` resolve to EC2 Elastic IP `3.25.170.14`.
- **Nginx Reverse Proxy**:
  - Listens on Port 80 (HTTP) and automatically forces 301 redirection to Port 443 (HTTPS).
  - Terminates TLS with auto-renewing Let's Encrypt SSL certificates.
  - Proxies traffic internally to the Docker container listening on `127.0.0.1:3000` with WebSocket upgrade headers enabled.

### 2.2 Compute & Containerization Layer
- **AWS EC2 (Virtual Machine)**:
  - Instance ID: `i-053434e1823786427` in Sydney (`ap-southeast-2`).
  - OS: Ubuntu 24.04 LTS with 4 GB active Linux swapfile for memory stability.
- **Docker Compose Architecture**:
  - CodeArena is packaged as a multi-stage Docker image built on `node:24-bookworm-slim`.
  - Next.js 15 runs in standalone output mode with Prisma client pre-compiled for `debian-openssl-3.0.x`.
  - In-browser code runner evaluates JavaScript algorithms in an isolated, timeout-bounded execution context.

### 2.3 Identity & Authentication Layer
- **Amazon Cognito**:
  - Complete migration from legacy Firebase Auth to enterprise **Amazon Cognito User Pools**.
  - Passwords hashed and stored by AWS Cognito; email confirmations sent via verification codes.
  - Authentication tokens (ID Token & Access Token) signed via RS256 and verified cryptographically by Next.js using Cognito's live JSON Web Key Set (JWKS).

### 2.4 Data Persistence Layer
- **Amazon RDS PostgreSQL (`codearena-db`)**:
  - Hosted in AWS VPC, isolated from direct public internet exposure.
  - 12 Relational Tables managed via Prisma ORM: `users`, `problems`, `submissions`, `discussions`, `discussion_comments`, `discussion_votes`, `contests`, `contest_problems`, `contest_participants`, `solutions`, `user_solved_problems`, `notifications`.

### 2.5 Monitoring & Observability Layer
- **Amazon CloudWatch Agent (`amazon-cloudwatch-agent`)**:
  - Runs as an active host daemon on Ubuntu.
  - Collects custom hardware metrics into namespace `CodeArena/EC2`: `mem_used_percent`, `swap_used_percent`, `disk_used_percent`, `netstat_tcp_established`.
  - Continuously streams log files into 4 dedicated CloudWatch Log Groups:
    - `/codearena/docker/app`
    - `/codearena/nginx/access`
    - `/codearena/nginx/error`
    - `/codearena/system`
- **CloudWatch Alarms & Dashboard**:
  - CloudWatch Alarm monitors memory threshold ($\ge 85\%$) and triggers AWS SNS alert emails.
  - Unified **`CodeArena-Production`** dashboard displays live graphs and log streams in a single view.

### 2.6 Security & IAM Governance
- **Instance Role (`CodeArenaAuroraEC2Role`)**:
  - The EC2 instance assumes this IAM role to authenticate with AWS APIs using rotating 1-hour credentials.
  - **Custom Least-Privilege Policy (`CodeArenaProductionPolicy`)**: Strictly restricts EC2 to creating log streams, putting log events, and publishing metric data to CloudWatch.
- **Programmatic Developer IAM User (`codearena-developer`)**:
  - Dedicated developer identity with scoped access keys for CLI and CI/CD pipelines.
