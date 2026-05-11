# NASO — Intelligent Breath Monitoring

> A smart mobile health system that combines continuous monitoring + intelligent signal processing + health analytics for mouth breathing.

---

## 📁 Project Structure

```
naso/
├── public/                   # Frontend (served by Express)
│   ├── index.html            # Landing page
│   ├── login.html            # Login page
│   ├── signup.html           # Registration page
│   ├── dashboard.html        # User dashboard
│   ├── css/
│   │   ├── style.css         # Main stylesheet
│   │   ├── auth.css          # Auth pages styles
│   │   └── dashboard.css     # Dashboard styles
│   └── js/
│       ├── main.js           # Landing page interactions
│       ├── auth.js           # Login/signup logic
│       └── dashboard.js      # Dashboard logic
├── models/
│   └── User.js               # Mongoose User model
├── routes/
│   └── auth.js               # Auth API routes
├── server.js                 # Express entry point
├── package.json
├── .env.example              # Environment variable template
├── .gitignore
└── README.md
```

---

## 🚀 Quick Start

### 1. Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)

### 2. Install dependencies
```bash
cd naso
npm install
```

### 3. Set up environment
```bash
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
```

### 4. Start MongoDB (local)
```bash
# macOS/Linux
mongod

# Windows
net start MongoDB
```

### 5. Run the server
```bash
# Development (with hot reload)
npm run dev

# Production
npm start
```

### 6. Open in browser
```
http://localhost:3000
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create new account |
| POST | `/api/auth/login` | Sign in |
| GET  | `/api/auth/me` | Get current user (JWT required) |
| GET  | `/api/health` | Server health check |

### Register Request Body
```json
{
  "firstName": "Arjun",
  "lastName": "Kumar",
  "email": "arjun@example.com",
  "password": "securepassword123"
}
```

### Login Request Body
```json
{
  "email": "arjun@example.com",
  "password": "securepassword123"
}
```

---

## 🌐 Deploy to Production

### Render / Railway
1. Push to GitHub
2. Connect repo to Render/Railway
3. Set environment variables in the dashboard
4. Use MongoDB Atlas for cloud database

### Environment Variables for Production
```
PORT=3000
MONGO_URI=mongodb+srv://...
JWT_SECRET=your_very_long_random_secret
NODE_ENV=production
CLIENT_URL=https://yourdomain.com
```

---

## 🛡️ Security Features
- Passwords hashed with bcrypt (12 rounds)
- JWT authentication
- Rate limiting on auth routes (10 requests / 15 min)
- Helmet.js security headers
- Input validation with Mongoose

---

Built with ❤️ by NASO Health Technologies
