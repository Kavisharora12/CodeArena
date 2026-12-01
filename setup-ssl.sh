#!/usr/bin/env bash
set -e

echo "=== 1. Inspecting OS and Installed Web Servers ==="
grep -E '^(PRETTY_NAME)=' /etc/os-release || true
echo -n "Nginx status: "
which nginx 2>/dev/null || echo "Not installed"
echo -n "Apache status: "
which apache2 2>/dev/null || echo "Not installed"

if which apache2 >/dev/null 2>&1; then
    echo "Disabling Apache to free ports 80/443 for Nginx..."
    sudo systemctl stop apache2 || true
    sudo systemctl disable apache2 || true
fi

echo "=== 2. Ensuring Nginx & Certbot are installed ==="
sudo apt update -y
sudo apt install -y nginx certbot python3-certbot-nginx

echo "=== 3. Deploying Nginx configuration for kavisharora.in ==="
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
sudo cp "${SCRIPT_DIR}/nginx/kavisharora.in.conf" /etc/nginx/sites-available/kavisharora.in
sudo ln -sf /etc/nginx/sites-available/kavisharora.in /etc/nginx/sites-enabled/kavisharora.in
sudo rm -f /etc/nginx/sites-enabled/default

echo "=== 4. Validating Nginx configuration ==="
sudo nginx -t
sudo systemctl enable nginx
sudo systemctl restart nginx

echo "=== 5. Obtaining Let's Encrypt SSL Certificate & configuring HTTPS redirect ==="
sudo certbot --nginx \
    -d kavisharora.in \
    -d www.kavisharora.in \
    --redirect \
    --agree-tos \
    --register-unsafely-without-email \
    --non-interactive || \
sudo certbot --nginx \
    -d kavisharora.in \
    -d www.kavisharora.in \
    --redirect \
    --agree-tos \
    -m admin@kavisharora.in \
    --non-interactive

echo "=== 6. Reloading Nginx with new SSL certificate ==="
sudo nginx -t
sudo systemctl reload nginx

echo "=== 7. Verifying local HTTPS response ==="
curl -I -k https://127.0.0.1 -H "Host: kavisharora.in" || true

echo "=========================================================="
echo "SUCCESS! HTTPS is configured and active for:"
echo "  👉 https://kavisharora.in"
echo "  👉 https://www.kavisharora.in"
echo "HTTP traffic on port 80 will automatically redirect to HTTPS."
echo "=========================================================="
