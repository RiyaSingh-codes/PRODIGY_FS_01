# Secure User Authentication

A secure user authentication system built with Node.js, Express and MongoDB. Users can sign up, log in securely and access protected routes only after successful authentication.

## Features
- User signup and login
- Password hashing with bcrypt (plain passwords are never stored)
- JWT (JSON Web Token) based session management
- Protected routes: access is denied without a valid token
- Role-based access control (admin and user)
- Input validation and duplicate email prevention

## Tech Stack
- Backend: Node.js, Express
- Database: MongoDB Atlas (Mongoose)
- Security: bcryptjs, jsonwebtoken
- Frontend: HTML, CSS, JavaScript

## How Authentication Works
1. A user signs up. The password is hashed with bcrypt before being saved.
2. On login, the password is checked against the stored hash.
3. If it matches, the server returns a signed JWT valid for 1 day.
4. The frontend sends this token with every request.
5. Middleware verifies the token. Admin-only routes also check the user's role.

## API Endpoints
| Method | Route | Access | Description |
|--------|-------|--------|-------------|
| POST | /auth/signup | Public | Create an account |
| POST | /auth/login | Public | Log in and receive a token |
| GET | /employees | Logged-in users | View the protected data |
| POST, PUT, DELETE | /employees | Admin only | Manage the protected data |

## Roles
- The first account created becomes the **admin**.
- Every account after that is a normal **user** with read-only access.

## Setup
1. Clone the repository and run `npm install`
2. Create a `.env` file in the project root:
   ```
   MONGO_URI=your_mongodb_connection_string
   JWT_SECRET=your_secret_key
   ```
3. Run `node server.js`
4. Open `http://localhost:3000/login.html`

## Note
This authentication module is also used in my Employee Management System project (Task-02).