// =============================================================
// lib/safety.js — Emergency detection (runs BEFORE any AI call)
// -------------------------------------------------------------
// Why no AI here? A keyword check is instant, free and never "hallucinates".
// For a real emergency, speed matters more than a clever answer.
//
// 👩‍🎓 Students: add more words to the lists below and test them!
// Used by: routes/chat.js, routes/rag.js, agents/orchestrator.js
// =============================================================

// If ANY of these phrases appear in the message → emergency.
export const EMERGENCY_KEYWORDS = [
  // English
  'unconscious',
  'not breathing',
  "can't breathe",
  'cannot breathe',
  'heavy bleeding',
  'bleeding a lot',
  'heart attack',
  'stroke',
  'seizure',
  'suicide',
  'kill myself',
  'want to die',
  'took poison',
  'drank poison',
  'poisoned',
  'overdose',
  'severe chest pain',
  // Nepali (Devanagari)
  'बेहोस',
  'सास फेर्न गाह्रो',
  'सास फेर्न सकेन',
  'धेरै रगत',
  'छाती धेरै दुखेको',
  // Note: not just 'विष' — it would also match 'विषय' (topic)!
  'विष खायो',
  'विष खाएको',
  'विष पियो',
  'आत्महत्या',
  'मर्न मन',
  // Romanized Nepali
  'behos',
  'bish khayo',
  'sas ferna garo',
];

// If ALL words of a group appear together → emergency.
// Example: "chest pain" alone is not an emergency, but chest pain + sweating can be.
export const EMERGENCY_COMBINATIONS = [
  ['chest pain', 'sweat'],
  ['छाती', 'पसिना'],
];

export const EMERGENCY_MESSAGE =
  'This may be an emergency. Please call ambulance **102** or go to the nearest Emergency department immediately. Sudur Care Emergency is open 24/7.\n\n' +
  'यो आपतकालीन अवस्था हुन सक्छ। तुरुन्त एम्बुलेन्स **१०२** मा फोन गर्नुहोस् वा नजिकको Emergency मा जानुहोस्। Sudur Care Emergency २४ सै घण्टा खुला छ।';

// Returns { isEmergency, matched } — matched tells us WHICH word triggered it.
export function checkEmergency(text = '') {
  const lower = text.toLowerCase();

  const keyword = EMERGENCY_KEYWORDS.find((k) => lower.includes(k.toLowerCase()));
  if (keyword) return { isEmergency: true, matched: keyword };

  const combo = EMERGENCY_COMBINATIONS.find((words) => words.every((w) => lower.includes(w)));
  if (combo) return { isEmergency: true, matched: combo.join(' + ') };

  return { isEmergency: false, matched: null };
}

// Medical disclaimer shown under AI replies in the UI.
export const DISCLAIMER = 'AI assistant — not a substitute for medical advice.';
