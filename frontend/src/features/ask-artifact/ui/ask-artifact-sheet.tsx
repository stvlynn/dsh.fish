import { useT } from '@/shared/config/i18n'
import { BottomSheet } from '@/shared/ui/motion/bottom-sheet'
import type { AskThread } from '../model/ask-thread'
import { AskArtifactPanel } from './ask-artifact-panel'

/** One dynamic import loads the panel and its mobile gestures in parallel. */
export default function AskArtifactSheet({
  open,
  onOpenChange,
  thread,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  thread: AskThread
}) {
  const t = useT()
  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={t('ask.title')}
      snapPoints={[0.72, 0.94]}
      className="bg-card"
      backdropClassName="bg-background/50"
    >
      <AskArtifactPanel thread={thread} className="flex min-h-0 flex-1 flex-col" />
    </BottomSheet>
  )
}
