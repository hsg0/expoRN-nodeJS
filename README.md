# Rx AI

Monorepo for an Expo frontend app and a Node.js backend API.

The frontend lives in `FRONTEND/rn-js-practice-2026` and is built with Expo, Expo Router, React Native, and NativeWind. The backend lives in `BACKEND` and is currently a minimal Node.js service scaffold that is intended to run on `http://localhost:4020`.

## Tech Stack

- Frontend: Expo, React Native, Expo Router, NativeWind, Tailwind CSS
- Backend: Node.js
- Package manager: npm

## Project Structure

```text
expoRN-nodeJS/
├── BACKEND/
│   ├── .env
│   ├── .gitignore
│   ├── package.json
│   ├── package-lock.json
│   └── server.js
├── FRONTEND/
│   └── rn-js-practice-2026/
│       ├── .env
│       ├── .gitignore
│       ├── app/
│       │   ├── _layout.jsx
│       │   ├── index.jsx
│       │   └── (tabs)/
│       │       ├── _layout.jsx
│       │       ├── index.jsx
│       │       ├── cart.jsx
│       │       ├── favorites.jsx
│       │       └── profile.jsx
│       ├── app.json
│       ├── babel.config.js
│       ├── global.css
│       ├── metro.config.js
│       ├── nativewind-env.d.ts
│       ├── package.json
│       ├── tailwind.config.js
│       └── tsconfig.json
├── .gitignore
└── README.md
```

## Frontend Overview

The frontend app uses file-based routing with Expo Router:

- `app/index.jsx`: splash/entry screen that shows the logo and redirects into tabs
- `app/_layout.jsx`: root stack layout
- `app/(tabs)/_layout.jsx`: bottom tab navigator
- `app/(tabs)/index.jsx`: home screen
- `app/(tabs)/cart.jsx`: cart screen
- `app/(tabs)/favorites.jsx`: favorites screen
- `app/(tabs)/profile.jsx`: profile screen

NativeWind is configured through:

- `tailwind.config.js`
- `babel.config.js`
- `metro.config.js`
- `global.css`
- `nativewind-env.d.ts`

## Backend Overview

The backend is an active Express + MongoDB API for medication search, chat memory, vector retrieval, and RAG-style medication explanations.

- `package.json`: backend package metadata and scripts
- `server.js`: entry file for the server
- `controllers/`: Express controllers for medication search and chat
- `routes/`: API route definitions
- `services/`: vector search, chat memory, and LangChain RAG helpers
- `models/`: MongoDB chat memory models
- `graphs/`: experimental LangGraph workflow for medication chat
- `.env`: backend environment variables

Current backend endpoints include:

- `POST /api/medications/semantic-search`
- `POST /api/chat/medication`
- `GET /api/chat/medication/:conversationId/history`

## Environment Variables

### Frontend

File: `FRONTEND/rn-js-practice-2026/.env`

```env
EXPO_PUBLIC_API_URL=http://localhost:4020
```

Use `EXPO_PUBLIC_` variables in the Expo app when values must be available on the client.

### Backend

File: `BACKEND/.env`

```env
PORT=4020
```

## Getting Started

### 1. Install dependencies

Frontend:

```bash
cd FRONTEND/rn-js-practice-2026
npm install
```

Backend:

```bash
cd BACKEND
npm install
```

### 2. Start the frontend

```bash
cd FRONTEND/rn-js-practice-2026
npm start
```

You can also run:

```bash
npm run android
npm run ios
npm run web
```

### 3. Start the backend

```bash
cd BACKEND
npm start
```

## Notes

- The Expo app is configured with the app name `Rx AI`.
- The frontend runs as an Expo app from `FRONTEND/rn-js-practice-2026`.
- The backend is expected to run locally on `http://localhost:4020`.
- App icons and splash config point to `FRONTEND/rn-js-practice-2026/assets/images/imageIconandLogo.png`.
- Make sure that image exists at that exact path, otherwise Expo asset resolution will fail.

## Target Conversation Flow

This is the product flow Rx AI is aiming for:

```text
User message
   ↓
Intent classifier
   ↓
Does user want lookup, comparison, cart action, or dosage advice?
   ↓
If lookup → vector search
If vague → ask clarifying question
If add to cart → cart action
If dosage advice → safe refusal + show available strengths only
   ↓
RAG answer
   ↓
Safety check
   ↓
Final response
```

## Next Steps

- Align the experimental LangGraph workflow with the full controller behavior
- Add better frontend handling for loading saved chat history
- Expand follow-up intent handling and safety logic
