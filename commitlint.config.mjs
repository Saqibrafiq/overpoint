const scopes = [
  // features
  'match-browser',
  'replay',
  'win-probability',
  'what-if',
  'match-report',
  // layers
  'domain',
  'ui',
  'data',
  'model',
  'i18n',
  // cross-cutting
  'a11y',
  'config',
  'deps',
];

/** @type {import("@commitlint/types").UserConfig} */
const config = {
  extends: ['@commitlint/config-conventional'],
  plugins: [
    {
      rules: {
        'no-co-authors': ({ raw }) => [
          !/^\s*co-authored-by\s*:/im.test(raw ?? ''),
          'commits have a single author: remove the co-author trailer',
        ],
      },
    },
  ],
  rules: {
    'no-co-authors': [2, 'always'],
    'scope-enum': [2, 'always', scopes],
  },
};

export default config;
