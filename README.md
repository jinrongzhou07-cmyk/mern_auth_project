# MERN JWT Authentication Project

A local MERN authentication app based on the supplied freeCodeCamp guide: MongoDB, Express, React (Create React App), Node.js, bcrypt, JWT, cookies, and protected user verification. Both the server and the client are written in TypeScript.

## Requirements
- Node.js LTS and npm
- MongoDB Community Server running locally, or a MongoDB Atlas connection string
- VS Code (recommended)

## 1. Configure the backend
Open a terminal in `server`:
```bash
npm install
```
Copy `.env.example` to `.env` and set a long random `TOKEN_KEY`.
The default local database URL is `mongodb://127.0.0.1:27017/mern_jwt_auth`.

Start the API (runs the TypeScript directly with `tsx` and reloads on change):
```bash
npm run dev
```
API: http://localhost:4000

Other server scripts:
- `npm test` — Jest unit tests (via `ts-jest`)
- `npm run typecheck` — check types without building
- `npm run build` then `npm start` — compile to `dist/` and run the compiled server (production)

## 2. Configure the frontend
Open a second terminal in `client`:
```bash
npm install
npm start
```
React: http://localhost:3000

## 3. Try it
1. Open http://localhost:3000/signup
2. Create an account using a username, email, and password.
3. Log in at `/login`.
4. The app verifies the JWT-backed session and displays the protected home page.
5. Use Logout to clear the authentication cookie.

## API
- `POST /signup` — `{ "username": "...", "email": "...", "password": "..." }`
- `POST /login` — `{ "email": "...", "password": "..." }`
- `POST /` — checks the JWT cookie and returns the signed-in user's username
- `POST /logout` — clears the cookie
- `GET /health` — API health check

## Notes
- This project uses an HttpOnly cookie, which is safer than exposing a JWT to browser JavaScript. The original article's cookie example sets `httpOnly: false`; this project intentionally improves that setting.
- For local HTTP development, `secure` is false. Set `secure: true` behind HTTPS in production.
- Add CSRF protection and rate limiting before deploying publicly.
