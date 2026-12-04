import { lookup } from './lookup';

/**
 * One language for status everywhere: the mark on a card, the filter, the section head,
 * the count under the headline. Known statuses get interface words; any other status
 * is shown exactly as the data gives it.
 */
export type StatusTone = 'ready' | 'beta' | 'building' | 'other' | 'archived';

export interface StatusInfo {
  tone: StatusTone;
  /** The words on the status mark. */
  label: string;
  /** Lower comes first when projects are sorted and grouped. */
  rank: number;
}

const KNOWN: Record<string, StatusInfo> = {
  released: { tone: 'ready', label: 'Ready to use', rank: 0 },
  beta: { tone: 'beta', label: 'In beta', rank: 1 },
  in_development: { tone: 'building', label: 'In development', rank: 2 },
  archived: { tone: 'archived', label: 'Archived', rank: 4 },
};

export function statusInfo(status: string): StatusInfo {
  return lookup(KNOWN, status) ?? { tone: 'other', label: status || 'Status not given', rank: 3 };
}

/** How the home page presents one status: section head, filter name, count phrase, one line for a newcomer. */
export interface StatusGroup {
  tone: StatusTone;
  title: string;
  filter: string;
  /** Completes "N …" in the count under the headline. */
  count: string;
  intro?: string;
  /** The same in the singular, under the status mark of one project's page. */
  meaning?: string;
  layout: 'grid' | 'rows';
}

const GROUPS: Record<StatusTone, StatusGroup> = {
  ready: {
    tone: 'ready',
    title: 'Ready to use today',
    filter: 'Ready to use',
    count: 'ready to use today',
    intro: 'Released and supported. You can start with these now.',
    meaning: 'Released and supported: you can use it today.',
    layout: 'grid',
  },
  beta: {
    tone: 'beta',
    title: 'In beta',
    filter: 'In beta',
    count: 'to try in beta',
    intro: 'They work and you can try them, but they are still changing.',
    meaning: 'You can try it today, but it is still changing.',
    layout: 'grid',
  },
  building: {
    tone: 'building',
    title: 'Still in development',
    filter: 'In development',
    count: 'still being built',
    intro: 'Not available yet. This is what is on the way.',
    meaning: 'Not available yet: it is still being built.',
    layout: 'rows',
  },
  other: {
    tone: 'other',
    title: 'Other projects',
    filter: 'Other',
    count: 'with another status',
    intro: 'Their status is not one of the usual four, so it is shown as the team wrote it.',
    layout: 'grid',
  },
  archived: {
    tone: 'archived',
    title: 'Archived',
    filter: 'Archived',
    count: 'no longer developed',
    intro: 'No longer developed. Kept for reference.',
    meaning: 'No longer developed. Kept for reference.',
    layout: 'rows',
  },
};

export const GROUP_ORDER: StatusTone[] = ['ready', 'beta', 'building', 'other', 'archived'];

export function statusGroup(tone: StatusTone): StatusGroup {
  return GROUPS[tone];
}
