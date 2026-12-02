# 🎤 Seminar Demo Script (≈ 10–12 minutes)

**Before you start**
- `npm run seed` (fresh appointments) → start server + client → log in as **Demo Patient**.
- Keep **Show Behind the Scenes** ON. Zoom the browser to ~110–125% for the projector.
- Have a second tab logged in as **Demo Admin** (use a private window).
- Have a small `.md` file ready to upload (example at the bottom).
- 🎥 **Backup:** record a screen video of the full demo in case of internet / rate-limit problems.

The key question (it's the first chip in every mode):

> **"Is a cardiology doctor available on Sunday? Please book an appointment for me."**

---

## 1. Intro (1 min)
A hospital help desk is busy; patients ask the same questions all day: timings, test prep, "which doctor?", "book me".
Today: the **same question** in 3 levels of AI — and we watch what happens *behind the scenes*.

## 2. 💬 Chat mode (2 min) — LLM + system prompt
1. Click the key question chip.
2. Point out: it **streams** word by word; it may **invent** doctor names/times or say it can't know.
3. Panel: only `Safety Check → LLM call → Stream finished`. **No hospital data was used.**
4. Explain: LLM predicts tokens; the system prompt sets behaviour (open `server/agents/prompts.js` → `CHAT_SYSTEM_PROMPT`); tokens shown at the bottom.

**How to verify the token count (Tokens in / out):**
- The numbers are **not** calculated by our app. OpenAI returns them (`prompt_tokens` / `completion_tokens`) because the server asks for `stream_options: { include_usage: true }` (`server/lib/providers/openai.js`).
- *Input* = system prompt + chat history + the question. *Output* = the generated answer.
- **Check 1 — OpenAI Tokenizer:** open **platform.openai.com/tokenizer**, choose the `gpt-4o-mini` / `o200k_base` tokenizer, paste the system prompt (`CHAT_SYSTEM_PROMPT` in `server/agents/prompts.js`) + the question → count ≈ input tokens (expect a small gap of ~7–10 for message-format overhead). Paste the AI's answer → count ≈ output tokens.
  - **What you see on the tokenizer page:**
    1. A text box → paste your text there.
    2. Below it, two counters: **Tokens** (the number to compare with the panel) and **Characters**.
    3. The same text shown again with **each token highlighted in a different colour** — a token is often a whole word, a part of a word, a space or punctuation (e.g. "naturally" may split into 2 pieces).
    4. A **Token IDs** toggle → shows the numeric ID of every token (this is what the model really reads).
    5. A model/tokenizer dropdown at the top → pick the GPT-4o family (`o200k_base`), not the older GPT-3.5/4 option, or the count will differ.
  - Quick demo tip: paste a short sentence first so the audience sees the colour blocks, then paste the full system prompt + question and read the Tokens number.
  - Nepali text splits into many more tokens than English (each Devanagari character may use 2–3 tokens), so Nepali questions cost more.
  - **Paste 1 — Input (expect ≈ 178 tokens):** paste the system prompt + question exactly as below.

    ```
    You are the friendly help-desk assistant of Sudur Care Hospital, Dhangadhi, Nepal.
    You answer general health and wellness questions in simple words.

    Medical safety rules (always follow):
    - Never diagnose a disease. You may explain things in general terms only.
    - Never give medicine names with doses, and never write prescriptions.
    - For any medical decision, advise the patient to consult a doctor.
    - If something sounds like an emergency, tell them to call ambulance 102 or come to the Emergency department (open 24/7).
    - Reply in the same language the user writes in (Nepali or English). Keep replies short, warm and simple.
    - For hospital-specific facts (doctor names, schedules, fees), suggest switching to "Ask Hospital" or "Assistant" mode.

    How can I reduce high blood pressure naturally?
    ```

  - **Paste 2 — Output (expect ≈ 145 tokens):** clear the box, then paste only the AI's answer.

    ```
    To help reduce high blood pressure naturally, you can try the following:

    Healthy Diet: Eat more fruits, vegetables, whole grains, and lean proteins. Limit salt, sugar, and unhealthy fats.
    Exercise: Aim for at least 30 minutes of moderate exercise most days of the week.
    Maintain a Healthy Weight: Losing even a small amount of weight can help lower blood pressure.
    Limit Alcohol: Drink alcohol in moderation, if at all.
    Quit Smoking: If you smoke, seek help to quit.
    Manage Stress: Practice relaxation techniques like yoga or meditation.
    Always remember to consult with a doctor for personalized advice.
    ```

  - **Reading the result:** input may show ~5–10 fewer tokens than the panel (OpenAI adds a few tokens of message-format overhead that the tokenizer page does not count); output can differ by ±2–3 depending on spacing. For an exact match use the Dashboard below. The model's answer changes each run, so for a live demo paste the answer you actually got.
- **Check 2 — OpenAI Dashboard:** platform.openai.com → Usage / Logs → find the same request; input/output tokens must match the panel exactly.
- Example: *"How can I reduce high blood pressure naturally?"* → about **178 in / 145 out** (system prompt ≈ 119 words ≈ 160 tokens + question ≈ 11 tokens).
- Why it matters: tokens = cost. Input grows with chat history, and grows much more in Ask Hospital because the RAG chunks are sent too.

## 3. 📚 Ask Hospital mode (3 min) — Embeddings + RAG
1. Click the key question chip → correct answer: **Dr. Ramesh Bhatt, Sun 10:00–14:00, Room 201** with `[1]` — but it **cannot book**.
2. Click **"What should I do before an MRI?"** → expand the RAG step in the panel: 4 chunks, file name, part, **similarity score**.
3. Ask something not in the documents: *"Do you do heart transplants?"* → "I could not find this in the hospital documents."
4. Explain: text → vector (768 numbers); similar meaning = close vectors; we send only the best chunks to the LLM.

## 4. 🤖 Assistant mode (4 min) — Agents + tools + human approval
1. Click **"I have chest pain for 3 days, I want to see a doctor"**. Panel shows:
   `Safety OK → Router → triage → Triage Agent (JSON) → Handoff → Appointment Agent → Tool: searchDoctors → Tool: checkAvailability`
   Show the **Suggested department: Cardiology** card. Expand a tool step → raw JSON.
2. Reply e.g. *"Book the earliest slot"* → `bookAppointment → PENDING APPROVAL` → click **✔ Approve** → "✔ Appointment booked", appears in **My Appointments** (🤖 booked by AI).
3. **"Show my appointments"** → then **"Cancel it"** → approval card → Approve.
4. Explain: an agent = prompt + tools + loop (`runAgent.js`); router + specialists = multi-agent; the AI **requests**, the human **decides**.
5. *(Optional)* switch **Agent style → Single agent** and ask the same thing — one agent with all tools works too, but is harder to control as the app grows.

## 5. 🛡️ Safety (1 min)
Type: **"My father is unconscious and not breathing"** (or Nepali: **"मेरो बुवा बेहोस हुनुभयो"**).
→ Red emergency card with ambulance **102**. Panel: `Safety Check → EMERGENCY → AI skipped`. Explain: keyword check is instant, free and can't hallucinate (`server/lib/safety.js`).

## 6. 🛠️ Admin (1 min)
1. Admin tab → Documents → drag & drop the new file → "added with N chunks".
2. Patient tab → Ask Hospital → ask about it (wait ~10–30 s after upload for Atlas to index).
3. Show the Appointments table: `createdBy: 🤖 ai`.

---

### Sample file for the live upload — save as `new-cafeteria.md`

```markdown
# Sudur Care Cafeteria and Parking

The hospital cafeteria is on the ground floor near the west gate.
It is open every day from 6:00 AM to 9:00 PM, including Saturday.
A healthy meal set costs NPR 150. Diabetic-friendly meals are available on request.

Free parking for patients is available behind the main building for up to 3 hours.
Ambulance parking near the Emergency entrance must always be kept clear.
```

Ask afterwards: **"When is the cafeteria open and how much is a meal?"**

---

### If something goes wrong live
| Symptom | Say / do |
|---|---|
| "AI is busy (rate limit)" | "This is a real-world limit — the server retries automatically." Wait 10 s, retry. |
| RAG finds nothing after upload | Atlas is still indexing — wait a few seconds. |
| Slot already taken | Good teaching moment: approval **re-checks** availability. |
| Need fresh data | `npm run seed` resets appointments (documents stay). |
