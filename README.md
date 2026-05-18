# Rx AI

Rx AI is a medication discovery demo app built as a monorepo with an Expo React Native frontend and a Node.js backend.

The app lets a user ask medication questions in a chat UI, retrieves embedded Health Canada Drug Product Database (DPD) medication products through MongoDB Atlas Vector Search, and uses LangChain/LangGraph to produce safe educational responses. It does not diagnose, prescribe, recommend personal dosage, or fulfill medication orders.

## Tech Stack

- Frontend: Expo, React Native, Expo Router, NativeWind, Tailwind CSS
- Backend: Node.js, Express
- Database: MongoDB Atlas
- AI/RAG: OpenAI embeddings, LangChain, LangGraph
- Search: MongoDB Atlas Vector Search
- Package manager: npm

## Project Structure

```text
expoRN-nodeJS/
├── BACKEND/
│   ├── .env
│   ├── .gitignore
│   ├── config/
│   ├── controllers/
│   ├── graphs/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── services/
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
│       ├── components/
│       ├── extra/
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

## Current Status

- RAG foundation done
- LangChain integrated
- LangGraph integrated
- MongoDB Atlas Vector Search working
- Health Canada medication data embedded
- Backend chat route working
- Expo chat UI connected
- Chat memory started
- Safety checker added

## Frontend Overview

The frontend app uses file-based routing with Expo Router:

- `app/index.jsx`: splash/entry screen that shows the logo and redirects into tabs
- `app/_layout.jsx`: root stack layout
- `app/(tabs)/_layout.jsx`: bottom tab navigator
- `app/(tabs)/index.jsx`: medication discovery chat screen connected to the backend
- `app/(tabs)/cart.jsx`: demo medication cart screen
- `app/(tabs)/favorites.jsx`: favorites screen
- `app/(tabs)/profile.jsx`: profile screen

NativeWind is configured through:

- `tailwind.config.js`
- `babel.config.js`
- `metro.config.js`
- `global.css`
- `nativewind-env.d.ts`

The chat UI currently supports:

- Persistent `conversationId` storage with `AsyncStorage`
- Loading previous chat history from the backend
- Sending user messages to `POST /api/chat/medication`
- Rendering assistant replies and retrieved medication product cards
- Opening medication details in a modal
- Adding selected products to a demo cart
- Starting a new chat with a fresh conversation id

## Backend Overview

The backend is an Express + MongoDB API for medication search, chat memory, vector retrieval, RAG explanations, LangGraph orchestration, and safety review.

- `package.json`: backend package metadata and scripts
- `server.js`: entry file for the server
- `controllers/`: Express controllers for medication search and chat
- `routes/`: API route definitions
- `services/`: vector search, chat memory, LangChain RAG, intent classification, and safety review helpers
- `models/`: MongoDB chat memory models
- `graphs/`: LangGraph workflow for medication chat orchestration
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

Use `EXPO_PUBLIC_` variables in the Expo app when values must be available on the client. The frontend also normalizes localhost API URLs for Expo native development when possible.

### Backend

File: `BACKEND/.env`

```env
PORT=4020
MONGODB_URI=your_mongodb_atlas_connection_string
OPENAI_API_KEY=your_openai_api_key
```

The backend needs MongoDB Atlas access for product data, chat memory, and vector search. It also needs an OpenAI API key for embeddings, intent classification, RAG answer generation, and safety review.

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

For development with auto-restart:

```bash
npm run dev
```

## Notes

- The Expo app is configured with the app name `Rx AI`.
- The frontend runs as an Expo app from `FRONTEND/rn-js-practice-2026`.
- The backend is expected to run locally on `http://localhost:4020`.
- App icons and splash config point to `FRONTEND/rn-js-practice-2026/assets/images/imageIconandLogo.png`.
- Make sure that image exists at that exact path, otherwise Expo asset resolution will fail.
- This is an educational demo. It does not diagnose, prescribe, recommend personal dosage, or fulfill medication orders.

## RAG Pipeline

The medication search and answer path works like this:

```text
User message
   ↓
OpenAI embedding
   ↓
MongoDB Atlas Vector Search
   ↓
Retrieve Health Canada DPD medication products
   ↓
LLM uses retrieved product context
   ↓
Safe educational answer
```

## LangGraph Chat Flow

The backend chat route uses a LangGraph workflow for the main medication chat orchestration:

```text
load memory
   ↓
classify intent
   ↓
branch based on intent
   ↓
retrieve / compare / show strengths / select product
   ↓
generate answer
   ↓
safety check
   ↓
return response
```

The response can include:

- `reply`: final safe assistant response
- `results`: retrieved or filtered medication products
- `selectedProduct`: product selected by a follow-up message
- `nextStep`: UI hint for the frontend
- `intent`, `intentReason`, `intentConfidence`: classifier metadata
- `safetyPassed`, `safetyRiskLevel`, `safetyIssues`, `safetyNotice`: safety checker metadata

## Target Conversation Flow

This is the user-facing product flow Rx AI supports:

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

- Run more end-to-end tests against real MongoDB Atlas and OpenAI credentials
- Expand frontend display for intent and safety metadata if useful for debugging
- Add stronger automated tests around graph branches and chat memory
- Improve production readiness around secrets, deployment, and observability
