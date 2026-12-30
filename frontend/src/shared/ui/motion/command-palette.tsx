import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { CloseIcon, type Icon, SearchIcon } from '@/shared/ui/icon'
import { cn } from '@/shared/lib/utils'

export type CommandItem = {
  id: string
  label: string
  icon?: Icon
  onSelect: () => void
}

interface Props {
  items: readonly CommandItem[]
  query: string
  label: string
  closeLabel: string
  status?: ReactNode
  onQueryChange: (value: string) => void
  onDismiss: () => void
}

/**
 * The browser owns focus containment, return focus and Escape. Only the
 * search service filters rows. Preserve its order for keyboard and pointer.
 */
export function CommandPalette({ items, query, label, closeLabel, status, onQueryChange, onDismiss }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const uid = useId()
  const [selected, setSelected] = useState<string>()
  const active = Math.max(0, items.findIndex((item) => item.id === selected))

  // Close while the dialog is still connected so focus returns to the opener.
  useLayoutEffect(() => {
    const node = dialog.current!
    node.showModal()
    return () => node.close()
  }, [])

  useEffect(() => {
    list.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
  }, [active])

  function choose(item: CommandItem) {
    onDismiss()
    item.onSelect()
  }

  return (
    <dialog
      ref={dialog}
      onCancel={onDismiss}
      onClick={(event) => { if (event.target === event.currentTarget) onDismiss() }}
      aria-label={label}
      className="search-dialog material-panel rounded-continuous-xl fixed m-auto max-h-[calc(100dvh-1rem)] w-[min(36rem,94vw)] max-w-none flex-col overflow-hidden p-0 open:flex backdrop:bg-foreground/25"
    >
      <div className="material-groove-b flex shrink-0 items-center gap-2 p-2">
        <div className="material-field flex min-w-0 flex-1 items-center gap-2 rounded-lg px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary">
          <SearchIcon className="size-4 shrink-0 text-muted-foreground" weight="bold" />
          <input
            value={query}
            onChange={(event) => {
              setSelected(undefined)
              onQueryChange(event.target.value)
            }}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || !items.length) return
              if (event.key === 'Enter') {
                event.preventDefault()
                choose(items[active]!)
              } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault()
                const offset = event.key === 'ArrowUp' ? -1 : 1
                setSelected(items[(active + offset + items.length) % items.length]!.id)
              }
            }}
            role="combobox"
            aria-label={label}
            placeholder={label}
            aria-expanded
            aria-autocomplete="list"
            aria-controls={uid}
            aria-activedescendant={items.length ? uid + '-' + active : undefined}
            className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
        </div>
        <button type="button" aria-label={closeLabel} onClick={onDismiss} className="press grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
          <CloseIcon weight="bold" />
        </button>
      </div>
      <div className="min-h-0 max-h-[62dvh] overflow-y-auto overscroll-contain p-2">
        <div ref={list} id={uid} role="listbox" aria-label={label}>
          {items.map(({ id, label: title, icon: Glyph }, index) => (
            <button
              key={id}
              role="option"
              type="button"
              id={uid + '-' + index}
              tabIndex={-1}
              aria-selected={index === active}
              onPointerMove={(event) => { if (event.pointerType === 'mouse' && index !== active) setSelected(id) }}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(items[index]!)}
              className={cn(
                'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm',
                index === active && 'bg-accent text-accent-foreground',
              )}
            >
              {Glyph ? <Glyph className="size-4 shrink-0" weight={index === active ? 'fill' : 'bold'} /> : null}
              <span className="line-clamp-2 min-w-0" title={title}>{title}</span>
            </button>
          ))}
        </div>
        <div role="status" className="text-center text-sm text-muted-foreground">{status}</div>
      </div>
    </dialog>
  )
}
