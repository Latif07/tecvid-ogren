// Runs every test file with coverage collection and fails when a test fails or line coverage is below the threshold.
// Run: npm run test:coverage   (COVERAGE_MIN overrides the threshold, JOBS the number of parallel test files)
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const { serve } = require('./unit/harness');
const { report } = require('./coverage/report');

const THRESHOLD = 64;
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'tecvid-coverage-'));
// kelime-degerlendirme.js is not listed: it needs reciter recordings from another branch and ffmpeg
const tests = ['smoke.js', 'offline-lock-merge.js', 'cocuk-sorulari.js', ...fs.readdirSync(path.join(__dirname, 'unit')).filter(f => f.endsWith('.test.js')).sort().map(f => 'unit/' + f)];

const runTest = file => new Promise(done => {
  const started = Date.now();
  const child = spawn(process.execPath, ['-r', path.join(__dirname, 'coverage/collect.js'), path.join(__dirname, file)], { env: Object.assign({}, process.env, { COVERAGE_DIR: DIR }) });
  let out = '';
  child.stdout.on('data', d => out += d); child.stderr.on('data', d => out += d);
  const timer = setTimeout(() => child.kill('SIGKILL'), 15 * 60000);
  child.on('close', code => {
    clearTimeout(timer);
    const lines = out.split('\n');
    console.log(`\n== ${file} (${Math.round((Date.now() - started) / 1000)}s) ${code === 0 ? 'passed' : 'FAILED'}`);
    console.log(code === 0 ? lines.filter(l => /^KNOWN-FAILING/.test(l)).join('\n') : lines.filter(l => !/^OK /.test(l)).slice(-60).join('\n'));
    done({ file, code, ok: lines.filter(l => /^OK /.test(l)).length, known: lines.filter(l => /^KNOWN-FAILING/.test(l)).length });
  });
});

(async () => {
  const server = await serve(8080); // cocuk-sorulari.js expects the app on port 8080
  const queue = [...tests], results = [];
  const worker = async () => { while (queue.length) results.push(await runTest(queue.shift())); };
  await Promise.all(Array.from({ length: Number(process.env.JOBS) || Math.min(4, os.cpus().length) }, worker));
  await server.stop();
  const covered = report(DIR, Number(process.env.COVERAGE_MIN || THRESHOLD));
  const bad = results.filter(r => r.code !== 0);
  console.log(`\n${results.length} test files, ${results.reduce((s, r) => s + r.ok, 0)} checks passed, ${results.reduce((s, r) => s + r.known, 0)} known-failing`);
  if (bad.length) console.log('Failed files: ' + bad.map(r => r.file).join(', '));
  fs.rmSync(DIR, { recursive: true, force: true });
  process.exit(bad.length || !covered ? 1 : 0);
})();
