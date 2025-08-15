# MERN Collaborative Task Manager (Starter)

Features:
- JWT Auth (register/login)
- Tasks CRUD (title, description, status, dueDate)
- Real-time updates via Socket.io (create/update/delete)
- Simple React UI (Vite)

## Quick Start

### 1) Backend
```bash
cd server
cp .env.example .env
# Update MONGO_URI if needed
npm install
npm run dev
```
API runs at http://localhost:5000

### 2) Frontend
Open a new terminal:
```bash
cd client
cp .env.example .env
npm install
npm run dev
```
App at http://localhost:5173

### Notes
- Ensure MongoDB is running locally (or change MONGO_URI to Atlas).
- CORS is configured to allow the Vite dev server (http://localhost:5173).
- In production, set `CLIENT_ORIGIN` to your deployed frontend URL.
