// The Chinese messages: the source language, and the list of message keys (`MessageKey`). Names and wording restate
// docs/game-design.md; the English terms for each are fixed in docs/i18n/en-glossary.md. Add a key here first,
// then its English in en.ts (the catalog test fails while one is missing).

export const zhHant = {
  'good.wood': '木材',
  'good.iron': '鐵礦',
  'good.spice': '香料',
  'good.arms': '軍火',
  'role.guard': '護衛',
  'role.pirate': '海盜',
  'role.smuggler': '走私商人',
  'role.customs': '海關',
  'role.diplomat': '外交官',
  'unit.crate': '{count} 箱',
} as const;

export type MessageKey = keyof typeof zhHant;
