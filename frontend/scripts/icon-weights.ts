import type { Plugin } from 'vite'
import { ICON_WEIGHT } from '../src/shared/ui/icon/weights'

// Rollup includes source offsets on the ESTree nodes returned by this.parse.
function offsets(node: object): [number, number] {
  if ('start' in node && typeof node.start === 'number' && 'end' in node && typeof node.end === 'number') {
    return [node.start, node.end]
  }
  throw new Error('Phosphor glyph is missing source offsets')
}

/**
 * Phosphor ships all six drawings in a Map for each glyph. Tree shaking
 * removes whole glyphs but cannot remove entries in a runtime lookup. Keep
 * precisely the three weights the UI exposes and the original React nodes.
 */
export function iconWeights(): Plugin {
  const used = new Set<string>(Object.values(ICON_WEIGHT))
  return {
    name: 'phosphor-icon-weights',
    apply: 'build',
    transform(code, id) {
      if (!id.includes('/@phosphor-icons/react/dist/defs/')) return
      for (const statement of this.parse(code).body) {
        if (statement.type !== 'VariableDeclaration') continue
        for (const { init } of statement.declarations) {
          if (init?.type !== 'NewExpression' || init.callee.type !== 'Identifier' || init.callee.name !== 'Map') continue
          const entries = init.arguments[0]
          if (entries?.type !== 'ArrayExpression') continue
          const kept = new Map<string, string>()
          for (const entry of entries.elements) {
            if (entry?.type !== 'ArrayExpression') continue
            const key = entry.elements[0]
            if (key?.type === 'Literal' && typeof key.value === 'string' && used.has(key.value)) {
              kept.set(key.value, code.slice(...offsets(entry)))
            }
          }
          if (kept.size !== used.size) this.error('Incomplete Phosphor weight map in ' + id)
          const [start, end] = offsets(entries)
          return {
            code: code.slice(0, start) + '[' + [...kept.values()].join(',') + ']' + code.slice(end),
            map: null,
          }
        }
      }
      this.error('Unrecognized Phosphor glyph definition in ' + id)
    },
  }
}
