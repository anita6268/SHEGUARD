# SHEGUARD

### Safety Journey Intelligence Platform

> Start a journey. Stay connected. Check in. Get help when you need it.

---

## 1. Project Overview

SHEGUARD is a full-stack women's safety web application that manages a woman's complete **safety journey** — from start to safe arrival. Unlike basic SOS apps, SHEGUARD introduces **Safety Journey Intelligence**: a proactive system that monitors check-ins, guardian connectivity, and transparent safety states throughout a journey.

## 2. Problem Statement

Women traveling alone often lack a structured way to stay connected with trusted contacts during their journey. Existing safety apps focus only on reactive SOS buttons. SHEGUARD proactively monitors the entire journey, escalates missed check-ins, and keeps guardians informed in real time.

## 3. Unique Concept: Safety Journey Intelligence

SHEGUARD manages a complete safety journey lifecycle:

```
START → MONITOR → CHECK-IN → RISK/STATUS CHANGE → ATTENTION → ESCALATION → SAFE ARRIVAL
```

The system calculates a transparent safety status from observable application events and configured rules. It does **not** predict crime or guarantee safety.

## 4. Features

- **User Authentication** — Register, login, JWT-based sessions, password change
- **Dashboard** — Shield status, active journey, quick actions, community alerts, emergency resources
- **Safety Journey** — Create, start, monitor, complete, or cancel journeys with configurable check-in intervals
- **Live Journey Monitor** — Real-time journey tracking with Socket.io
- **Check-in System** — "I'm Safe", "Need Help", and "SOS" options with configurable intervals (15/20/30/60 min)
- **Missed Check-in Escalation** — Grace period → warning → attention needed → guardian notification
- **Shield Status** — Visual safety state indicator (Safe / Check-in Required / Attention Needed / Emergency)
- **Shield Mode** — Simplified mobile-first safety monitoring interface
- **SOS System** — Press-and-hold SOS with geolocation, emergency record creation, guardian notification
- **Guardian System** — Add, edit, delete, set primary, enable/disable trusted contacts
- **Guardian Dashboard** — Real-time monitoring of authorized journeys with live updates
- **Journey Timeline** — Complete event history for every journey
- **Location System** — Browser geolocation with permission handling and graceful fallbacks
- **Safety Map** — Location display with community reports (graceful fallback without map API)
- **Community Reports** — Submit and view safety reports with categories and severity
- **Emergency Resources** — Configurable emergency contact numbers with tel: links
- **Fake Call** — Simulated incoming call for safety situations (clearly simulated, no real call)
- **Safety History** — Completed/cancelled journeys and event history with date filters
- **Dark/Light Mode** — Full theme support
- **Responsive Design** — Desktop sidebar + mobile bottom navigation

## 5. Tech Stack

### Frontend
- React.js 18
- Vite 5
- Tailwind CSS 3 + DaisyUI
- React Router DOM 6
- Axios
- Zustand (state management)
- Socket.io-client
- Framer Motion (animations)
- Lucide React (icons)

### Backend
- Node.js + Express.js
- MongoDB + Mongoose
- Socket.io
- JWT authentication + bcryptjs
- Helmet, CORS, express-rate-limit
- Zod (validation)
- dotenv

## 6. Architecture

```
Frontend (React/Vite)  ←→  Backend (Express API)  ←→  MongoDB
                    ↕
              Socket.io (real-time)
```

- Frontend handles UI, routing, and API calls via service layer
- Backend follows: routes → controllers → services → models
- Socket.io handles real-time journey updates and guardian notifications
- JWT middleware protects all private routes

## 7. Folder Structure

```
SHEGUARD/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── layouts/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── store/
│   │   ├── utils/
│   │   ├── constants/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── .env.example
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── sockets/
│   │   ├── utils/
│   │   ├── validators/
│   │   └── server.js
│   ├── package.json
│   └── .env.example
├── .gitignore
├── package.json
└── README.md
```

## 8. Database Models

| Model | Description |
|-------|-------------|
| **User** | User account with name, email, password (hashed), phone, avatar, theme, fake call settings |
| **Guardian** | Trusted contact linked to a user with priority, primary flag, and active status |
| **SafetyJourney** | Journey with start, destination, expected arrival, check-in interval, status, guardians, location |
| **JourneyEvent** | Timeline events for each journey (created, started, check-in, missed, SOS, etc.) |
| **CheckIn** | Individual check-in records with status (safe/help/sos/missed) and location |
| **Emergency** | Emergency record with location, timeline, and resolution status |
| **LocationLog** | Location updates during active journeys |
| **CommunityReport** | User-submitted safety reports with category, severity, and moderation status |
| **SafetyResource** | Emergency contact resources (police, ambulance, helpline, etc.) |

## 9. API Documentation

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/me` | Update profile |
| PUT | `/api/auth/me/password` | Change password |
| PUT | `/api/auth/me/fake-call` | Update fake call settings |

### Guardians
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/guardians` | List guardians |
| POST | `/api/guardians` | Add guardian |
| PUT | `/api/guardians/:id` | Update guardian |
| DELETE | `/api/guardians/:id` | Remove guardian |
| PATCH | `/api/guardians/:id/primary` | Set primary guardian |

### Journeys
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/journeys` | List journeys (optional `?status=` filter) |
| GET | `/api/journeys/history` | Get journey history (optional `?range=` filter) |
| POST | `/api/journeys` | Create journey |
| GET | `/api/journeys/:id` | Get journey details |
| POST | `/api/journeys/:id/start` | Start journey |
| POST | `/api/journeys/:id/complete` | Complete journey |
| POST | `/api/journeys/:id/cancel` | Cancel journey |
| POST | `/api/journeys/:id/resolve` | Resolve emergency |
| POST | `/api/journeys/:id/checkins` | Submit check-in (safe/help/sos) |
| POST | `/api/journeys/:id/resolve-emergency` | Resolve emergency |
| POST | `/api/journeys/:id/location` | Update location |
| GET | `/api/journeys/:id/events` | Get journey events |
| GET | `/api/journeys/:id/checkins` | Get check-in history |
| GET | `/api/journeys/:id/locations` | Get location history |
| GET | `/api/journeys/:id/timeline` | Get combined timeline |

### Emergency
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/emergency/sos` | Trigger SOS |
| POST | `/api/emergency/resolve/:journeyId` | Resolve emergency |

### Reports
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/reports` | List reports (optional `?category=&status=`) |
| GET | `/api/reports/:id` | Get report |
| POST | `/api/reports` | Create report |
| DELETE | `/api/reports/:id` | Delete report |

### Resources
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/resources` | List resources |
| POST | `/api/resources` | Create resource |
| PUT | `/api/resources/:id` | Update resource |
| DELETE | `/api/resources/:id` | Delete resource |

### Guardian Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/guardian-dashboard` | Get authorized journeys overview |
| GET | `/api/guardian-dashboard/:id` | Get journey detail (guardian view) |

## 10. Socket.io Events

| Event | Direction | Description |
|-------|-----------|-------------|
| `journey:started` | Server → Client | Journey started notification |
| `journey:updated` | Server → Client | Journey status/location update |
| `journey:checkin` | Server → Client | Check-in completed |
| `journey:attention` | Server → Client | Attention needed alert |
| `journey:emergency` | Server → Client | SOS emergency alert |
| `journey:completed` | Server → Client | Journey completed |
| `journey:resolved` | Server → Client | Emergency resolved |
| `location:updated` | Server → Client | Location update |
| `join:journey` | Client → Server | Join journey room |
| `join:guardian` | Client → Server | Join guardian rooms |

## 11. Environment Setup

### Frontend (`frontend/.env.example`)
```
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### Backend (`backend/.env.example`)
```
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/sheguard
JWT_SECRET=replace_with_a_long_random_string
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

## 12. MongoDB Setup

1. Install MongoDB locally or use MongoDB Atlas (cloud)
2. For local MongoDB: install from https://www.mongodb.com/try/download/community
3. Start MongoDB service: `mongod`
4. Default connection URI: `mongodb://127.0.0.1:27017/sheguard`
5. For Atlas: create a free cluster and use the connection string

## 13. Installation

### Option 1: Install all at once (from root)
```bash
npm run install:all
```

### Option 2: Install separately
```bash
# Frontend
cd frontend
npm install

# Backend
cd backend
npm install
```

## 14. Running the Application

### 1. Start MongoDB
```bash
mongod
```

### 2. Configure environment
```bash
# Backend
cd backend
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
# For SMS emergency alerts: set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER
# For web push notifications: run `node -e "const w=require('web-push');console.log(w.generateVAPIDKeys())"` and set VAPID_PUBLIC_KEY + VAPID_PRIVATE_KEY

# Frontend
cd frontend
cp .env.example .env
```

### 3. Start the backend
```bash
cd backend
npm run dev
```
Backend runs on `http://localhost:5000`

### 4. Start the frontend
```bash
cd frontend
npm run dev
```
Frontend runs on `http://localhost:5173`

### 5. Open in browser
Visit `http://localhost:5173`

## 15. Running Frontend
```bash
cd frontend
npm run dev      # Development server
npm run build    # Production build
npm run preview  # Preview production build
```

## 16. Running Backend
```bash
cd backend
npm run dev      # Development (with auto-restart)
npm start        # Production
```

## 17. Troubleshooting

| Issue | Solution |
|-------|----------|
| MongoDB connection error | Ensure MongoDB is running: `mongod` or check Atlas connection string |
| CORS error | Verify `CLIENT_URL` in backend `.env` matches frontend URL |
| Socket.io not connecting | Check `VITE_SOCKET_URL` in frontend `.env` |
| JWT expired | Log out and log back in |
| Geolocation denied | Allow location permissions in browser settings |
| Port already in use | Change PORT in backend `.env` or Vite port in `vite.config.js` |
| Module not found | Run `npm install` in both frontend and backend |

## 18. Security

- **JWT Authentication** — All protected routes require valid JWT token
- **bcrypt Password Hashing** — Passwords are never stored in plain text
- **Helmet** — Secure HTTP headers
- **CORS** — Configured for frontend origin only
- **Rate Limiting** — API and auth route rate limits
- **Input Validation** — Zod schema validation on all inputs
- **Authorization** — Users can only access their own data; guardians see only authorized journeys
- **Socket.io Auth** — JWT verified on socket connection

## 19. Privacy

- Location is only tracked during active safety journeys
- Tracking stops when a journey ends or is cancelled
- Users control when a journey starts and ends
- Community reports should not include personal information
- Private journey data is visible only to authorized users and guardians
- SHEGUARD does not guarantee personal safety
- Community reports are not automatically verified

## 20. Deployment

### Frontend (Vercel/Netlify)
```bash
cd frontend
npm run build
# Deploy the dist/ folder
```

### Backend (Render/Railway/Heroku)
```bash
cd backend
npm start
# Set environment variables in your hosting platform
```

### Environment Variables for Production
- Set `MONGODB_URI` to your production MongoDB Atlas URI
- Set `JWT_SECRET` to a strong random string
- Set `CLIENT_URL` to your frontend production URL

### SMS Emergency Alerts (TextBee — primary; Twilio — fallback)

SHEGUARD sends real SMS alerts to guardians when SOS is triggered. TextBee is
the **primary** SMS provider (sends via your Android phone through the TextBee
app). Twilio is configured as an automatic **fallback** — if TextBee is
misconfigured or returns an error and Twilio credentials are present, SMS is
sent via Twilio instead. If neither provider is configured, SMS delivery is
skipped with status `not_configured`.

#### Option A — TextBee (recommended primary)

1. Download the [TextBee Android app](https://play.google.com/store/apps/details?id=com.textbee.app),
   register a device, and create an API key in the dashboard.
2. Set in your production environment:
   - `TEXTBEE_API_KEY` — your TextBee API key (backend-only, never expose to frontend)
   - `TEXTBEE_DEVICE_ID` — the registered device ID from the TextBee dashboard
   - `TEXTBEE_BASE_URL` — (optional) override for self-hosted instances; defaults to `https://api.textbee.dev/api/v1`
3. Guardian phone numbers are normalized to E.164 format before sending.

#### Option B — Twilio (fallback)

1. Sign up at [twilio.com](https://twilio.com) and get a phone number.
2. Set in your production environment:
   - `TWILIO_ACCOUNT_SID` — your Twilio Account SID
   - `TWILIO_AUTH_TOKEN` — your Twilio Auth Token (backend-only, never expose to frontend)
   - `TWILIO_FROM_NUMBER` — your Twilio phone number in E.164 format (e.g. `+14155551234`)
3. Guardian phone numbers are normalized to E.164 format before sending.
4. Without any provider variables, SMS delivery will be skipped (status: `not_configured`).

## 21. Future Improvements

- Interactive map integration (Mapbox/Google Maps)
- ~~Push notifications for mobile~~ (Web Push implemented)
- ~~SMS/WhatsApp integration for guardian alerts~~ (TextBee primary + Twilio fallback SMS implemented)
- Multi-language support
- Offline mode for critical features
- Wearable device integration
- Police/emergency service API integration
- Journey route recording and replay
- Community report verification system

---

## License

This project is a B.Tech Computer Science final-year project.

## Disclaimer

SHEGUARD is a safety journey monitoring tool. It does **not** predict crime, guarantee personal safety, or automatically contact emergency services. Always rely on official emergency services in real emergencies.
