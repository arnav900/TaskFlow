# Task Board — COP290 Assignment 2

A full-stack project management and issue-tracking application inspired by Jira, built with TypeScript, React, Express, and SQLite (via Prisma).

---

## Tech Stack

| Layer      | Technology                                      |
|------------|-------------------------------------------------|
| Frontend   | React 18, Vite, TypeScript, CSS Modules         |
| Backend    | Express.js 5, TypeScript, Node.js               |
| Database   | SQLite (via Prisma ORM + better-sqlite3)        |
| Auth       | JWT (access + refresh tokens), bcrypt           |
| Drag & Drop| Native HTML Drag and Drop API                   |
| Testing    | Jest, ts-jest                       |
| Linting    | ESLint, Prettier                                |

---

## Project Structure
```
assignment2/
├── backend/
│   ├── node_modules/
│   ├── prisma/
│   │   ├── schema.prisma          # Database schema
│   │   ├── migrations/            # Prisma migration history
│   │   └── dev.db                 # SQLite database file
│   ├── src/
│   │   ├── config/
│   │   │   └── db.ts              # Prisma client setup
│   │   ├── controllers/           # Route handler logic
│   │   ├── middleware/
│   │   │   └── auth.middleware.ts # JWT verification middleware
│   │   └── routes/                # Express routers
│   ├── .env                       # Environment variables
│   ├── .gitignore
│   ├── package.json
│   ├── prisma.config.ts
│   └── tsconfig.json
│
├── frontend/
│   ├── node_modules/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   │   └── authContext.tsx    # React Context for auth state
│   │   ├── pages/                 # Page-level components
│   │   ├── styles/                # CSS Modules (scoped styles)
│   │   └── utils/
│   │       └── fetchWithAuth.ts   # Authenticated fetch helper
│   ├── .gitignore
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── README.md
│   ├── tsconfig.app.json
│   ├── tsconfig.json
│   ├── tsconfig.node.json
│   └── vite.config.ts
│
└── package-lock.json
```
---

## Prerequisites

- **Node.js** v18 or higher
- **npm** v9 or higher

---

## Setup & Installation

### 1. Clone the repository

```bash
git clone <https://github.com/Raghavagg05/cop290-assignment 2>
cd assignment2
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

Create a `.env` file in the root directory (see [Environment Variables](#environment-variables) below).

### 4. Set up the database

Run Prisma migrations to initialise the SQLite database:

```bash
npx prisma migrate deploy
```

To generate the Prisma client (if not already generated):

```bash
npx prisma generate
```

---

### Creating a Global Admin
 
There is no signup flow for Global Admins — all users who register through the website are assigned the `STANDARD_USER` role by default. To promote a user to `GLOBAL_ADMIN`:
 
1. Register the user normally at `http://localhost:5173`.
2. In a separate terminal (from the `backend/` directory), open Prisma Studio:
 
```bash
npx prisma studio
```
 
3. Prisma Studio will open in your browser at `http://localhost:5555`.
4. Navigate to the **User** table, find the user you registered, and change their `globalRole` field from `STANDARD_USER` to `GLOBAL_ADMIN`.
5. Save the change. That user can now create projects and manage all other users.
 
---

## Running the Application

### Backend (runs on port 5000)

```bash
npm run dev
```

This uses `ts-node-dev` with `--respawn` for hot-reloading during development.

### Frontend (runs on port 5173)

In a separate terminal, navigate to the frontend directory and start the Vite development server:

```bash
cd frontend
npm run dev
```

Once both servers are running, open your browser at:

```
http://localhost:5173
```

### Running Tests

```bash
npm test
```

---

## Environment Variables

Create a `.env` file in the root of the project with the following variables:

```env
# JWT secrets — use long, random strings in production
ACCESS_TOKEN_SECRET=your_access_token_secret_here
REFRESH_TOKEN_SECRET=your_refresh_token_secret_here

# Token expiry
ACCESS_TOKEN_EXPIRY=15m
REFRESH_TOKEN_EXPIRY=7d

# Database (Prisma uses this automatically for SQLite)
DATABASE_URL="file:./prisma/dev.db"
```

---

## Database

The application uses **SQLite** via Prisma ORM with the `better-sqlite3` adapter for a lightweight, zero-config database.

### Schema Overview

| Model               | Description                                      |
|---------------------|--------------------------------------------------|
| `User`              | Registered users with global roles               |
| `RefreshToken`      | Persisted refresh tokens for session management  |
| `Project`           | Top-level project containers                     |
| `ProjectMembership` | Many-to-many: users ↔ projects with roles        |
| `Board`             | Kanban board belonging to a project              |
| `Column`            | Ordered columns within a board (with WIP limits) |
| `Issue`             | Tasks, Stories, and Bugs (supports parent-child) |
| `Comment`           | Threaded comments on issues with rich text       |
| `AuditLog`          | Immutable audit trail of issue events            |
| `Notification`      | Persistent in-app notifications                  |

### Roles

**Global Roles:**
- `GLOBAL_ADMIN` — Can create projects and manage all users
- `STANDARD_USER` — Default role for registered users

**Project-Level Roles:**
- `PROJECT_ADMIN` — Full project access including board/workflow management
- `PROJECT_MEMBER` — Can create and edit tasks
- `PROJECT_VIEWER` — Read-only access

---

## API Documentation

The backend runs at `http://localhost:5000`. All routes are prefixed with `/api`.

### Authentication — `/api/auth`

| Method | Endpoint    | Auth Required | Description                        |
|--------|-------------|---------------|------------------------------------|
| POST   | `/register` | No            | Register a new user                |
| POST   | `/login`    | No            | Login and receive tokens in cookies|
| POST   | `/refresh`  | No            | Refresh the access token           |
| POST   | `/logout`   | No            | Logout and invalidate refresh token|
| GET    | `/me`       | Yes           | Verify token and return user ID    |

### Users — `/api/users`

| Method | Endpoint | Auth Required | Description              |
|--------|----------|---------------|--------------------------|
| GET    | `/me`    | Yes           | Get current user profile |
| PATCH  | `/me`    | Yes           | Update profile / avatar  |

### Projects — `/api/projects`

| Method | Endpoint                        | Auth Required | Description                        |
|--------|---------------------------------|---------------|------------------------------------|
| GET    | `/`                             | Yes           | Get all projects for current user  |
| POST   | `/`                             | Yes           | Create a new project               |
| GET    | `/:projectId`                   | Yes           | Get a single project               |
| PUT    | `/:projectId`                   | Yes           | Update project details             |
| POST   | `/:projectId/members`           | Yes           | Add a member to a project          |
| GET    | `/:projectId/members`           | Yes           | List all project members           |
| PATCH  | `/:projectId/archive`           | Yes           | Archive a project                  |
| PATCH  | `/:projectId/unarchive`         | Yes           | Unarchive a project                |
| GET    | `/:projectId/search`            | Yes           | Search users (for adding members)  |

### Boards — `/api/projects/:projectId/boards`

| Method | Endpoint                                 | Auth Required | Description                    |
|--------|------------------------------------------|---------------|--------------------------------|
| POST   | `/`                                      | Yes           | Create a board in a project    |
| GET    | `/:boardId`                              | Yes           | Get board with columns & issues|
| PATCH  | `/reorderColumns`                        | Yes           | Reorder columns on a board     |
| POST   | `/:boardId/addColumn`                    | Yes           | Add a new column to a board    |
| PATCH  | `/:boardId/columns/:columnId`            | Yes           | Rename a column                |
| DELETE | `/:boardId/columns/:columnId`            | Yes           | Delete a column                |
| PATCH  | `/:boardId/columns/:columnId/wipLimit`   | Yes           | Update a column's WIP limit    |
| PATCH  | `/:boardId`                              | Yes           | Update board metadata          |

### Issues — `/api/issues`

| Method | Endpoint                                          | Auth Required | Description                        |
|--------|---------------------------------------------------|---------------|------------------------------------|
| POST   | `/`                                               | Yes           | Create a new issue                 |
| GET    | `/board/:boardId`                                 | Yes           | Get all issues for a board         |
| GET    | `/:issueId/activity`                              | Yes           | Get activity timeline for an issue |
| PATCH  | `/:issueId`                                       | Yes           | Edit an issue (status, priority, etc.) |
| PATCH  | `/:issueId/assign`                                | Yes           | Assign/unassign an issue           |
| DELETE | `/:issueId`                                       | Yes           | Delete an issue                    |
| PUT    | `/boards/:boardId/columns/:columnId/reorder`      | Yes           | Reorder issues within a column     |

### Comments — `/api/issues/:issueId/comments`

| Method | Endpoint         | Auth Required | Description               |
|--------|------------------|---------------|---------------------------|
| POST   | `/`              | Yes           | Add a comment to an issue |
| GET    | `/`              | Yes           | Get all comments for issue|
| PATCH  | `/:commentId`    | Yes           | Edit own comment          |
| DELETE | `/:commentId`    | Yes           | Delete own comment        |

### Notifications — `/api/notifications`

| Method | Endpoint                    | Auth Required | Description                    |
|--------|-----------------------------|---------------|--------------------------------|
| GET    | `/`                         | Yes           | Get all notifications for user |
| PATCH  | `/:notificationId/read`     | Yes           | Mark a notification as read    |

---

## Features

- **Authentication** — JWT-based auth with access tokens (HTTP-only cookies) and a refresh token mechanism. Passwords hashed with bcrypt.
- **Role-Based Access Control** — Global admin and per-project roles (Admin, Member, Viewer) enforced on all endpoints.
- **Projects** — Create, update, archive, and manage members across multiple projects.
- **Kanban Boards** — Each project supports multiple boards with fully customisable columns, WIP limits, and drag-and-drop reordering using the native HTML Drag and Drop API.
- **Issues** — Hierarchical task types (Story → Task / Bug) with full CRUD, priority levels, assignees, due dates, and status transitions.
- **Audit Trail** — Every status change, assignee change, and comment event is persisted in an immutable `AuditLog`.
- **Comments** — Threaded comment system with rich text support and `@username` mention notifications.
- **Notifications** — Persistent in-app notifications for assignments, status changes, and mentions. Polling-based delivery with a notification centre in the UI.
- **User Profiles** — Editable name, username, and avatar (base64 upload).

