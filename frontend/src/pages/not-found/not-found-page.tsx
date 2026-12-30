export { RecoveryPage as default } from './not-found-recovery'

/** Throw so both humans and crawlers receive the actual HTTP status. */
export function loader() {
  throw new Response(null, { status: 404, statusText: 'Not Found' })
}
