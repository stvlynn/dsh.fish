import { useState } from 'react'
import { useT } from '@/shared/config/i18n'
import { PauseArtIcon, PlayArtIcon } from '@/shared/ui/icon'
import { observeArt } from '@/shared/ui/observe-art'
import smallWhale from './assets/breach-420.avif'
import largeWhale from './assets/breach-750.avif'

// CSS reuses the browser's selected AVIF for the two transparent patches
// around the gulls. Re-check after a cached load and every srcset switch.
function layerBirds(image: HTMLImageElement | null) {
  if (!image?.naturalWidth || !image.currentSrc) return
  const frame = image.parentElement
  frame?.style.setProperty('--breach', 'url("' + image.currentSrc + '")')
  frame?.setAttribute('data-layered', '')
}

export function Breach() {
  const t = useT()
  const [paused, setPaused] = useState(false)
  const Icon = paused ? PlayArtIcon : PauseArtIcon
  const label = t(paused ? 'home.playArt' : 'home.pauseArt')

  return (
    <div
      ref={observeArt}
      data-art="breach"
      data-paused={paused}
      className="relative row-start-1 mx-auto w-[min(54vw,13rem,36svh)] sm:w-64 md:col-start-2 md:w-full"
    >
      <img
        ref={layerBirds}
        onLoad={(event) => layerBirds(event.currentTarget)}
        width="750"
        fetchPriority="high"
        height="500"
        alt=""
        src={largeWhale}
        srcSet={`${smallWhale} 420w, ${largeWhale} 750w`}
        sizes="(max-width: 639px) 207px, (max-width: 767px) 256px, (max-width: 1152px) 44vw, 500px"
        className="w-full"
      />
      <span aria-hidden className="sea-spray" />
      <span aria-hidden className="sea-light" />
      <button
        type="button"
        aria-label={label}
        title={label}
        onClick={() => setPaused(!paused)}
        className="art-toggle press absolute right-0 top-0 hidden size-7 place-items-center rounded-full text-muted-foreground hover:bg-muted focus-visible:outline-ring"
      >
        <Icon weight="fill" className="size-3.5" />
      </button>
    </div>
  )
}
