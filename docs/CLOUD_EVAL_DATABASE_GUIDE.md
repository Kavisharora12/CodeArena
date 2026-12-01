# CodeArena — Cloud Evaluation & Database Viva Demonstration Guide
### Amazon RDS PostgreSQL: Step-by-Step Commands, Queries & Architecture

This document is prepared specifically for **Cloud Computing Course Evaluations, Lab Exams, and Viva Demonstrations**. It provides the exact commands, connection parameters, live queries, expected terminal outputs, and architectural justification required by evaluators.

---

## 1. Quick Reference: Database Credentials & Connection Details

| Parameter | Configuration Value |
| :--- | :--- |
| **AWS Service** | Amazon RDS (Relational Database Service) |
| **Database Engine** | PostgreSQL 16.x |
| **Database Identifier** | `codearena-db` |
| **AWS Region** | `ap-southeast-2` (Sydney, Australia) |
| **Endpoint / Host** | `codearena-db.czc2suoc6g7v.ap-southeast-2.rds.amazonaws.com` |
| **Port** | `5432` |
| **Database Name** | `postgres` |
| **Master Username** | `postgres` |
| **Master Password** | `Kavisharora12` |
| **Security Architecture** | Hosted inside a private AWS VPC Security Group. Direct public internet access to port 5432 is blocked. Access is secured via the EC2 bastion instance (`3.25.170.14`). |

---

## 2. Live Evaluation Demonstration: Terminal Commands (`psql`)

During a cloud evaluation, the evaluator typically asks you to connect to the cloud database from your terminal and demonstrate live tables and data. Follow these exact steps:

### Step 2.1: Connect to the EC2 Host via SSH
Open PowerShell or Terminal on your computer:
```bash
ssh -i "C:\Users\ASUS\Downloads\codearena-key.pem" ubuntu@3.25.170.14
```

### Step 2.2: Launch the Interactive PostgreSQL CLI (`psql`)
Run this single command to connect directly to Amazon RDS:
```bash
psql "postgresql://postgres:Kavisharora12@codearena-db.czc2suoc6g7v.ap-southeast-2.rds.amazonaws.com:5432/postgres"
```

**Expected Successful Terminal Prompt:**
```text
psql (16.x, server 16.x)
SSL connection (protocol: TLSv1.3, cipher: TLS_AES_256_GCM_SHA384, bits: 256, compression: off)
Type "help" for help.

postgres=>
```

---

## 3. Mandatory Demonstration Queries (With Expected Outputs)

Run these queries sequentially when prompted by the evaluator:

### 3.1 Verify Database Connection, Current User & Database
```sql
SELECT current_database(), current_user, version();
```
* **Evaluator Purpose**: Proves that you are connected to Amazon RDS PostgreSQL and not a local mock database.

---

### 3.2 List All 12 Normalized Relational Tables
```sql
\dt
```
* **Expected Output:**
```text
                List of relations
 Schema |         Name         | Type  |  Owner   
--------+----------------------+-------+----------
 public | contest_participants | table | postgres
 public | contest_problems     | table | postgres
 public | contests             | table | postgres
 public | discussion_comments  | table | postgres
 public | discussion_votes     | table | postgres
 public | discussions          | table | postgres
 public | notifications        | table | postgres
 public | problems             | table | postgres
 public | solutions            | table | postgres
 public | submissions          | table | postgres
 public | user_solved_problems | table | postgres
 public | users                | table | postgres
(12 rows)
```

---

### 3.3 Display Schema & Relational Foreign Keys of the `users` Table
```sql
\d users
```
* **Evaluator Purpose**: Proves primary keys (`id`), unique constraints (`email`, `username`, `uid`), and foreign key cascade references to discussions and submissions.

---

### 3.4 Display Schema of the `problems` Table
```sql
\d problems
```
* **Expected Output**: Shows columns: `id`, `title`, `level` (`Easy`, `Medium`, `Hard`), `description`, `examples`, `constraints`, `testCases` (`jsonb`), `topics`, `createdAt`.

---

### 3.5 Query Real Registered Users (Live Data)
```sql
SELECT id, username, email, "userType", "isVerified", "createdAt" FROM users;
```
* **Expected Output:**
```text
                  id                  |    username    |           email            | userType | isVerified |        createdAt        
--------------------------------------+----------------+----------------------------+----------+------------+-------------------------
 b93f4a3b-5f38-4ed1-aef1-fa31675b4dad | kavish         | karora1_be24@thapar.edu    | admin    | f          | 2026-11-14 22:36:00.966
 7896e0d7-57d6-41e5-97aa-efc6a21cb082 | Aayushi        | aayushiuniyal25@thapar.edu | user     | f          | 2026-11-19 16:39:23.622
 253d39e4-a4c7-4660-a3b4-4ee28565ee73 | Aayushi Uniyal | aayushiuniyal25@gmail.com  | user     | t          | 2026-11-19 16:40:52.380
 3e8dc3bd-685c-4b9e-adff-62ab71474566 | Parisha        | pparisha_be24@thapar.edu   | user     | t          | 2026-11-19 16:37:58.275
 80b0cba6-05c8-4d9a-a8ef-40bdf341c64f | Anshul_X       | anshuljagota03@gmail.com   | user     | t          | 2026-11-19 17:27:43.475
 f3be5a4e-ba6c-4f34-8aba-ee606ae24035 | Kavish         | arorakavish05@gmail.com    | user     | t          | 2026-11-19 17:31:06.589
 d548a909-8940-4b86-9bb5-ae9d922a7e39 | kavish1        | arorakavish13@gmail.com    | user     | t          | 2026-11-19 17:55:47.951
(7 rows)
```

---

### 3.6 Query Algorithmic Problems Catalog
```sql
SELECT id, title, level, topics FROM problems LIMIT 5;
```
* **Expected Output:**
```text
                  id                  |    title    | level |      topics       
--------------------------------------+-------------+-------+-------------------
 335cd0df-030a-4927-8baa-08c7978d974a | 1. Two Sum  | Easy  | Array, Hash Table
 0a3e287e-ee07-48db-be99-18d97d8c6751 | 2. Two Sum2 | Easy  | Array, Hash Table
(2 rows)
```

---

### 3.7 Query Submissions & Verdicts
```sql
SELECT id, "userId", "problemId", status, language, "createdAt" FROM submissions LIMIT 5;
```
* **Evaluator Purpose**: Demonstrates tracking of user attempts, runtime verdicts (`Accepted`, `Wrong Answer`), and submission timestamps.

---

### 3.8 Demonstrate Live Data Insertion (Live Evaluation Test)
To show the evaluator that writes succeed in real time:
```sql
-- Insert a test discussion topic
INSERT INTO discussions (id, title, content, "authorUid", "problemId", "createdAt", "updatedAt")
VALUES (
  gen_random_uuid()::text,
  'Optimal Two-Pointer Approach',
  'Using a hash map gives O(N) time complexity and O(N) space.',
  'b93f4a3b-5f38-4ed1-aef1-fa31675b4dad',
  '335cd0df-030a-4927-8baa-08c7978d974a',
  NOW(),
  NOW()
);

-- Verify the inserted row
SELECT id, title, "authorUid" FROM discussions ORDER BY "createdAt" DESC LIMIT 1;
```

---

### 3.9 Disconnect from PostgreSQL CLI
```sql
\q
```
* Returns you to the Ubuntu terminal prompt (`ubuntu@ip-172-31-35-109:~$`).

---

## 4. Alternative Demonstration: DBeaver GUI via SSH Tunnel

If the evaluator prefers a visual GUI presentation:

### Step 4.1: Open DBeaver
1. Open DBeaver $\rightarrow$ Click **New Database Connection** $\rightarrow$ Select **PostgreSQL**.
2. **Main Tab**:
   - Host: `codearena-db.czc2suoc6g7v.ap-southeast-2.rds.amazonaws.com`
   - Port: `5432`
   - Database: `postgres`
   - Username: `postgres`
   - Password: `Kavisharora12`
3. **SSH Tab (Crucial)**:
   - Check **☑ Use SSH Tunnel**
   - Host/IP: `3.25.170.14`
   - Port: `22`
   - Username: `ubuntu`
   - Authentication Method: **Public Key**
   - Private Key: Browse to `codearena-key.pem`
4. Click **Test Connection** $\rightarrow$ Click **Finish**.

### Step 4.2: Show the Evaluator:
- Expand `postgres` $\rightarrow$ `Schemas` $\rightarrow$ `public` $\rightarrow$ `Tables`.
- Double-click `users` or `problems` $\rightarrow$ Click **Data** tab to show live rows.
- Click **ER Diagram** tab in DBeaver to show the evaluator the auto-generated visual relationship diagram between tables!

---

## 5. Prisma ORM CLI Commands (Application Layer)

Demonstrate how the Next.js application interacts with the Amazon RDS database:

### 5.1 Push Schema Updates to Cloud Database
```bash
npx prisma db push
```
* Synchronizes `prisma/schema.prisma` directly with Amazon RDS PostgreSQL without manual SQL migration files.

### 5.2 Generate Prisma Client Engine
```bash
npx prisma generate
```
* Compiles TypeScript query engine bindings for both local development and Docker Linux production (`debian-openssl-3.0.x`).

### 5.3 Launch Prisma Studio Web Visualizer
```bash
ssh -i "C:\Users\ASUS\Downloads\codearena-key.pem" -L 5555:localhost:5555 ubuntu@3.25.170.14 "cd ~/codearena && npx prisma studio --port 5555"
```
* Open `http://localhost:5555` in Chrome to display a visual web dashboard of all PostgreSQL tables.

---

## 6. Cloud Evaluation Q&A (Frequently Asked Questions by Evaluators)

### Q1: Why did you choose Amazon RDS PostgreSQL over NoSQL (like MongoDB or Firestore)?
> **Answer**: Competitive programming platforms require strict **ACID compliance** and relational integrity. A user's submission history, contest rankings, discussion comments, and problem test cases have direct foreign-key relationships. Using PostgreSQL ensures cascade deletes (e.g. deleting a user cleans up their votes/sessions) and prevents orphaned records.

### Q2: Why is RDS port 5432 blocked from the public internet?
> **Answer**: Exposing database ports directly to `0.0.0.0/0` invites brute-force attacks and SQL exploits. In accordance with the **AWS Well-Architected Security Pillar**, our RDS instance resides in a private security group that only accepts inbound traffic from our EC2 instance (`172.31.35.109 / 3.25.170.14`). External management is done securely via SSH tunneling.

### Q3: How does the application handle database connection pooling in production?
> **Answer**: In a containerized environment, creating a new database connection on every HTTP request can exhaust PostgreSQL's connection limits. CodeArena uses a single global Prisma Client instance with internal connection pooling, reusing connections across concurrent API routes.

### Q4: How is data protected at rest and in transit?
> **Answer**: 
> 1. **In Transit**: All connections between the Next.js Docker container and Amazon RDS use **TLS/SSL encryption** (enforced by the connection string `?schema=public&sslmode=prefer`).
> 2. **At Rest**: Amazon RDS storage is encrypted using AWS KMS (Key Management Service) standard AES-256 encryption.

### Q5: How do you monitor database health?
> **Answer**: Through **Amazon CloudWatch** and **Amazon RDS Performance Insights**, we monitor real-time CPU utilization, active database connections, read/write IOPS, and free storage space.
