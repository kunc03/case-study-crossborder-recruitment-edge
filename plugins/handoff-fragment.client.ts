import { captureHandoffFragment } from '~/utils/handoffFragment';

// Module scope, not setup(): this runs while the entry bundle's modules are
// still being evaluated, which is the only point guaranteed to be ahead of the
// router's initial resolve. `enforce: 'pre'` below is belt and braces.
captureHandoffFragment();

export default defineNuxtPlugin({
  name: 'handoff-fragment',
  enforce: 'pre',
  setup() {
    // No-op if the module-scope call above already ran, which it always should.
    // Kept as a fallback in case a bundler ever defers this module's evaluation.
    captureHandoffFragment();
  },
});
