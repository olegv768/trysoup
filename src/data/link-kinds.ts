import { lookup } from './lookup';

/** Interface words for the link kinds the format names. Any other kind is a plain link. */
const LINK_KINDS: Record<string, string> = {
  site: 'Website',
  docs: 'Documentation',
  github: 'Source code',
  download: 'Download',
  paper: 'Paper',
  video: 'Video',
  community: 'Community',
  social: 'Social',
};

export function linkKindLabel(kind: string): string | undefined {
  return lookup(LINK_KINDS, kind);
}
