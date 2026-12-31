import type { ReactNode } from 'react';

// Vite fingerprints these URLs. The browser only fetches the photographs it displays.
const pictures = import.meta.glob<string>('../images/*.webp', { eager: true, query: '?url', import: 'default' });

export function Photo({ name, lazy = false }: { name: string; lazy?: boolean }) {
  const src = pictures[`../images/${name}.webp`];
  return src ? <img className="photo" data-scene={name} alt="" loading={lazy ? 'lazy' : 'eager'} src={src} /> : null;
}

export default function Cover({ name, children }: { name: string; children: ReactNode }) {
  return (
    <header className="intro">
      <Photo name={name} />
      <div>{children}</div>
    </header>
  );
}
