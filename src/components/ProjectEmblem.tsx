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
 * The image loads lazily; until it arrives the part stands in its place, so the spot is never
 * an empty square.
 */
export function ProjectEmblem({ project, part }: { project: Project; part: PartKind }) {
  const [state, setState] = useState<'wait' | 'shown' | 'broken'>('wait');
  const image = project.image;
  const icon = (
    <PartIcon key="part" kind={part} tone={statusInfo(project.status).tone} letter={initial(project.name)} />
  );
  if (!image?.local || state === 'broken') return icon;
  return (
    <>
      {state === 'wait' && icon}
      <img
        key="image"
        class="emblem emblem--image"
        data-state={state}
        src={image.url}
        alt=""
        width={44}
        height={44}
        loading="lazy"
        decoding="async"
        onLoad={() => setState('shown')}
        onError={() => setState('broken')}
      />
    </>
  );
}
