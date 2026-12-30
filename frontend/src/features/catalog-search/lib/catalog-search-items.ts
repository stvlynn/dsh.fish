import type { Artifact } from '@/entities/artifact/model/types'
import { kindIcon } from '@/entities/artifact/model/icons'
import { SearchIcon } from '@/shared/ui/icon'
import type { CommandItem } from '@/shared/ui/motion/command-palette'

/** Enter always opens the full catalog, even as results arrive. */
export function catalogSearchItems(
  query: string,
  commands: readonly CommandItem[],
  hits: readonly Artifact[],
  searchLabel: string,
  onBrowse: (text: string) => void,
  onArtifact: (id: string) => void,
): CommandItem[] {
  const text = query.trim()
  if (text === '') return [...commands]

  const browse: CommandItem = {
    id: 'browse-search',
    label: searchLabel,
    icon: SearchIcon,
    onSelect: () => onBrowse(text),
  }

  const plugins: CommandItem[] = hits.map((artifact) => ({
    id: `artifact:${artifact.id}`,
    label: artifact.displayName,
    icon: kindIcon(artifact.kind),
    onSelect: () => onArtifact(artifact.id),
  }))

  return [browse, ...plugins]
}

export function browseSearchPath(text: string): string {
  return `/browse?q=${encodeURIComponent(text)}`
}

export function artifactPath(id: string): string {
  return `/a/${id}`
}
