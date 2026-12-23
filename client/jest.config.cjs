/** Jest config: SWC transform (fast TS/TSX, no type-check at test time —
 *  `npm run build` still runs full `tsc -b`). Coverage gate: 70% lines. */
module.exports = {
  rootDir: '.',
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.{ts,tsx}', '**/*.test.{ts,tsx}'],
  setupFilesAfterEnv: ['<rootDir>/src/test/setupTests.ts'],
  transform: {
    '^.+\\.(ts|tsx)$': '<rootDir>/jest.transformer.cjs',
  },
  moduleNameMapper: {
    '\\.(css|scss|sass)$': '<rootDir>/src/test/styleMock.ts',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/main.tsx',
    '!src/vite-env.d.ts',
    '!src/test/**',
  ],
  coverageThreshold: {
    global: {
      lines: 70,
    },
  },
}
