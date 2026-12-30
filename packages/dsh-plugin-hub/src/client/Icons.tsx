import { Bolt } from '@astrafoundry/icons/bolt'
import { ChevronDown } from '@astrafoundry/icons/chevron-down'
import { Layers } from '@astrafoundry/icons/layers'
import { Package } from '@astrafoundry/icons/package'
import { Search } from '@astrafoundry/icons/search'
import { Sliders } from '@astrafoundry/icons/sliders'
import { CircleCheck } from '@astrafoundry/icons/circle-check'
import { Download } from '@astrafoundry/icons/download'
import { ExternalLink } from '@astrafoundry/icons/external-link'
import { FileText } from '@astrafoundry/icons/file-text'
import { LoaderCircle } from '@astrafoundry/icons/loader-circle'
import { ShieldCheck } from '@astrafoundry/icons/shield-check'
import { Store } from '@astrafoundry/icons/store'
import { Trash } from '@astrafoundry/icons/trash'
import { User } from '@astrafoundry/icons/user'
import { X } from '@astrafoundry/icons/x'
import { version, type ComponentProps } from 'react'

// The host supplies React. React 19 deduplicates the motion sheets per document.
// On older hosts keep the drawings without repeating a sheet in every card.
const motion = Number.parseInt(version, 10) >= 19
type Props = ComponentProps<typeof Store>

function icon(Glyph: typeof Store, defaultSize: number) {
  return function HubIcon({ size = defaultSize, animated = true, ...props }: Props): React.JSX.Element {
    return <Glyph size={size} animated={motion && animated} {...props} />
  }
}

export const SearchIcon = icon(Search, 16)
export const ExpandIcon = icon(ChevronDown, 14)
export const ProfileIcon = icon(Layers, 15)
const kinds = new Map([
  ['bundle', Package], ['profile', Layers], ['skill', Bolt], ['agent-preset', Sliders],
])

export function KindIcon({ kind }: { kind: string }): React.JSX.Element {
  const Drawing = kinds.get(kind) ?? Package
  return (
    <span className="dshFish__kindIcon" data-kind={kind}>
      <Drawing size={21} strokeWidth={1.3} animated={motion} />
    </span>
  )
}

export const DownloadIcon = icon(Download, 14)
export const TrashIcon = icon(Trash, 14)
export const VerifiedIcon = icon(ShieldCheck, 14)
export const ExternalLinkIcon = icon(ExternalLink, 12)
export const CloseIcon = icon(X, 16)
export const UserIcon = icon(User, 18)
export const DocIcon = icon(FileText, 14)
export const StorefrontIcon = icon(Store, 18)

export function SpinnerIcon({ size = 14, animated = true, ...props }: Props): React.JSX.Element {
  // Sunbeam's pending state draws a progress arc. Its stylesheet handles reduced motion.
  return motion && animated
    ? <CircleCheck {...props} size={size} state="pending" />
    : <LoaderCircle {...props} size={size} animated={false} />
}
