import { useState } from 'preact/hooks';
import type { Project } from '../data/types';
import type { PartKind } from '../data/board';
import { statusInfo } from '../data/status';
import { PartIcon } from './PartIcon';
import { initial } from '../data/initial';

/**
 * The mark beside a project's name: its own image when site.json gives one on this server,
 * else (or when the file is missing) the part it is drawn as on the hero's motherboard.
 * Images on other hosts are never fetched here: the page must not reach outside its server.
 */
export function ProjectEmblem({ project, part }: { project: Project; part: PartKind }) {
  const [broken, setBroken] = useState(false);
  const image = project.image;
  if (image?.local && !broken) {
    return (
      <img
        class="emblem emblem--image"
        src={image.url}
        alt=""
        width={44}
        height={44}
        loading="lazy"
        decoding="async"
        onError={() => setBroken(true)}
      />
    );
  }
  return <PartIcon kind={part} tone={statusInfo(project.status).tone} letter={initial(project.name)} />;
}
