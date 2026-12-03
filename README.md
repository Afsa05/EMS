# TeamHub — Role-Based Access Management System

TeamHub is a full-stack MERN (MongoDB, Express.js, React, Node.js) internal company staff portal featuring JWT authentication, dynamic database-driven role-based access control (RBAC), backend pagination/search/filtering, and persistent light/dark themes.

---

## Features

- **JWT Authentication**: Secure login/logout with bcrypt password hashing, token expiration handling, invalid token detection, and immediate blocking of deactivated accounts.
- **Dynamic Role-Based Access Control (RBAC)**:
  - Default roles (`Admin`, `Manager`, `Employee`) seeded automatically with exact module permissions.
  - Admins can create custom roles and toggle **View**, **Create**, **Edit**, and **Delete** permissions per module (`Dashboard`, `User Management`, `Role Management`, `Leaves`, `Reports`, `Settings`, `My Profile`).
  - Permissions are read from MongoDB on every API request so role updates take effect immediately without re-login.
  - Protected routes and permission-driven collapsible sidebar on the frontend, backed by strict middleware enforcement on every API endpoint.
- **Leave Management**:
  - Employees, Managers, and Admins can apply for Casual, Sick, Paid, or Unpaid leave with date validation, automatic day calculation, overlap detection, and pending request cancellation.
  - Managers review (approve or reject with required comment) Employee requests; Admins review Manager requests and manage all requests.
  - Live pending request badge in the sidebar and Leave summary cards on the Dashboard.
- **User Management**: Full CRUD with MongoDB backend pagination (10 records per page), debounced search by name or email, role filter, unique email enforcement, and self-delete protection.
- **Dashboard & Reports**: Real-time counts (total users, total roles, active vs. inactive users), role/status charts, permission-based quick actions, and filterable breakdowns by role and department.
- **Polished UX & Error Handling**: Skeleton loaders, sticky table headers, live form validation, unsaved-changes confirmation on modals, breadcrumbs, user dropdown menu, ErrorBoundary fallback, and automatic embedded MongoDB fallback in development.
- **Settings & Profile**: Persistent application settings (`appName`, `defaultTheme`) and self-service profile updates (name, department, phone, optional password change; role is read-only).
- **Dark & Light Mode**: Persistent across refreshes via `localStorage` with zero theme flash on load, available on every page including Login.

---

## Project Structure

```text
EMS/
├── backend/
│   ├── src/
│   │   ├── config/         # Environment & MongoDB connection
│   │   ├── controllers/    # Route handlers per module
│   │   ├── middleware/     # JWT auth, RBAC authorize, centralized error handler
│   │   ├── models/         # Mongoose schemas (User, Role, Settings, Leave)
│   │   ├── routes/         # Express route definitions
│   │   ├── utils/          # Constants, validators, API response helpers, seed script
│   │   ├── app.js          # Express app setup
│   │   └── server.js       # Server bootstrap & auto-seed
│   ├── tests/              # API integration test suite (node:test + supertest + mongodb-memory-server)
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/            # Axios instance & endpoint modules
│   │   ├── components/
│   │   │   ├── layout/     # AppLayout, Sidebar, TopBar
│   │   │   └── ui/         # Button, Input, Select, Modal, ConfirmModal, Table, Pagination, etc.
│   │   ├── context/        # AuthContext, ThemeContext, ToastContext
│   │   ├── guards/         # ProtectedRoute, PublicOnlyRoute
│   │   ├── hooks/          # useAuth, useTheme, useToast, useDebounce
│   │   ├── pages/          # Login, Dashboard, Users, Roles, Leaves, Reports, Settings, Profile, 403, 404
│   │   └── utils/          # Constants, permission helpers, validators
│   ├── .env.example
│   ├── index.html          # Includes pre-render theme initializer
│   └── package.json
├── API_DOCS.md             # Full API endpoint documentation
└── README.md
```

---

## Prerequisites

- **Node.js** v18+ (tested with v22.13.1)
- **npm** v9+
- **MongoDB** (local MongoDB instance on `mongodb://127.0.0.1:27017/teamhub` or MongoDB Atlas URI)

---

## Setup & Running Locally

### 1. Backend Setup

```bash
cd backend
cp .env.example .env
npm install
```

Update `backend/.env` if you are using a custom `MONGODB_URI`, `JWT_SECRET`, or `CLIENT_URL`.

Run the seed script (optional — the server also auto-seeds on startup if roles/users are empty):

```bash
npm run seed
```

Start the backend development server:

```bash
npm run dev
```

The API server will run on `http://localhost:5000`.

### 2. Frontend Setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

The frontend app will run on `http://localhost:5173`.

---

## Demo Credentials

The seed script creates 3 default roles (`Admin`, `Manager`, `Employee`) and 15 sample staff accounts (including 2 inactive accounts for testing):

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@teamhub.com` | `Password@123` |
| **Manager** | `manager@teamhub.com` | `Password@123` |
| **Employee** | `employee@teamhub.com` | `Password@123` |

---

## Running Tests & Production Build

### Backend API Integration Tests

```bash
cd backend
npm test
```

Runs 13 end-to-end integration tests covering authentication, token expiry/invalidity, deactivated user blocking, RBAC enforcement, immediate permission updates, backend pagination + search + filter, role deletion rules, dashboard, reports, settings, profile updates, and Leave Management business rules using `mongodb-memory-server`.

### Frontend Production Build

```bash
cd frontend
npm run build
```

---

## Documentation

See [API_DOCS.md](./API_DOCS.md) for detailed API endpoints, permissions, query parameters, and example request/response payloads.
