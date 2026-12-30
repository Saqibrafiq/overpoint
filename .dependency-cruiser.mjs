/** @type {import("dependency-cruiser").IConfiguration} */
const config = {
  forbidden: [
    {
      name: 'no-circular',
      comment: 'Circular imports make modules impossible to reason about or load on their own.',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-unresolvable',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: 'domain-is-pure',
      comment: 'src/domain imports nothing outside src/domain, npm packages included.',
      severity: 'error',
      from: { path: '^src/domain/', pathNot: '\\.test\\.ts$' },
      to: { pathNot: '^src/domain/' },
    },
    {
      name: 'shared-stays-below-features',
      severity: 'error',
      from: { path: '^src/shared/' },
      to: { path: '^src/(app|features|workers)/' },
    },
    {
      name: 'features-do-not-import-app',
      severity: 'error',
      from: { path: '^src/features/' },
      to: { path: '^src/app/' },
    },
    {
      name: 'features-only-through-index',
      comment: 'Features use each other only through features/<name>/index.ts.',
      severity: 'error',
      from: { path: '^src/features/([^/]+)/' },
      to: {
        path: '^src/features/',
        pathNot: ['^src/features/$1/', '^src/features/[^/]+/index\\.ts$'],
      },
    },
    {
      name: 'feature-internals-are-private',
      comment: 'Code outside features uses them only through features/<name>/index.ts.',
      severity: 'error',
      from: { path: '^src/', pathNot: '^src/features/' },
      to: { path: '^src/features/', pathNot: '^src/features/[^/]+/index\\.ts$' },
    },
    {
      name: 'workers-use-domain-and-shared',
      severity: 'error',
      from: { path: '^src/workers/' },
      to: { path: '^src/(app|features)/' },
    },
    {
      name: 'pipeline-uses-domain-and-shared',
      severity: 'error',
      from: { path: '^data/pipeline/' },
      to: { path: '^src/(app|features|workers)/' },
    },
    {
      name: 'pipeline-stays-out-of-the-app',
      comment: 'The pipeline runs at build time. The app only reads the files it generates.',
      severity: 'error',
      from: { path: '^src/' },
      to: { path: '^data/' },
    },
    {
      name: 'designs-are-reference-only',
      severity: 'error',
      from: {},
      to: { path: '^src/design/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsConfig: { fileName: 'tsconfig.json' },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
    },
  },
};

export default config;
