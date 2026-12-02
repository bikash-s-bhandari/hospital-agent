# 🧭 Code Guide — how to find your way around

Every file starts with a short comment that says **what it does** and **who uses it**.
This page is the map. Read it top to bottom once, then use it as a lookup table.

---

## 1. Folder map

```
hospital/
├── server/                       ← Node + Express backend (all AI lives here)
│   ├── server.js                 ← START HERE: creates the app, mounts routes
│   ├── .env.example              ← copy to .env (secrets + model names)
│   │
│   ├── routes/                   ← HTTP endpoints (one file per area)
│   │   ├── auth.js               POST /api/auth/login, GET /api/auth/me
│   │   ├── chat.js               Mode 1: POST /api/chat/stream
│   │   ├── rag.js                Mode 2: POST /api/rag/ask
│   │   ├── assistant.js          Mode 3: POST /api/assistant (+ approve / reject)
│   │   ├── appointments.js       GET /api/appointments/me
│   │   ├── doctors.js            GET /api/doctors
│   │   └── admin.js              /api/admin/* (documents, appointments, stats)
│   │
│   ├── agents/                   ← the multi-agent system
│   │   ├── prompts.js            ⭐ ALL system prompts (show this in the seminar)
│   │   ├── orchestrator.js       ⭐ Safety → Router → Agent → Handoff
│   │   ├── runAgent.js           ⭐ the agent loop (call AI → run tools → repeat)
│   │   ├── router.js             picks info / triage / appointment (JSON output)
│   │   ├── infoAgent.js          config: RAG tool
│   │   ├── triageAgent.js        config: JSON schema, no tools
│   │   ├── appointmentAgent.js   config: doctor + appointment tools
│   │   └── singleAgent.js        Phase 4 version: one agent, all tools
│   │
│   ├── tools/                    ← what the AI is ALLOWED to do
│   │   ├── index.js              ⭐ tool registry + zod validation + approval logic
│   │   ├── hospitalDocs.js       vector search ($vectorSearch)
│   │   ├── doctors.js            searchDoctors, checkAvailability
│   │   └── appointments.js       getMyAppointments, book, cancel
│   │
│   ├── lib/                      ← small reusable helpers
│   │   ├── ai.js                 picks the AI provider from .env → exports `llm`
│   │   ├── providers/gemini.js   Gemini adapter  (the only file that knows Gemini)
│   │   ├── providers/openai.js   OpenAI adapter  (the only file that knows OpenAI)
│   │   ├── retry.js              withRetry() for 429/500/503
│   │   ├── safety.js             ⭐ emergency keywords (English + Nepali)
│   │   ├── embed.js              embedTexts(), embedQuery()
│   │   ├── chunk.js              chunkText()
│   │   ├── extract.js            PDF/TXT/MD → text
│   │   ├── ingest.js             extract → chunk → embed → save
│   │   ├── trace.js              collects "Behind the Scenes" steps
│   │   ├── dates.js              Nepal-time date helpers
│   │   ├── slots.js              free slots + booking date rules
│   │   ├── schemas.js            zod schemas for request bodies
│   │   ├── db.js                 MongoDB connect
│   │   └── env.js                loads .env
│   │
│   ├── models/                   ← Mongoose schemas (User, Doctor, Appointment, ...)
│   ├── middleware/               ← auth (JWT), validate (zod), errorHandler
│   ├── scripts/                  ← seed.js, createIndex.js, ingest.js
│   └── data/
│       ├── seedData.js           demo users, departments, doctors, appointments
│       └── hospital-docs/        the 3 documents used by RAG
│
└── client/                       ← React (Vite) frontend
    └── src/
        ├── main.jsx, App.jsx     entry + routes (/login, /, /admin)
        ├── api/client.js         ⭐ every fetch to the backend (+ stream reader)
        ├── context/AuthContext.jsx   logged-in user
        ├── config/modes.js       the 3 modes + suggested demo prompts
        ├── pages/
        │   ├── Login.jsx
        │   ├── PatientHome.jsx   ⭐ main demo screen (sendMessage, approvals)
        │   └── AdminDashboard.jsx
        └── components/           small UI pieces (MessageBubble, TraceStep, ...)
```

---

## 2. Follow one message end-to-end

### 💬 Mode 1 — Chat (streaming)

```
PatientHome.jsx  sendMessage()
  → api/client.js  streamChat()                      fetch POST /api/chat/stream
    → routes/chat.js
        1. lib/safety.js  checkEmergency()            emergency? → JSON card, stop
        2. ai.models.generateContentStream()          system prompt = CHAT_SYSTEM_PROMPT
        3. res.write(each piece of text)              browser shows it live
        4. res.write(TRACE_MARKER + trace JSON)       panel data at the end
  ← streamChat() splits text / trace → MessageBubble + BehindScenesPanel
```

### 📚 Mode 2 — Ask Hospital (RAG)

```
PatientHome.jsx → api('/rag/ask')
  → routes/rag.js
      1. checkEmergency()
      2. tools/hospitalDocs.js searchHospitalDocs()
           lib/embed.js embedQuery()  (RETRIEVAL_QUERY)
           Chunk.aggregate([$vectorSearch ...])  → top 4 chunks with score
      3. buildContext() → "[1] (source: ..., part 2) text ..."
      4. generateContent(RAG_SYSTEM_PROMPT, temperature 0.1)
  ← { answer, sources, trace } → SourcesList + TraceStep (shows chunks)
```

How documents got there: `scripts/ingest.js` or admin upload → `lib/ingest.js`
(extract → `chunkText` → `embedTexts(RETRIEVAL_DOCUMENT)` → save `Document` + `Chunk`).

### 🤖 Mode 3 — Assistant (multi-agent)

```
PatientHome.jsx → api('/assistant', { messages })
  → routes/assistant.js → agents/orchestrator.js runAssistant()
      1. checkEmergency()
      2. agents/router.js routeMessage()            → { agent, reason }  (JSON)
      3. agents/runAgent.js runAgent(chosenAgent)
           loop (max 5):
             generateContent(prompt, tools)
             AI asks for a tool? → tools/index.js executeTool()
                 zod validates args
                 safe tool?     → run now, give result back to AI
                 bookAppointment / cancelAppointment?
                                → save PendingAction, return "pending_approval"
      4. triage + handoff? → run Appointment Agent once (max 1 handoff)
  ← { reply, triage, approvals[], trace }
       → TriageCard, ApprovalCard (Approve / Reject buttons)

Approve click → POST /api/assistant/approve/:id
  → findOneAndDelete PendingAction (owner only, not expired)
  → tools/index.js runApprovedAction() → re-checks slot → creates Appointment
```

---

## 3. "Where do I change…?"

| I want to… | File |
|---|---|
| Change how the AI talks / its rules | `server/agents/prompts.js` |
| Add an emergency keyword | `server/lib/safety.js` |
| Add a new tool for the AI | `server/tools/index.js` (+ a function in `tools/`) |
| Change which agent gets which tools | `server/agents/*Agent.js` |
| Change routing rules | `ROUTER_PROMPT` in `prompts.js` |
| Change doctors / schedules | `server/data/seedData.js` **and** `hospital-services-and-opd.md` |
| Add hospital knowledge | put a file in `server/data/hospital-docs/` → `npm run ingest` (or upload as admin) |
| Change chunk size | `server/lib/chunk.js` |
| Change number of retrieved chunks | `TOP_K` in `server/tools/hospitalDocs.js` |
| Change slot length / booking window | `slotMinutes` on Doctor, `MAX_DAYS_AHEAD` in `server/lib/slots.js` |
| Change provider | `AI_PROVIDER=gemini` or `openai` in `server/.env` (then `npm run ingest`) |
| Change models | `GEMINI_MODEL` / `OPENAI_MODEL` (+ embed models) in `server/.env` |
| Change demo prompt chips | `client/src/config/modes.js` |
| Change how a trace step looks | `client/src/components/TraceStep.jsx` |

---

## 4. Safety rules built into the code

- **Emergency first:** keyword check runs before any AI call, in all 3 modes.
- **AI never picks the patient:** tools use `req.user` from the JWT, never an id from the AI.
- **AI args are validated** with zod before any tool runs.
- **Data changes need a human:** booking/cancelling create a `PendingAction` (expires in 10 min).
- **Approve re-checks** the slot; a unique index also blocks double booking in the database.
- **Errors are friendly:** `middleware/errorHandler.js` never sends stack traces or raw API errors.
- **API key only on the server.**

## 5. Build phases → where they live

| Phase | Main files |
|---|---|
| 1 Setup | `server.js`, `models/`, `scripts/seed.js`, `routes/auth.js`, `Login.jsx` |
| 2 Chat | `lib/safety.js`, `routes/chat.js`, `ChatWindow.jsx`, `ModeSwitcher.jsx` |
| 3 RAG | `lib/{extract,chunk,embed,ingest}.js`, `routes/rag.js`, `routes/admin.js`, `SourcesList.jsx` |
| 4 Single agent | `tools/`, `agents/runAgent.js`, `agents/singleAgent.js` (UI: *Agent style → Single*) |
| 5 Multi-agent | `agents/router.js`, `orchestrator.js`, `infoAgent/triageAgent/appointmentAgent.js` |
| 6 Behind the Scenes | `lib/trace.js`, `BehindScenesPanel.jsx`, `TraceStep.jsx` |
| 7 Admin + polish | `AdminDashboard.jsx`, `AppointmentList.jsx`, `config/modes.js` |
| 8 Docs | `README.md`, `DEMO_SCRIPT.md`, this file |
