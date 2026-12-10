// Self-test CLI: `node packages/hive-core/src/cli-selftest.mjs`
// Runs the 17 self-tests on a fresh state and prints the result.
import { defaultState } from "./state.js";
import { runSelfTests } from "./selftests.js";

const result = runSelfTests(defaultState());
console.log(`Self-tests ${result.passed}/${result.total} passed.`);
if (result.failures.length > 0) {
  for (const f of result.failures) console.log(`FAIL ${f.name}: ${f.error}`);
  process.exit(1);
}
console.log("The Hive is operational.");
