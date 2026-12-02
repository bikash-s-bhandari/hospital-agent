# 🏥 Sudur Care — Hospital AI Help Desk

A teaching + seminar-demo project for the **MERN Stack with Gen AI** course.

One chat screen with **3 modes** and an **"AI Behind the Scenes"** panel that shows, live, what the AI did:

| Mode | Concept | What you'll see |
|---|---|---|
| 💬 **Chat** | LLM + system prompt + streaming | Answers general questions; may *invent* hospital details (hallucination) |
| 📚 **Ask Hospital** | RAG (embeddings + vector search) | Answers from hospital documents with `[1]` citations; cannot book |
| 🤖 **Assistant** | Multi-agent + tools + human approval | Router → specialist agent → tools → **Approve** → booked |

Stack: React (Vite) + Tailwind · Node/Express · MongoDB Atlas + Vector Search · **Gemini (default, free tier) or OpenAI** — you choose with one line in `.env`.

> 📖 New to the code? Read **[CODE_GUIDE.md](CODE_GUIDE.md)** — it maps every file and follows one message end-to-end.
> 🎤 Presenting? See **[DEMO_SCRIPT.md](DEMO_SCRIPT.md)**.

---

## 1. Prerequisites

- **Node.js 20+** (`node -v`)
- A free **MongoDB Atlas** account → https://www.mongodb.com/cloud/atlas
- An AI key — **one** of: a **Gemini API key** (free tier) → https://aistudio.google.com/apikey, or an **OpenAI API key** (paid credit) → https://platform.openai.com/api-keys

## 2. MongoDB Atlas setup (one time)

1. Create a free **M0** cluster.
2. **Database Access** → add a database user (username + password).
3. **Network Access** → *Add IP Address* → *Allow access from anywhere* (`0.0.0.0/0`) for class/demo use.
4. **Connect → Drivers** → copy the connection string. It looks like:
   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
   Add a database name before the `?` → `...mongodb.net/sudur-care?retryWrites=true&w=majority`

### Using a local MongoDB instead?

`MONGODB_URI=mongodb://localhost:27017/sudur-care` also works. A local (Community) MongoDB has no `$vectorSearch`,
so the app **automatically** falls back to computing cosine similarity in JavaScript
(`server/tools/hospitalDocs.js`). The Behind the Scenes panel shows which method ran.
Fine for this demo (a few hundred chunks). For the seminar, Atlas is recommended — it's what the spec teaches.

## 3. Configure the server

```bash
cd server
cp .env.example .env
```

Open `server/.env` and fill in:

| Variable | Value |
|---|---|
| `MONGODB_URI` | your Atlas connection string (step 2) |
| `JWT_SECRET` | any long random text — generate: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `AI_PROVIDER` | `gemini` (default) or `openai` |
| `GEMINI_API_KEY` | your Gemini key (needed only if `AI_PROVIDER=gemini`) |
| `GEMINI_MODEL` | Gemini chat model (default `gemini-3.1-flash-lite`) |
| `GEMINI_EMBED_MODEL` | Gemini embedding model (default `gemini-embedding-001`) |
| `OPENAI_API_KEY` | your OpenAI key (needed only if `AI_PROVIDER=openai`) |
| `OPENAI_MODEL` | OpenAI chat model (default `gpt-4o-mini`) |
| `OPENAI_EMBED_MODEL` | OpenAI embedding model (default `text-embedding-3-small`) |

> 🔁 **Switching provider:** change `AI_PROVIDER`, restart the server, then run `npm run ingest` again —
> embeddings from different providers are not compatible. (Both use 768 dimensions, so the Atlas index stays the same.)

> 🔐 The API key lives **only** in `server/.env`. Never put secrets in the client or in `VITE_` variables.

## 4. Install, seed, index, ingest

```bash
# in server/
npm install
npm run seed          # demo users, 7 departments, 8 doctors (no appointments)
npm run create-index  # creates the Atlas Vector Search index "vector_index" (waits ~1 min)
npm run ingest        # embeds the 3 docs in server/data/hospital-docs/

# in client/
cd ../client
npm install
```

### Vector Search index (if `npm run create-index` fails)

Create it by hand: Atlas → your cluster → **Atlas Search** → *Create Search Index* → **Atlas Vector Search – JSON Editor** →
database `sudur-care`, collection `chunks`, index name **`vector_index`**:

```json
{
  "fields": [
    { "type": "vector", "path": "embedding", "numDimensions": 768, "similarity": "cosine" },
    { "type": "filter", "path": "source" }
  ]
}
```

Wait until the status is **Active**.

## 5. Run

Two terminals:

```bash
# Terminal 1
cd server && npm run dev      # http://localhost:5001  (check /api/health)

# Terminal 2
cd client && npm run dev      # http://localhost:5173
```

Open http://localhost:5173 and click **Login as Demo Patient** or **Login as Demo Admin**.

| Account | Email | Password |
|---|---|---|
| Patient (Sita Joshi) | `patient@demo.com` | `demo123` |
| Admin | `admin@demo.com` | `admin123` |

## 6. Quick test checklist

- [ ] Both demo logins work; the patient cannot open `/admin`
- [ ] **Chat**: "How can I reduce high blood pressure naturally?" streams word by word
- [ ] Any mode: "My father is unconscious" → red emergency card, panel shows *AI skipped*
- [ ] **Ask Hospital**: "What should I do before an MRI?" → answer with `[1]` + sources
- [ ] **Ask Hospital**: "Do you do heart transplants?" → "I could not find this in the hospital documents."
- [ ] **Assistant**: "Book a cardiology doctor on Sunday" → slots → Approve → appears in *My Appointments*
- [ ] **Assistant**: "Show my appointments", then "Cancel it" → approval card
- [ ] **Assistant**: "I have chest pain for 3 days, I want to see a doctor" → panel shows Router → Triage → Handoff → Appointment
- [ ] Nepali question → Nepali answer
- [ ] Admin: upload a `.md`/`.pdf` → ask about it in Ask Hospital mode

## 7. Scripts

| Where | Command | What it does |
|---|---|---|
| server | `npm run dev` | start API with auto-restart on file changes |
| server | `npm run seed` | reset users/doctors/appointments (documents are kept) |
| server | `npm run create-index` | create the Atlas vector index |
| server | `npm run ingest` | (re)ingest all files in `data/hospital-docs/` |
| server | `npm run ingest -- patient-policies.md` | ingest one file |
| client | `npm run dev` | start React dev server |
| client | `npm run build` | production build |

## 8. Troubleshooting

| Problem | Fix |
|---|---|
| `Missing in server/.env: ...` | Fill that variable in `server/.env` |
| `MongoServerSelectionError` / timeout | Atlas **Network Access** → allow your IP (or `0.0.0.0/0`); check user/password in the URI |
| "Vector search is not ready" | Run `npm run create-index` or create the index by hand (section 4) |
| Ask Hospital always says "could not find" | Run `npm run ingest`; wait ~30 s for Atlas to index new chunks; check the index is **Active** |
| "The … API key is not valid" | Check the key of your `AI_PROVIDER` (`GEMINI_API_KEY` or `OPENAI_API_KEY`) |
| "AI model not found" | Check `GEMINI_MODEL` / `OPENAI_MODEL` and the embedding model names |
| "AI quota is used up" | Gemini free tier has a daily limit; wait, use another model, or set `AI_PROVIDER=openai` |
| Ask Hospital finds nothing after switching provider | Run `npm run ingest` again (vectors are provider-specific) |
| "The AI is busy (rate limit)" | Free tier limit — wait a few seconds (the server already retries 3×) |
| Changed a doctor's schedule | Edit `server/data/seedData.js` **and** `hospital-services-and-opd.md`, then `npm run seed && npm run ingest` |

## 9. Out of scope (on purpose)

Payments, lab reports, prescriptions, SMS/email, doctor login, video calls, real diagnosis or dosage advice.
This is a **fictional hospital** for teaching — not a medical product.
