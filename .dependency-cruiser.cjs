const source = "^apps/web/src/";
const features = `${source}features/`;
const tests = "[.](test|spec)[.][cm]?[jt]sx?$|(^|/)(fixtures|tools|web-e2e)/";
const models = `${source}(features/[^/]+|shared)/model/`;
const rules = [
  {
    name: "no-cycles",
    from: {},
    to: { circular: true },
  },
  {
    name: "features-are-independent",
    from: { path: `${features}([^/]+)/` },
    to: { path: features, pathNot: `${features}$1/` },
  },
  {
    name: "use-public-feature-entries",
    from: { path: source, pathNot: features },
    to: { path: features, pathNot: `${features}[^/]+/index[.]ts$` },
  },
  {
    name: "features-and-shared-do-not-import-composition",
    from: { path: `${source}(features|shared)/` },
    to: { path: `${source}app/` },
  },
  {
    name: "shared-does-not-import-features",
    from: { path: `${source}shared/` },
    to: { path: features },
  },
  {
    name: "pure-models-depend-only-on-models",
    from: { path: models, pathNot: tests },
    to: { pathNot: models },
  },
  {
    name: "product-does-not-import-test-code",
    from: { path: source, pathNot: tests },
    to: {
      path: `${tests}|node_modules/(vitest|@vitest|@playwright|@solidjs/testing-library|@testing-library)/`,
    },
  },
];

module.exports = {
  forbidden: rules.map((rule) => ({ ...rule, severity: "error" })),
  options: {
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["browser", "import", "default"],
    },
    doNotFollow: { path: "node_modules" },
  },
};
