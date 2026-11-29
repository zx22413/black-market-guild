import { describe, expect, it } from 'vitest';
import { FAST_MS, GOOD_WINDOWS, MAX_GOOD_WINDOWS, IDLE_AFTER_MS, IDLE_FRAME_MS, MOTION_FRAME_MS, MOTION_TAIL_MS, PHONE_FRAME_MS, phoneRhythm, SLOW_MS, phoneFrameMs, goodWindowsFor, isPhone, judgeWindow, phoneDprLevels, startState } from '../../src/ui-v07/perf/dprPolicy';

const LEVELS = phoneDprLevels(3);

describe('phoneDprLevels', () => {
  it('stops at 1.5 and never exceeds the screen', () => {
    expect(LEVELS).toEqual([1, 1.25, 1.5]);
    expect(phoneDprLevels(1.25)).toEqual([1, 1.25]);
    expect(phoneDprLevels(0.5)).toEqual([1]);
  });
});

describe('isPhone', () => {
  it('needs touch and a small short side', () => {
    expect(isPhone(true, 440)).toBe(true);
    expect(isPhone(true, 1024)).toBe(false);
    expect(isPhone(false, 440)).toBe(false);
  });
});

describe('judgeWindow', () => {
  it('starts at the sharpest level', () => {
    expect(startState(LEVELS).level).toBe(2);
  });

  it('steps down on a slow window and stops at the bottom', () => {
    let s = startState(LEVELS);
    s = judgeWindow(s, SLOW_MS + 1, LEVELS);
    expect(s.level).toBe(1);
    s = judgeWindow(judgeWindow(s, SLOW_MS + 1, LEVELS), SLOW_MS + 1, LEVELS);
    expect(s.level).toBe(0);
  });

  it('steps up only after enough good windows in a row', () => {
    let s = judgeWindow(startState(LEVELS), 40, LEVELS);
    for (let i = 0; i < GOOD_WINDOWS - 1; i++) s = judgeWindow(s, FAST_MS, LEVELS);
    expect(s.level).toBe(1);
    s = judgeWindow(s, 20, LEVELS); // a middling window breaks the streak
    for (let i = 0; i < GOOD_WINDOWS - 1; i++) s = judgeWindow(s, FAST_MS, LEVELS);
    expect(s.level).toBe(1);
    s = judgeWindow(s, FAST_MS, LEVELS);
    expect(s.level).toBe(2);
  });

  it('waits twice as long to climb again each time a climb is undone, but never gives up', () => {
    expect(goodWindowsFor(0)).toBe(GOOD_WINDOWS);
    expect(goodWindowsFor(1)).toBe(GOOD_WINDOWS * 2);
    expect(goodWindowsFor(2)).toBe(GOOD_WINDOWS * 4);
    expect(goodWindowsFor(50)).toBe(MAX_GOOD_WINDOWS);

    let s = judgeWindow(startState(LEVELS), 40, LEVELS);
    for (let i = 0; i < GOOD_WINDOWS; i++) s = judgeWindow(s, FAST_MS, LEVELS);
    expect(s.level).toBe(2);
    s = judgeWindow(s, 40, LEVELS); // the climb is undone
    expect(s).toMatchObject({ level: 1, flips: 1 });

    for (let i = 0; i < goodWindowsFor(1) - 1; i++) s = judgeWindow(s, FAST_MS, LEVELS);
    expect(s.level).toBe(1);
    s = judgeWindow(s, FAST_MS, LEVELS);
    expect(s.level).toBe(2);
  });

  it('still climbs after many undone climbs, within the longest wait', () => {
    let s = judgeWindow(startState(LEVELS), 40, LEVELS);
    for (let round = 0; round < 6; round++) {
      for (let i = 0; i < MAX_GOOD_WINDOWS; i++) s = judgeWindow(s, FAST_MS, LEVELS);
      expect(s.level).toBe(2);
      s = judgeWindow(s, 40, LEVELS);
    }
    for (let i = 0; i < MAX_GOOD_WINDOWS; i++) s = judgeWindow(s, FAST_MS, LEVELS);
    expect(s.level).toBe(2);
  });
});

describe('judgeWindow at a capped frame time', () => {
  const top = startState(LEVELS);

  it('treats a phone holding its 30fps cap as fast, not slow', () => {
    expect(judgeWindow(top, 33.5, LEVELS, PHONE_FRAME_MS).level).toBe(top.level);
  });

  it('steps down when a phone falls well below its cap', () => {
    expect(judgeWindow(top, 50, LEVELS, PHONE_FRAME_MS).level).toBe(top.level - 1);
  });

  it('counts a 33ms average as slow when the cap is lifted', () => {
    expect(judgeWindow(top, 33.5, LEVELS).level).toBe(top.level - 1);
  });
});

describe('phoneFrameMs', () => {
  it('keeps the 30fps cap while the player is active', () => {
    expect(phoneFrameMs(0)).toBe(PHONE_FRAME_MS);
    expect(phoneFrameMs(IDLE_AFTER_MS - 1)).toBe(PHONE_FRAME_MS);
  });

  it('drops to 20fps once the phone has been left alone long enough', () => {
    expect(phoneFrameMs(IDLE_AFTER_MS)).toBe(IDLE_FRAME_MS);
    expect(IDLE_FRAME_MS).toBeGreaterThan(PHONE_FRAME_MS);
  });
});

describe('phoneFrameMs while the camera moves', () => {
  it('draws at 60fps while the camera is moving and for a short tail after', () => {
    expect(phoneFrameMs(0, 0)).toBe(MOTION_FRAME_MS);
    expect(phoneFrameMs(0, MOTION_TAIL_MS - 1)).toBe(MOTION_FRAME_MS);
    expect(MOTION_FRAME_MS).toBeLessThan(PHONE_FRAME_MS);
  });

  it('goes back to the 30fps cap once the camera has rested past the tail', () => {
    expect(phoneFrameMs(0, MOTION_TAIL_MS)).toBe(PHONE_FRAME_MS);
  });

  it('a moving camera wins over idle (a show plays with no touch)', () => {
    expect(phoneFrameMs(IDLE_AFTER_MS * 10, 0)).toBe(MOTION_FRAME_MS);
  });

  it('a camera that never moved keeps the old behaviour', () => {
    expect(phoneFrameMs(0)).toBe(PHONE_FRAME_MS);
    expect(phoneFrameMs(IDLE_AFTER_MS)).toBe(IDLE_FRAME_MS);
  });
});

describe('phoneRhythm', () => {
  it('names the rhythm the frame time belongs to', () => {
    expect(phoneRhythm(0, 0)).toBe('motion');
    expect(phoneRhythm(0, Infinity)).toBe('active');
    expect(phoneRhythm(IDLE_AFTER_MS, Infinity)).toBe('idle');
  });
});
