// Simple dice expression parser/roller for D&D.
// Supports: "d20", "2d6+3", "1d8+2", "3d4-1", "d20+5", plain numbers.
const MODIFIER_RE = /([+-]?\d+)/g;

export function rollExpression(expr) {
  const normalized = (expr || '').replace(/\s/g, '').toLowerCase();
  if (!normalized) return { total: 0, detail: [] };

  // Plain number
  if (/^-?\d+$/.test(normalized)) {
    const v = parseInt(normalized, 10);
    return { total: v, detail: [{ type: 'flat', value: v }] };
  }

  let total = 0;
  const detail = [];

  // Split into terms like 2d6, +3, -1
  // Find all dice terms and flat modifiers
  const diceTermRe = /([+-]?)(\d*)d(\d+)/g;
  const flatRe = /([+-]?)(\d+)(?!d)/g;

  let lastIndex = 0;
  let match;

  // Process dice terms
  diceTermRe.lastIndex = 0;
  while ((match = diceTermRe.exec(normalized))) {
    const sign = match[1] === '-' ? -1 : 1;
    const count = parseInt(match[2] || '1', 10);
    const sides = parseInt(match[3], 10);
    const rolls = [];
    for (let i = 0; i < count; i++) {
      rolls.push(Math.floor(Math.random() * sides) + 1);
    }
    const termTotal = rolls.reduce((a, b) => a + b, 0) * sign;
    total += termTotal;
    detail.push({ type: 'dice', count, sides, rolls, sign, total: termTotal });
    lastIndex = diceTermRe.lastIndex;
  }

  // Process flat modifiers not already consumed (simplistic: find standalone numbers)
  // Remove dice terms from string then parse remaining numbers
  const remaining = normalized.replace(/[+-]?\d*d\d+/g, '');
  flatRe.lastIndex = 0;
  while ((match = flatRe.exec(remaining))) {
    const sign = match[1] === '-' ? -1 : 1;
    const value = parseInt(match[2], 10) * sign;
    total += value;
    detail.push({ type: 'flat', value, sign });
  }

  return { total, detail };
}

export function rollD20() {
  return Math.floor(Math.random() * 20) + 1;
}

export function abilityModifier(score) {
  return Math.floor((score - 10) / 2);
}

// D&D 5e skills mapped to their governing ability.
export const SKILL_ABILITY = {
  Acrobatics: 'DEX',
  'Animal Handling': 'WIS',
  Arcana: 'INT',
  Athletics: 'STR',
  Deception: 'CHA',
  History: 'INT',
  Insight: 'WIS',
  Intimidation: 'CHA',
  Investigation: 'INT',
  Medicine: 'WIS',
  Nature: 'INT',
  Perception: 'WIS',
  Performance: 'CHA',
  Persuasion: 'CHA',
  Religion: 'INT',
  'Sleight of Hand': 'DEX',
  Stealth: 'DEX',
  Survival: 'WIS',
};

export const SKILL_LIST = Object.keys(SKILL_ABILITY).sort();

export const ABILITY_SHORT = {
  STR: 'Strength',
  DEX: 'Dexterity',
  CON: 'Constitution',
  INT: 'Intelligence',
  WIS: 'Wisdom',
  CHA: 'Charisma',
};
