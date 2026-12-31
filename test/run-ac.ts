// Runs AC test files and exits 0 only when each one ran a test and every test in it passed (none skipped or todo).
// `node --test` exits 0 for a file with no test in it; godwit needs an honest exit code.
import { resolve } from 'node:path';
import { run } from 'node:test';
import { spec } from 'node:test/reporters';

const files = process.argv.slice(2).map((f) => resolve(f));
if (files.length === 0) {
  console.error('usage: node test/run-ac.ts <test file>...');
  process.exit(1);
}

const passed = new Set<string>();
const stream = run({ files });
stream.on('test:summary', ({ file, counts }) => {
  if (file && counts.tests > 0 && counts.passed === counts.tests) passed.add(file);
});
stream.on('end', () => {
  const bad = files.filter((f) => !passed.has(f));
  for (const f of bad) console.error(`run-ac: ${f}: no test ran, or not every test passed`);
  process.exitCode = bad.length ? 1 : 0;
});
stream.compose(spec).pipe(process.stdout);
