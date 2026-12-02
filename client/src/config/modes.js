// =============================================================
// config/modes.js — the 3 chat modes + their suggested prompts
// -------------------------------------------------------------
// 🎤 Want different demo questions? Change them here.
// =============================================================

// The seminar question: ask it in ALL 3 modes and compare!
export const SEMINAR_QUESTION = 'Is a cardiology doctor available on Sunday? Please book an appointment for me.';

export const MODES = [
  {
    id: 'chat',
    name: 'Chat',
    icon: '💬',
    concept: 'LLM + system prompt',
    description: 'Plain AI chat. Good for general health questions — but it does NOT know our hospital data.',
    prompts: [
      SEMINAR_QUESTION,
      'How can I reduce high blood pressure naturally?',
      'मलाई राम्रो निद्रा लाग्दैन, के गर्न सक्छु?',
    ],
  },
  {
    id: 'rag',
    name: 'Ask Hospital',
    icon: '📚',
    concept: 'RAG (search documents)',
    description: 'Searches the hospital documents and answers with sources [1]. It can read, but cannot book.',
    prompts: [
      SEMINAR_QUESTION,
      'What should I do before an MRI?',
      'What are OPD hours?',
      'Is health insurance accepted?',
      'अस्पतालमा भेट्ने समय कति बजे हो?',
    ],
  },
  {
    id: 'assistant',
    name: 'Assistant',
    icon: '🤖',
    concept: 'Multi-agent + tools',
    description: 'A router sends your message to a specialist agent that uses tools. It can book & cancel — only after YOUR approval.',
    prompts: [
      SEMINAR_QUESTION,
      'I have chest pain for 3 days, I want to see a doctor',
      'Show my appointments',
      'Cancel my last appointment',
      'What should I bring for my first visit?',
    ],
  },
];

export const DISCLAIMER = 'AI assistant — not a substitute for medical advice.';
