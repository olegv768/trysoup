import type { DataLink } from '../data/types';
import { linkKindLabel } from '../data/link-kinds';

/**
 * Links from the data as rows: the label, and what kind of place it leads to.
 * Only http(s) and mailto become links (normalize decided `href`);
 * anything else, a javascript: address included, is shown as plain text.
 */
export function LinkList({ links, label }: { links: DataLink[]; label: string }) {
  if (links.length === 0) return null;
  return (
    <ul class="link-rows" aria-label={label}>
      {links.map((link, index) => (
        <li key={index}>
          <LinkText link={link} />
          {linkKindLabel(link.kind) && <span class="link-rows__kind">{linkKindLabel(link.kind)}</span>}
        </li>
      ))}
    </ul>
  );
}

function LinkText({ link }: { link: DataLink }) {
  if (!link.href) return <span dir="auto">{link.label}</span>;
  const external = !link.href.startsWith('mailto:');
  return (
    <a
      href={link.href}
      dir="auto"
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
    >
      {link.label}
    </a>
  );
}
