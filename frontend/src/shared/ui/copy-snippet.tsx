import { cn } from '@/shared/lib/utils'
import { CopyButton } from './copy-button'

/** Wrap long lines visually while preserving the exact text on the clipboard. */
export function CopySnippet({
  text,
  copyable = true,
  className,
}: {
  text: string
  copyable?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        'relative rounded-lg border border-border bg-muted/60 p-3 font-mono text-[13px] leading-relaxed',
        copyable ? 'pr-11 [@media(scripting:none)]:pr-3' : 'text-muted-foreground',
        className,
      )}
    >
      <pre className="whitespace-pre-wrap [overflow-wrap:anywhere]">{text}</pre>
      {copyable ? (
        <CopyButton text={text} className="absolute right-2 top-2 [@media(scripting:none)]:hidden" />
      ) : null}
    </div>
  )
}
