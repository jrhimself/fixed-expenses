import js from '@eslint/js';
import globals from 'globals';

export default [
  // Shared recommended rules for all JS files
  js.configs.recommended,

  // Browser globals for frontend code (ES modules: app.js, i18n.js, logica.js)
  {
    files: ['public/**/*.js'],
    languageOptions: {
      globals: globals.browser,
    },
  },

  // Node/Worker globals for backend, lib code and local scripts
  {
    files: ['functions/**/*.js', 'lib/**/*.js', 'scripts/**/*.mjs'],
    languageOptions: {
      globals: globals.node,
    },
  },

  // Test files — Vitest globals
  {
    files: ['test/**/*.js'],
    languageOptions: {
      globals: {
        ...globals.node,
        describe: 'readonly',
        it: 'readonly',
        expect: 'readonly',
        beforeEach: 'readonly',
      },
    },
  },

  {
    ignores: ['node_modules/**', 'docs/**'],
  },
];
