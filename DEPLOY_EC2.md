# Deploy CodeArena to AWS EC2

This setup runs the Next.js app in Docker on an Ubuntu AWS EC2 instance connected to Amazon RDS PostgreSQL and Amazon Cognito.

## 1. Prepare the EC2 instance

Use a supported Ubuntu LTS AMI. Attach an Elastic IP for a stable public IP.

In the instance Security Group, allow:
- TCP 80 and 443 from the internet.
- TCP 22 only from your trusted IP address (or use AWS Systems Manager Session Manager).

Install Docker Engine, Docker Compose plugin, and Nginx. Then clone the repository onto the instance.

## 2. Configure AWS Environment Variables

Create `.env.production` from `.env.production.example`, then fill in your AWS services configuration:

```env
# Amazon RDS PostgreSQL Database Connection
DATABASE_URL=postgresql://postgres:PASSWORD@codearena-db.czc2suoc6g7v.ap-southeast-2.rds.amazonaws.com:5432/postgres?schema=public

# Amazon Cognito Authentication
COGNITO_REGION=ap-southeast-2
COGNITO_USER_POOL_ID=ap-southeast-2_xxxxxxxxx
COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx
NEXT_PUBLIC_COGNITO_REGION=ap-southeast-2
NEXT_PUBLIC_COGNITO_USER_POOL_ID=ap-southeast-2_xxxxxxxxx
NEXT_PUBLIC_COGNITO_CLIENT_ID=xxxxxxxxxxxxxxxxxxxxxxxxxx

# External API Keys
RESEND_API_KEY=your-resend-api-key
GEMINI_API_KEY=your-gemini-api-key
```

## 3. Build and Start the Application

From the project root on EC2:

```bash
sudo docker compose --env-file .env.production up -d --build
sudo docker compose ps
curl -I http://127.0.0.1:3000
```

## 4. Configure Nginx Reverse Proxy & HTTPS

1. Place the Nginx configuration (`nginx/kavisharora.in.conf`) in `/etc/nginx/sites-available/` and link to `/etc/nginx/sites-enabled/`.
2. Run `./setup-ssl.sh` to obtain Certbot Let's Encrypt certificates.
3. Reload Nginx (`sudo systemctl reload nginx`).

## 5. Verify the Deployment

Check application logs with:
```bash
sudo docker compose logs -f app
```
