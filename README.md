# Homevilla CRM — Unified Real Estate Management Ecosystem

**Homevilla Realty Pvt. Ltd.** centralized real estate CRM, mobile-responsive field application, and public property portal powered by **one frontend project, one central backend, one database, and one authentication system**.

---

## Architecture Overview

- **Frontend (`frontend/`)**: React 19 + Vite + React Router DOM + Tailwind CSS v4 + Lucide React + Axios
  - **Public Property Website (`/`, `/properties`, `/properties/:slug`, `/about`, `/contact`)**: Displays only `APPROVED` and `PUBLISHED` properties and captures enquiries straight into the CRM.
  - **Mobile-Responsive Field Interface (`/field/*`)**: Touch-friendly field workflow for property capture with camera/photo uploads, assigned leads, site visit check-ins, and attendance.
  - **Internal Web CRM (`/admin/*`)**: Role-gated sidebar & navbar with Dark Mode (default `#0B0D10`) and Light Mode (`#F7F8FA`) theme toggle persisted in `localStorage`.
- **Central Backend (`backend/`)**: Node.js + Express 5 + MongoDB/Mongoose (MVC + Repository + Service Layers)
  - **PostgreSQL Migration Readiness**: All Mongoose queries are encapsulated strictly in `backend/src/repositories/`. Controllers stay thin and delegate business logic to `backend/src/services/`. Every model uses `baseSchemaPlugin` to normalize `_id` to string `id` and separate approval, availability, and publishing states.
  - **Security**: bcrypt password hashing, JWT authentication, backend permission-based RBAC (`src/config/permissions.js`), rate limiting on auth and public enquiry endpoints, Multer upload MIME validation, and private auth-gated storage for confidential documents (`GET /api/v1/documents/:id/download`).

---

## Adapter & Integration Status

| Integration | Status | Behavior |
|---|---|---|
| WordPress / Houzez Publishing | `SIMULATED` | Approves only `APPROVED` properties, generates simulated WP ID & public URL, logs `WebsiteSyncLog`. Real WordPress REST remains disabled until credentials are configured. |
| WhatsApp Business API | `NOT_CONFIGURED` (`MOCK`) | Logs outbound draft messages locally with status `NOT_CONFIGURED`; does not claim real WhatsApp delivery. |
| AI Lead Qualification & n8n | `NOT_CONFIGURED` (`STUB`) | Generates offline employee-reviewable draft summaries; zero external API calls. |

---

## Demo Login Credentials

Password for all demo accounts: **`Homevilla@123`**

| Role | Email | Recommended Entry |
|---|---|---|
| Field Agent | `field@homevilla.in` | `/field` |
| Office Admin | `admin@homevilla.in` | `/admin` |
| Director | `director@homevilla.in` | `/admin` |
| Sales Manager | `manager@homevilla.in` | `/admin` |
| Sales Executive | `sales@homevilla.in` | `/admin` |
| Telecaller | `telecaller@homevilla.in` | `/admin` |
| Property Manager | `propertymgr@homevilla.in` | `/admin` |
| Customer Support | `support@homevilla.in` | `/admin` |
| Super Admin | `superadmin@homevilla.in` | `/admin` |

---

## Setup & Running Locally

### 1. Backend
```bash
cd backend
npm install
npm run seed        # Populates initial Homevilla demo data
npm run dev         # Starts central API on http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev         # Starts Vite app on http://localhost:5173
```

---

## Priority End-to-End Demo Workflow

1. Sign in at `/login` as **Field Agent** (`field@homevilla.in`) → opens `/field`.
2. Tap **Add Property** (`/field/properties/new`), enter property details, upload photos, and tap **Submit for Approval** (`PENDING_APPROVAL`).
3. Sign in as **Office Admin** (`admin@homevilla.in`) → open **Property Approvals** (`/admin/property-approvals`), review photos & owner details, click **Approve**, then **Publish to Website (Simulated)**.
4. Visit `/properties`, open the newly published property detail page, and submit the **Enquiry Form**.
5. Return to `/admin/leads` and `/admin` Dashboard to verify the automatic `WEBSITE` lead (`NEW`), property linkage, notification, and activity timeline entry.
