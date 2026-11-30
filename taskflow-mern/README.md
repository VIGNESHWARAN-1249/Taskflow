# TaskFlow — MERN Task Management App

A full-stack task manager with JWT authentication, user-owned tasks, CRUD, search, filters, and a responsive dashboard.

## Requirements
- Node.js 18+
- MongoDB Atlas URI or local MongoDB

## 1. Backend setup
```bash
cd backend
copy .env.example .env
npm install
```
Edit `backend/.env` and set `MONGODB_URI` and a long random `JWT_SECRET`.

Start the API:
```bash
npm run dev
```
API runs at `http://localhost:5000`.

## 2. Frontend setup
Open a second terminal:
```bash
cd frontend
copy .env.example .env
npm install
npm run dev
```
Open the Vite URL shown (normally `http://localhost:5173`).

## Features
- Register and login with hashed passwords
- JWT-protected API routes
- Users can only access their own tasks
- Create, read, update, delete tasks
- Status, priority, due date, search and filters
- Responsive layout

## Notes
- Never commit `.env`.
- For production, set a strong `JWT_SECRET`, configure `CLIENT_URL`, and use HTTPS.
- This starter uses localStorage for the JWT to keep setup straightforward. For higher-security production deployments, consider httpOnly secure cookies plus CSRF protection.
