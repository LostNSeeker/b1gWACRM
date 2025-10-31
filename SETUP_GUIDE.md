# WhatsApp CRM - Detailed Setup Guide

This guide will walk you through setting up the WhatsApp CRM system from scratch.

## Table of Contents
1. [System Requirements](#system-requirements)
2. [Database Setup](#database-setup)
3. [Application Setup](#application-setup)
4. [WhatsApp Configuration](#whatsapp-configuration)
5. [Production Deployment](#production-deployment)

## System Requirements

### Software Requirements
- **Node.js**: Version 18.x or higher
- **PostgreSQL**: Version 14.x or higher
- **npm** or **yarn**: Latest version
- **Git**: For version control

### Operating System
- Windows 10/11
- macOS 10.15+
- Linux (Ubuntu 20.04+ recommended)

### Hardware Requirements (Minimum)
- 2 GB RAM
- 10 GB free disk space
- Stable internet connection

## Database Setup

### Option 1: Local PostgreSQL

#### Install PostgreSQL

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

**macOS:**
```bash
brew install postgresql
brew services start postgresql
```

**Windows:**
Download and install from: https://www.postgresql.org/download/windows/

#### Create Database

```bash
# Switch to postgres user (Linux/macOS)
sudo -u postgres psql

# Or just open psql (Windows)
psql -U postgres

# In PostgreSQL console:
CREATE DATABASE whatsapp_crm;
CREATE USER whatsapp_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE whatsapp_crm TO whatsapp_user;
\q
```

### Option 2: Cloud Database

#### Using Supabase (Free Tier Available)
1. Go to https://supabase.com
2. Create a new project
3. Get your connection string from Project Settings > Database
4. Use this as your `DATABASE_URL`

#### Using Railway (Free Tier Available)
1. Go to https://railway.app
2. Create a new PostgreSQL database
3. Copy the connection string
4. Use as `DATABASE_URL`

## Application Setup

### 1. Clone and Install

```bash
# Navigate to your projects folder
cd ~/projects

# If cloning from git
git clone <your-repo-url>
cd whatsapp-crm

# Install dependencies
npm install
```

### 2. Environment Configuration

Create `.env` file in the root directory:

```env
# Database Configuration
DATABASE_URL="postgresql://whatsapp_user:your_secure_password@localhost:5432/whatsapp_crm"

# NextAuth Configuration
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="generate-this-with-openssl-rand-base64-32"

# WhatsApp Session Storage
WHATSAPP_SESSION_PATH="./.wwebjs_auth"

# Optional: OpenAI for advanced AI features
OPENAI_API_KEY=""
```

**Generate NEXTAUTH_SECRET:**
```bash
# On Linux/macOS
openssl rand -base64 32

# On Windows (PowerShell)
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
```

### 3. Database Migration

```bash
# Generate Prisma Client
npx prisma generate

# Run migrations
npx prisma migrate dev --name init

# Optional: View database in Prisma Studio
npx prisma studio
```

### 4. Start Development Server

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

## WhatsApp Configuration

### 1. Initial Setup

1. Open the application in your browser
2. Sign up for a new account
3. Navigate to the Dashboard
4. Click "Connect WhatsApp"

### 2. QR Code Scanning

1. A QR code will appear on screen
2. Open WhatsApp on your phone
3. Go to Settings > Linked Devices
4. Tap "Link a Device"
5. Scan the QR code displayed on screen
6. Wait for connection confirmation

### 3. Session Management

The WhatsApp session is stored in `.wwebjs_auth` folder. This contains:
- Authentication data
- Session cookies
- Browser data

**Important:**
- Don't delete this folder while connected
- Back up this folder to avoid re-scanning
- Add to `.gitignore` (already configured)

### 4. Testing the Connection

1. Send a test message from another WhatsApp account
2. Check if auto-responder triggers work
3. Try sending a message from the CRM

## Production Deployment

### Option 1: VPS Deployment (Recommended for WhatsApp)

WhatsApp Web requires a persistent connection, making VPS the best option.

#### 1. Set Up VPS

Choose a provider:
- DigitalOcean (Droplet)
- AWS EC2
- Google Cloud Compute Engine
- Linode
- Vultr

Minimum specs:
- 2 GB RAM
- 1 CPU core
- 25 GB SSD

#### 2. Server Setup (Ubuntu 22.04)

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# Install build tools (required for some npm packages)
sudo apt install -y build-essential

# Install Chromium dependencies (for Puppeteer/WhatsApp Web)
sudo apt install -y \
  chromium-browser \
  libx11-xcb1 \
  libxcomposite1 \
  libxdamage1 \
  libxrandr2 \
  libgbm1 \
  libasound2 \
  libpangocairo-1.0-0 \
  libatk1.0-0 \
  libatk-bridge2.0-0 \
  libcups2 \
  libxkbcommon0 \
  libxshmfence1

# Install PM2 globally
sudo npm install -g pm2
```

#### 3. Deploy Application

```bash
# Clone your repository
cd /var/www
sudo git clone <your-repo-url> whatsapp-crm
cd whatsapp-crm

# Install dependencies
sudo npm install

# Set up environment variables
sudo nano .env
# (Paste your production environment variables)

# Set up database
sudo -u postgres psql
CREATE DATABASE whatsapp_crm;
CREATE USER whatsapp_user WITH PASSWORD 'strong_password';
GRANT ALL PRIVILEGES ON DATABASE whatsapp_crm TO whatsapp_user;
\q

# Run migrations
npx prisma migrate deploy
npx prisma generate

# Build the application
npm run build

# Start with PM2
pm2 start npm --name "whatsapp-crm" -- start
pm2 save
pm2 startup

# Check status
pm2 status
pm2 logs whatsapp-crm
```

#### 4. Set Up Nginx (Reverse Proxy)

```bash
# Install Nginx
sudo apt install -y nginx

# Create Nginx configuration
sudo nano /etc/nginx/sites-available/whatsapp-crm

# Add this configuration:
```

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Enable the site
sudo ln -s /etc/nginx/sites-available/whatsapp-crm /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

#### 5. Set Up SSL (Optional but Recommended)

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal is set up automatically
sudo systemctl status certbot.timer
```

### Option 2: Vercel Deployment (Frontend Only)

**Note**: WhatsApp Web client won't work on Vercel due to serverless limitations. You'll need a separate VPS for the WhatsApp service.

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel

# Set environment variables in Vercel dashboard
# Follow prompts to complete deployment
```

## Maintenance

### Regular Updates

```bash
# Update application
cd /var/www/whatsapp-crm
git pull
npm install
npm run build
pm2 restart whatsapp-crm
```

### Database Backups

```bash
# Create backup
pg_dump -U whatsapp_user whatsapp_crm > backup_$(date +%Y%m%d).sql

# Restore backup
psql -U whatsapp_user whatsapp_crm < backup_20240101.sql
```

### Monitoring

```bash
# Check application logs
pm2 logs whatsapp-crm

# Check system resources
htop

# Check disk space
df -h

# Monitor WhatsApp connection
pm2 monit
```

## Troubleshooting

### WhatsApp Won't Connect

```bash
# Stop the application
pm2 stop whatsapp-crm

# Clear WhatsApp session
rm -rf .wwebjs_auth

# Restart application
pm2 start whatsapp-crm

# Check logs
pm2 logs whatsapp-crm
```

### Database Connection Issues

```bash
# Check if PostgreSQL is running
sudo systemctl status postgresql

# Test connection
psql -U whatsapp_user -d whatsapp_crm -h localhost

# Check connection string in .env
cat .env | grep DATABASE_URL
```

### High Memory Usage

```bash
# Restart application
pm2 restart whatsapp-crm

# Check memory
free -m

# If needed, add swap space
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
```

## Security Best Practices

1. **Keep dependencies updated:**
```bash
npm audit
npm update
```

2. **Use strong passwords** for database and admin accounts

3. **Enable firewall:**
```bash
sudo ufw allow 22
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
```

4. **Regular backups** of database and WhatsApp session

5. **Monitor logs** for suspicious activity

6. **Use HTTPS** in production (SSL certificate)

## Support

If you encounter issues:
1. Check the logs: `pm2 logs whatsapp-crm`
2. Review this guide
3. Check GitHub issues
4. Open a new issue with error details

---

**Next Steps:**
- Complete the initial setup
- Connect your WhatsApp account
- Add your first contacts
- Create a test campaign
- Set up auto-responder rules

Good luck with your WhatsApp CRM! 🚀

