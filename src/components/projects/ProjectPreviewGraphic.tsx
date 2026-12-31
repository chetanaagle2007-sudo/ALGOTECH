import type { ProjectItem, ProjectScreenshot } from '@/data/projects';

function Screenshot({ image }: { image: ProjectScreenshot }) {
  return (
    <figure className="overflow-hidden rounded-lg border border-line bg-obsidian">
      <img
        src={image.src}
        srcSet={image.src720 ? `${image.src720} 720w, ${image.src} ${image.width}w` : undefined}
        sizes={image.src720 ? '(max-width: 1024px) calc(100vw - 3.5rem), 680px' : undefined}
        alt={image.alt}
        width={image.width}
        height={image.height}
        loading="lazy"
        decoding="async"
        className="mx-auto block h-auto max-h-[35rem] w-full object-contain"
      />
      <figcaption className="border-t border-line px-3 py-2 text-xs text-slate-muted">{image.caption}</figcaption>
    </figure>
  );
}

export function ProjectPreviewGraphic({ project, gallery = false }: { project: ProjectItem; gallery?: boolean }) {
  const [cover, ...additional] = project.screenshots ?? [];
  if (!cover) return null;
  return (
    <>
      <Screenshot image={cover} />
      {gallery && additional.length > 0 && (
        <details className="mt-3 rounded-lg border border-line bg-obsidian">
          <summary className="min-h-11 cursor-pointer px-4 py-3 text-sm font-semibold text-emerald-bright">More screenshots</summary>
          <div className="grid gap-3 border-t border-line p-3">
            {additional.map((image) => <Screenshot key={image.src} image={image} />)}
          </div>
        </details>
      )}
    </>
  );
}
