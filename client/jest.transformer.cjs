/**
 * Minimal SWC transformer for Jest with two adaptations:
 * 1. Automatic JSX runtime (no React import needed in components/tests).
 * 2. `import.meta.env` -> `process.env` (Jest runs CommonJS, where
 *    `import.meta` is a syntax error; Vite handles the real thing).
 * Type-checking stays with `npm run build` (tsc -b) by design.
 */
const { transformSync } = require('@swc/core')

module.exports = {
  process(sourceText, sourcePath) {
    const isTsx = sourcePath.endsWith('.tsx')
    const replaced = sourceText.replaceAll('import.meta.env', 'process.env')
    const result = transformSync(replaced, {
      filename: sourcePath,
      jsc: {
        parser: { syntax: 'typescript', tsx: isTsx },
        transform: { react: { runtime: 'automatic' } },
        target: 'es2022',
      },
      module: { type: 'commonjs' },
      sourceMaps: true,
    })
    return { code: result.code, map: result.map }
  },
}
