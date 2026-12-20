import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import prettier from 'eslint-config-prettier';

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/coverage/**',
      'test-results/**',
      'playwright-report/**',
    ],
  },
  js.configs.recommended,

  // Server: CommonJS on Node
  {
    files: ['server/**/*.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: { ...globals.node },
    },
  },
  // Server tests import from 'vitest' (ES module syntax) but still require() the CommonJS app.
  {
    files: ['server/tests/**/*.test.js'],
    languageOptions: { sourceType: 'module' },
  },

  // Client: ES modules + JSX in the browser
  {
    files: ['client/**/*.{js,jsx}'],
    plugins: { react, 'react-hooks': reactHooks },
    languageOptions: {
      sourceType: 'module',
      globals: { ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    settings: { react: { version: 'detect' } },
    rules: {
      ...react.configs.flat.recommended.rules,
      ...react.configs.flat['jsx-runtime'].rules,
      ...reactHooks.configs.recommended.rules,
      'react/prop-types': 'off',
    },
  },
  {
    files: ['client/vite.config.js'],
    languageOptions: { globals: { ...globals.node } },
  },

  // Playwright e2e: ES modules run by Node
  {
    files: ['playwright.config.js', 'e2e/**/*.js'],
    languageOptions: { sourceType: 'module', globals: { ...globals.node } },
  },

  // Must stay last: turns off rules that clash with Prettier
  prettier,
];
