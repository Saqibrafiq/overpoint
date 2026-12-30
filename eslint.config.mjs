import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';
import tailwind from 'eslint-plugin-better-tailwindcss';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'coverage/**',
    'reports/**',
    'storybook-static/**',
    'next-env.d.ts',
  ]),
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },

  ...nextVitals,
  ...nextTs,

  {
    files: ['**/*.{ts,tsx,mts}'],
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },

  {
    files: ['**/*.tsx'],
    // eslint-config-next already registers the jsx-a11y plugin; this raises it to the strict rules.
    rules: jsxA11y.flatConfigs.strict.rules,
  },
  {
    files: ['src/**/*.tsx'],
    // Correctness only: class order belongs to Prettier.
    extends: [tailwind.configs['correctness-error']],
    settings: { 'better-tailwindcss': { entryPoint: 'src/app/globals.css' } },
    rules: {
      'better-tailwindcss/no-restricted-classes': [
        'error',
        {
          restrict: [
            {
              pattern: '^(?:.*:)?[^:\\[]*-\\[[^\\]]+\\](?:/.+)?!?$',
              message: 'Use a design token from globals.css instead of an arbitrary value.',
            },
            {
              pattern: '^(?:.*:)?\\[[^&\\]]+:[^\\]]+\\]!?$',
              message: 'Use a utility or a design token instead of an arbitrary property.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...['Literal[value=PATTERN]', 'TemplateElement[value.raw=PATTERN]'].map((selector) => ({
          selector: selector.replace(
            'PATTERN',
            '/#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\\b|\\b(?:rgb|hsl|oklch|oklab)a?\\(/i',
          ),
          message: 'Use a colour token from globals.css instead of a hard-coded colour.',
        })),
      ],
    },
  },

  {
    rules: {
      complexity: ['error', 10],
      'max-lines': ['error', { max: 250, skipBlankLines: true, skipComments: true }],
      'max-params': ['error', 3],
    },
  },

  prettier,
]);
