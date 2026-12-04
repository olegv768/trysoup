import { describe, expect, it } from 'vitest';
import { GROUP_ORDER, statusGroup, statusInfo } from './status';

describe('statusInfo', () => {
  it('knows the four statuses of the format', () => {
    expect(statusInfo('released')).toMatchObject({ tone: 'ready', label: 'Ready to use' });
    expect(statusInfo('archived').tone).toBe('archived');
  });

  it.each(['sunset_2027', 'constructor', '__proto__', 'toString'])('shows %s as given', (status) => {
    expect(statusInfo(status)).toEqual({ tone: 'other', label: status, rank: 3 });
  });

  it('has interface words for a missing status', () => {
    expect(statusInfo('').label).toBe('Status not given');
  });
});

describe('statusGroup', () => {
  it('names each known status with the same words as its mark', () => {
    for (const status of ['released', 'beta', 'in_development', 'archived']) {
      const info = statusInfo(status);
      expect(statusGroup(info.tone).filter).toBe(info.label);
    }
  });

  it('has a group for every tone, in reading order', () => {
    expect(GROUP_ORDER.map((tone) => statusGroup(tone).tone)).toEqual(GROUP_ORDER);
  });
});
