import type { Catalog } from '../core';
import type { tutuiZh } from '../zh/tutui';

// English for src/i18n/zh/tutui.ts. Terms follow docs/i18n/en-glossary.md; keep labels short.

export const tutuiEn: Catalog<keyof typeof tutuiZh> = {
  'tutui.menu.title': 'Tutorial',
  'tutui.menu.note': 'Play Basics first, then pick what you want to learn. Every lesson can be replayed.',
  'tutui.menu.group.basics': 'Basics',
  'tutui.menu.group.growth': 'Growth & Tides',
  'tutui.menu.group.roles': 'Roles',
  'tutui.menu.group.opening': 'Setup',
  'tutui.menu.done': 'Done',
  'tutui.menu.notDone': 'Not done',
  'tutui.menu.back': 'Back',
  'tutui.menu.prev': 'Previous page',
  'tutui.menu.nextPage': 'Next page',
  'tutui.menu.page': '{page} / {total}',
  'tutui.coach.todoReady': 'Ready. Press Submit.',
  'tutui.coach.aria': 'Tutorial hint',
  'tutui.coach.count': '{number}/{total}',
  'tutui.coach.leave': 'Leave',
  'tutui.coach.next': 'Next',
  'tutui.end.replay': 'Replay',
  'tutui.end.menu': 'Tutorial Menu',
  'tutui.end.next': 'Next: {title}',
  'tutui.screen.loading': 'Preparing the harbor…',
  'tutui.die.aria': 'Final value {successMin} to {dieMax} arrives (may lose crates), 1 to {sinkMax} sinks',
  'tutui.die.start': 'Raw roll',
  'tutui.die.event': 'Event',
  'tutui.die.role': 'Role',
  'tutui.die.equals': '=',
  'tutui.die.final': 'Final value',
  'tutui.die.sink': 'Sinks',
  'tutui.die.arrive': 'Arrives (may lose crates)',
};
