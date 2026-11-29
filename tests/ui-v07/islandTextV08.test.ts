import { describe, expect, it } from 'vitest';
import { RULES_V07, RULES_V08 } from '../../src/v07/game';
import { ISLAND_TEXT, islandText } from '../../src/ui-v07/labels';
import { ISLAND_GLANCE, islandGlance } from '../../src/ui-v07/table/islandGlance';
import { crateRowText } from '../../src/ui-v07/table3d/ShipPicker';

describe('island lines by rules', () => {
  it('are the design document lines under the official rules', () => {
    expect(islandText(RULES_V07, 'free-port')).toBe(ISLAND_TEXT['free-port']);
    expect(islandText(RULES_V07, 'lighthouse')).toBe(ISLAND_TEXT.lighthouse);
    expect(islandGlance(RULES_V07, 'free-port')).toBe(ISLAND_GLANCE['free-port']);
  });

  it('word the two islands the V0.8 prototype changes from its numbers', () => {
    expect(islandText(RULES_V08, 'free-port')).toEqual({ pro: '所有船的船費減半', con: '沒有缺點' });
    // 2026-11-29: the lighthouse's +1 only tops up to 4, so it has no drawback left.
    expect(islandText(RULES_V08, 'lighthouse')).toEqual({ pro: '自己的船骰 3 以上時 +1，最多補到 4；海關免部署費', con: '沒有缺點' });
    expect(islandGlance(RULES_V08, 'free-port').map((i) => i.text)).toEqual(['所有船費減半']);
    expect(islandGlance(RULES_V08, 'lighthouse').map((i) => i.text)).toEqual(['出航 +1（骰 3 以上，最多到 4）', '海關免費']);
    expect(islandText(RULES_V08, 'mine')).toEqual({ ...ISLAND_TEXT.mine, con: '木材只在第 1、4、7、10 回合生產' });
  });

  it('drops the smuggler port arms drawback once its arms can be covered (2026-11-29)', () => {
    expect(islandText(RULES_V07, 'smuggler-port')).toBe(ISLAND_TEXT['smuggler-port']);
    expect(islandText(RULES_V08, 'smuggler-port')).toEqual({ ...ISLAND_TEXT['smuggler-port'], con: '部署護衛 +50 G' });
    expect(islandGlance(RULES_V07, 'smuggler-port')).toBe(ISLAND_GLANCE['smuggler-port']);
    expect(islandGlance(RULES_V08, 'smuggler-port').map((i) => i.text)).toEqual(['每回合 +1', '幽靈號船費 0', '部署費 +50 G']);
  });
});

describe('crate table row text', () => {
  it('names what the row pays', () => {
    expect(crateRowText({ sinks: true, lose: 0, percent: 0 })).toBe('沉');
    expect(crateRowText({ sinks: false, lose: 0, percent: 100 })).toBe('全到');
    expect(crateRowText({ sinks: false, lose: 2, percent: 100 })).toBe('掉 2');
    expect(crateRowText({ sinks: false, lose: 0, percent: 250 })).toBe('×2.5');
    expect(crateRowText({ sinks: false, lose: 1, percent: 150 })).toBe('掉 1 ×1.5');
  });
});
