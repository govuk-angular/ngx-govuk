// @ts-check
import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import angular from 'angular-eslint';
import prettier from 'eslint-config-prettier';

export default defineConfig(
  {
    // scripts/fixtures holds deliberately unusual code for the API extractor's tests.
    ignores: [
      'dist/',
      'out-tsc/',
      'coverage/',
      '.angular/',
      'tmp/',
      'scripts/fixtures/',
    ],
  },

  // TypeScript, shared by every project
  {
    files: ['**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/prefer-standalone': 'off',
    },
  },

  // Templates, shared by every project
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended],
  },

  // Library: ngx-govuk
  {
    files: ['projects/ngx-govuk/**/*.ts'],
    rules: {
      '@angular-eslint/component-class-suffix': ['error', { suffixes: [''] }],
      '@angular-eslint/directive-class-suffix': ['error', { suffixes: [''] }],
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'ngxGovuk', style: 'camelCase' },
      ],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'ngx-govuk', style: 'kebab-case' },
      ],
    },
  },

  // Library components, which also run on Angular 21, where OnPush isn't the default
  {
    files: ['projects/ngx-govuk/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "Decorator[expression.callee.name='Component']:not(:has(Property[key.name='changeDetection']))",
          message: 'Set changeDetection to OnPush: Angular 21 needs it.',
        },
      ],
    },
  },

  // Demo app
  {
    files: ['projects/website/**/*.ts'],
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'ngxGovuk', style: 'camelCase' },
      ],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: ['ngx-govuk', 'app'], style: 'kebab-case' },
      ],
    },
  },

  // Turn off rules that conflict with Prettier (must be last)
  prettier,
);
