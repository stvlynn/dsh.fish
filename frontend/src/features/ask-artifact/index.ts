import { lazy } from 'react'

export const AskArtifactPanel = lazy(() =>
  import('./ui/ask-artifact-panel').then(({ AskArtifactPanel }) => ({ default: AskArtifactPanel })),
)
export const AskArtifactSheet = lazy(() => import('./ui/ask-artifact-sheet'))
export { createAskThread } from './model/ask-thread'
export { AskSuggestions } from './ui/ask-suggestions'
export {
  pickSuggestedQuestions,
  SUGGESTED_QUESTION_COUNT,
  SUGGESTED_QUESTION_KEYS,
} from './lib/suggested-questions'
export { startAskStream, AskHttpError, parseSseFrame, readSse } from './api/ask-stream'
export {
  applyAskEvent,
  startTurn,
  emptyAskSession,
  githubBlobUrl,
  deepWikiSearchUrl,
} from './model/ask-session'
