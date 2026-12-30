import type { ReactNode } from 'react'

type DocsVideoProps = {
  src: string
  poster: string
  title: string
  caption: string
  transcriptLabel: string
  children: ReactNode
}

export function DocsVideo({
  src,
  poster,
  title,
  caption,
  transcriptLabel,
  children,
}: DocsVideoProps) {
  return (
    <figure className="material-groove-b my-6">
      <video
        aria-label={title}
        className="rounded-continuous-xl aspect-video h-auto w-full bg-muted object-cover"
        controls
        playsInline
        preload="none"
        poster={poster}
        width={1920}
        height={1080}
      >
        <source src={src} type="video/mp4" />
      </video>
      <figcaption className="pt-2 text-sm text-muted-foreground">
        <p className="m-0 leading-relaxed">{caption}</p>
        <details className="open:pb-3">
          <summary className="min-h-11 cursor-pointer py-2 font-medium text-foreground">
            {transcriptLabel}
          </summary>
          <div className="mt-2 space-y-2">{children}</div>
        </details>
      </figcaption>
    </figure>
  )
}
