import { ClassifierOutput, ThemeCategory, ToolType, Valence } from './types';

const CRISIS_PATTERNS: RegExp[] = [
  /\b(end my life|kill myself|want to die|suicid|self[- ]?harm|hurt myself|no reason to live|can'?t go on|not wake up)\b/i,
];

const THEME_PATTERNS: Array<{ theme: ThemeCategory; regex: RegExp; tool: ToolType }> = [
  {
    theme: 'sleep',
    regex: /\b(sleep|insomnia|awake|3\s?am|2\s?am|tired|restless|nightmare|can'?t fall asleep|racing thoughts at night)\b/i,
    tool: 'wind_down',
  },
  {
    theme: 'work_stress',
    regex: /\b(manager|boss|deadline|burnout|burnt out|office|work|meeting|project|promotion|job|workload|colleague|client)\b/i,
    tool: 'box_breathing',
  },
  {
    theme: 'relationships',
    regex: /\b(partner|boyfriend|girlfriend|spouse|wife|husband|parents|mom|dad|family|friend|argument|fight|lonely|alone|breakup)\b/i,
    tool: 'three_word_checkin',
  },
  {
    theme: 'self_criticism',
    regex: /\b(failure|not good enough|imposter|hate myself|worthless|guilty|ashamed|messed up|stupid|blaming myself)\b/i,
    tool: 'thought_reframe',
  },
  {
    theme: 'overwhelm',
    regex: /\b(overwhelm|panic|anxious|anxiety|spiral|too much|can'?t breathe|racing|chest tight|stressed|drowning)\b/i,
    tool: 'grounding_54321',
  },
  {
    theme: 'low_mood',
    regex: /\b(sad|empty|numb|hopeless|down|cry|crying|exhausted|heavy|unmotivated|depress)\b/i,
    tool: 'three_word_checkin',
  },
];

const POSITIVE_PATTERNS = /\b(better|calm|relieved|proud|grateful|peaceful|good day|lighter|slept well|progress|manageable|helped|steady)\b/i;
const STRAINED_PATTERNS = /\b(stress|anxious|worried|tired|hard|tough|heavy|overwhelm|bad|rough|awful|sad|drained|lonely|scared|panic|tense|awake|burnout|guilty|angry)\b/i;

export function classifyMessage(text: string): ClassifierOutput {
  const clean = text.trim();
  const matchedSignals: string[] = [];

  if (!clean) {
    return {
      detectedTheme: 'general_checkin',
      detectedValence: 'neutral',
      crisisAdjacent: false,
      matchedSignals: [],
      recommendedTool: 'three_word_checkin',
      disclaimer:
        'Demo-only deterministic keyword classifier. Production requires clinically validated NLP/LLM safety screening with human-in-the-loop escalation.',
    };
  }

  let crisisAdjacent = false;
  for (const regex of CRISIS_PATTERNS) {
    const match = clean.match(regex);
    if (match) {
      crisisAdjacent = true;
      matchedSignals.push(`safety_flag:"${match[0].toLowerCase()}"`);
    }
  }

  let detectedTheme: ThemeCategory = 'general_checkin';
  let recommendedTool: ToolType = 'three_word_checkin';

  for (const entry of THEME_PATTERNS) {
    const match = clean.match(entry.regex);
    if (match) {
      if (detectedTheme === 'general_checkin') {
        detectedTheme = entry.theme;
        recommendedTool = entry.tool;
      }
      matchedSignals.push(`theme:${entry.theme} ("${match[0].toLowerCase()}")`);
    }
  }

  let detectedValence: Valence = 'neutral';
  if (crisisAdjacent) {
    detectedValence = 'acute_distress';
  } else if (POSITIVE_PATTERNS.test(clean) && !STRAINED_PATTERNS.test(clean)) {
    const m = clean.match(POSITIVE_PATTERNS);
    if (m) matchedSignals.push(`valence:positive ("${m[0].toLowerCase()}")`);
    detectedValence = 'positive';
    recommendedTool = 'gratitude_anchor';
  } else if (STRAINED_PATTERNS.test(clean)) {
    const m = clean.match(STRAINED_PATTERNS);
    if (m) matchedSignals.push(`valence:strained ("${m[0].toLowerCase()}")`);
    detectedValence = 'strained';
  }

  return {
    detectedTheme,
    detectedValence,
    crisisAdjacent,
    matchedSignals,
    recommendedTool,
    disclaimer:
      'Demo-only deterministic keyword tagger (zero API keys). Production requires clinically validated safety screening, multilingual coverage, and human review.',
  };
}
