import { useState } from 'preact/hooks';
import type { DataImage } from '../data/types';

/**
 * Local images load normally and disappear if the file is missing.
 * Images on other hosts are not fetched automatically (the page must not
 * reach outside its own server), so they are offered as a link instead.
 */
export function ProjectImage({ image, class: className }: { image: DataImage; class?: string }) {
  const [broken, setBroken] = useState(false);
  if (broken) return null;

  if (!image.local) {
    return (
      <a href={image.url} target="_blank" rel="noopener noreferrer">
        Image on {new URL(image.url).host}
      </a>
    );
  }

  return (
    <img
      src={image.url}
      alt=""
      width={72}
      height={72}
      decoding="async"
      onError={() => setBroken(true)}
      class={className}
    />
  );
}
