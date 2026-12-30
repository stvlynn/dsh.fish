/** A callback ref runs once per mounted illustration, including lazily opened sheets. */
export function observeArt(node: HTMLElement | null) {
  if (!node || typeof IntersectionObserver === 'undefined') return
  const observer = new IntersectionObserver(([entry]) => {
    node.toggleAttribute('data-in-view', Boolean(entry?.isIntersecting))
  })
  observer.observe(node)
  return () => observer.disconnect()
}
