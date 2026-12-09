import { describe, expect, it } from 'vitest';
import { completedCount, parseProgress, toggleSection, topicPercent, totalCompleted } from './progress';

describe('progress', () => {
  it('starts empty: no fake progress', () => {
    expect(parseProgress(null)).toEqual({});
    expect(topicPercent({}, 'dfa')).toBe(0);
  });

  it('toggles a section on and off', () => {
    const on = toggleSection({}, 'dfa', 'concept');
    expect(completedCount(on, 'dfa')).toBe(1);
    expect(toggleSection(on, 'dfa', 'concept')).toEqual({});
  });

  it('computes percent over all seven sections', () => {
    const p = toggleSection(toggleSection({}, 'pda', 'concept'), 'pda', 'definitions');
    expect(topicPercent(p, 'pda')).toBe(29);
    expect(totalCompleted(p, ['pda', 'dfa'])).toBe(2);
  });

  it('ignores malformed or unknown stored data', () => {
    expect(parseProgress('not json')).toEqual({});
    expect(parseProgress('[1,2]')).toEqual({});
    expect(parseProgress('{"dfa":["concept","bogus","concept"],"x":5}')).toEqual({ dfa: ['concept'] });
  });
});
