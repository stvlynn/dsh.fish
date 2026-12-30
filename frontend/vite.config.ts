import { Buffer } from 'node:buffer'
import { readFile } from 'node:fs/promises'
import { cloudflare } from '@cloudflare/vite-plugin'
import { reactRouter } from '@react-router/dev/vite'
import tailwindcss from '@tailwindcss/vite'
import { fumadocsMdx } from 'fumadocs-mdx/vite'
import { defineConfig, type Plugin } from 'vite'
import tsconfigPaths from 'vite-tsconfig-paths'

/**
 * `@types/mdx` is a .d.ts package whose `index.d.ts` imports `mdx/types` and
 * `*.mdx`. Vite's dep optimizer treats it as JS, and the Cloudflare workerd
 * dev server dies. Stub those specifiers so types stay for `tsc` only.
 */
function stubMdxTypesPackage(): Plugin {
  const virtual = '\0stub-mdx-types'
  const esbuildPlugin = {
    name: 'stub-mdx-types',
    setup(build: {
      onResolve: (
        options: { filter: RegExp },
        callback: () => { path: string; namespace: string },
      ) => void
      onLoad: (
        options: { filter: RegExp; namespace: string },
        callback: () => { contents: string; loader: 'js' },
      ) => void
    }) {
      build.onResolve({ filter: /^(mdx\/types(?:\.js)?|@types\/mdx|\*\.mdx)$/ }, () => ({
        path: 'stub-mdx-types',
        namespace: 'stub-mdx-types',
      }))
      build.onLoad({ filter: /.*/, namespace: 'stub-mdx-types' }, () => ({
        contents: 'export {}',
        loader: 'js',
      }))
    },
  }

  return {
    name: 'stub-mdx-types',
    enforce: 'pre',
    config() {
      return {
        optimizeDeps: {
          exclude: ['@types/mdx'],
          esbuildOptions: { plugins: [esbuildPlugin] },
        },
        ssr: {
          optimizeDeps: {
            exclude: ['@types/mdx'],
            esbuildOptions: { plugins: [esbuildPlugin] },
          },
        },
      }
    },
    resolveId(id) {
      if (id === 'mdx/types' || id === 'mdx/types.js' || id === '@types/mdx' || id === '*.mdx') {
        return virtual
      }
    },
    load(id) {
      if (id === virtual) return 'export {}'
    },
  }
}

export default defineConfig({
  // Discover lazy session and Q&A dependencies before the first interaction.
  // A late Vite re-optimization reloads active pages and discards drafts.
  optimizeDeps: { include: ['better-auth/react', 'better-auth/client/plugins', 'motion/react'] },
  // Keep the shared glyphs together instead of issuing a module request
  // per icon. Leave React in the framework's shared runtime.
  environments: {
    client: {
      build: {
        rollupOptions: {
          output: {
            onlyExplicitManualChunks: true,
            manualChunks(id) {
              if (id.includes('/@astrafoundry/icons/dist/')) return 'icons'
            },
          },
        },
      },
    },
  },
  ssr: { noExternal: ['@dsh-fish/backend'] },
  plugins: [
    stubMdxTypesPackage(),
    ...(process.env.DSH_RUNTIME === 'node'
      ? [
          {
            name: 'node-wasm-modules',
            enforce: 'pre' as const,
            async load(id: string) {
              if (!id.endsWith('.wasm')) return
              const bytes = await readFile(id)
              return `export default new WebAssembly.Module(Uint8Array.from(atob("${Buffer.from(bytes).toString('base64')}"), c => c.charCodeAt(0)))`
            },
          },
        ]
      : []),
    // Compile MDX at build time and generate separate server/browser indexes.
    // The browser index uses dynamic imports, so each article is its own chunk.
    fumadocsMdx(),
    // Runs dev and preview inside workerd, so local behavior matches production
    // bindings rather than a Node emulation of them.
    ...(process.env.DSH_RUNTIME === 'node'
      ? []
      : [
          cloudflare({
            viteEnvironment: { name: 'ssr' },
            ...(process.env.DSH_E2E_WORKER_CONFIG
              ? { configPath: process.env.DSH_E2E_WORKER_CONFIG }
              : {}),
            // CI uses local fixtures and has no Cloudflare account credentials.
            // Production deployment still reads the remote VPC binding from Wrangler.
            remoteBindings: !process.env.CI,
          }),
        ]),
    tailwindcss(),
    reactRouter(),
    tsconfigPaths(),
  ],
})
