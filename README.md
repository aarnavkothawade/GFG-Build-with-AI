# Collections — Luxury Fashion Platform

A full-stack luxury e-commerce demo built with **FastAPI** (backend) and **vanilla HTML/CSS/JS** (frontend), deployable as two independent Cloud Run services.

---

## Project Structure

```
BWAI GFG/
├── backend/
│   ├── main.py          # FastAPI application
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── index.html       # Shop page
│   ├── about.html
│   ├── contact.html
│   ├── checkout.html
│   ├── style.css
│   ├── script.js
│   ├── config.js        # Runtime API URL injection
│   ├── nginx.conf       # Nginx config for Cloud Run
│   ├── images/
│   └── Dockerfile
├── docker-compose.yml   # Local full-stack testing
├── .env.example
└── .gitignore
```

---

## Local Development (Docker Compose)

```bash
# 1. Copy environment template
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY

# 2. Start both services
docker-compose up --build

# Frontend: http://localhost:3000
# Backend:  http://localhost:8000/docs
```

> **Note:** `config.js` in the frontend sets `API_BASE_URL = "REPLACE_WITH_BACKEND_URL"`.  
> For local Docker testing, update that placeholder to `http://localhost:8000`.  
> For production, replace it with your deployed backend Cloud Run URL.

---

## Deploying to Google Cloud Run

### Prerequisites
- [gcloud CLI](https://cloud.google.com/sdk/docs/install) installed & authenticated
- A GCP project with billing enabled

### Step 1 — Deploy the Backend

```bash
cd backend

gcloud run deploy collections-backend \
  --source . \
  --region europe-west1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=<YOUR_KEY>,ALLOWED_ORIGINS=https://collections-frontend-<hash>-ew.a.run.app
```

Copy the **Service URL** printed at the end (e.g. `https://collections-backend-xxxx.run.app`).

### Step 2 — Set the Backend URL in config.js

```bash
# Replace the placeholder with the real backend URL
sed -i 's|REPLACE_WITH_BACKEND_URL|https://collections-backend-xxxx.run.app|g' ../frontend/config.js
```
On Windows PowerShell:
```powershell
(Get-Content ..\frontend\config.js) -replace 'REPLACE_WITH_BACKEND_URL','https://collections-backend-xxxx.run.app' | Set-Content ..\frontend\config.js
```

### Step 3 — Deploy the Frontend

```bash
cd ../frontend

gcloud run deploy collections-frontend \
  --source . \
  --region europe-west1 \
  --allow-unauthenticated
```

Copy the frontend **Service URL** and update `ALLOWED_ORIGINS` on the backend if needed:

```bash
gcloud run services update collections-backend \
  --region europe-west1 \
  --update-env-vars ALLOWED_ORIGINS=https://collections-frontend-xxxx.run.app
```

---

## Environment Variables

| Variable | Service | Description |
|---|---|---|
| `GEMINI_API_KEY` | Backend | Google Gemini API key for AI concierge |
| `ALLOWED_ORIGINS` | Backend | Comma-separated frontend URL(s) for CORS |
| `PORT` | Backend | Injected automatically by Cloud Run (default 8080) |
