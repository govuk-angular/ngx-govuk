// Checks the built library works in an app on each supported version of
// Angular. See compat/README.md.
import { spawn } from 'node:child_process';
import {
  cpSync,
  existsSync,
  globSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const LIBRARY = join(ROOT, 'dist/ngx-govuk');
const EXAMPLES = join(
  ROOT,
  'projects/website/src/app/routes/components/examples',
);

/**
 * The TypeScript version each supported major version of Angular needs. Keep it in step
 * with the library's peer dependencies, which the install also checks.
 */
const VERSIONS: Record<string, { typescript: string }> = {
  '21': { typescript: '~5.9.0' },
  '22': { typescript: '~6.0.0' },
};

/**
 * Installs the apps, as npm 10, which comes with Node 22, crashes on Vitest's
 * peer dependencies: "Cannot read properties of null (reading 'edgesOut')".
 */
const NPM = ['--yes', 'npm@11'];

interface Target {
  major: string;
  version: string;
}

/** The first and latest release of a major version. */
function targets(major: string): Target[] {
  return [`${major}.0.0`, `^${major}.0.0`].map((version) => ({
    major,
    version,
  }));
}

function packageJson({ major, version }: Target, tarball: string) {
  const { typescript } = VERSIONS[major];
  return {
    name: `compat-${major}`,
    private: true,
    dependencies: {
      '@angular/common': version,
      '@angular/compiler': version,
      '@angular/core': version,
      '@angular/forms': version,
      '@angular/platform-browser': version,
      '@angular/router': version,
      'govuk-frontend': '^6.6.0',
      'ngx-govuk': `file:${tarball}`,
      rxjs: '^7.8.0',
      tslib: '^2.6.0',
    },
    devDependencies: {
      '@angular/build': version,
      '@angular/cli': version,
      '@angular/compiler-cli': version,
      jsdom: '^26.1.0',
      typescript,
      // The first releases of both versions only accept Vitest 4.
      vitest: '^4.0.8',
    },
  };
}

/** Writes a module that lists every example, and returns how many there are. */
function writeExamples(app: string) {
  const files = globSync('**/*.component.ts', { cwd: EXAMPLES }).sort();
  if (!files.length) throw new Error(`No examples found in ${EXAMPLES}`);
  const paths = files.map((file) =>
    file.replaceAll('\\', '/').replace(/\.component\.ts$/, ''),
  );
  cpSync(EXAMPLES, join(app, 'src/examples'), { recursive: true });
  writeFileSync(
    join(app, 'src/examples.ts'),
    [
      `import { Type } from '@angular/core';`,
      ...paths.map(
        (path, i) =>
          `import * as example${i} from './examples/${path}.component';`,
      ),
      `export const EXAMPLES: { path: string; component: Type<unknown> }[] = [`,
      ...paths.map(
        (path, i) =>
          `  { path: '${path}', component: Object.values(example${i})[0] },`,
      ),
      `];`,
    ].join('\n'),
  );
  return paths.length;
}

/** Runs a command and returns its output, which the error includes on failure. */
function run(cwd: string, command: string, ...args: string[]) {
  return new Promise<string>((done, fail) => {
    const child = spawn(command, args, {
      cwd,
      env: { ...process.env, NG_CLI_ANALYTICS: 'false' },
    });
    let output = '';
    child.stdout.on('data', (data) => (output += data));
    child.stderr.on('data', (data) => (output += data));
    child.on('error', fail);
    child.on('close', (code) =>
      code === 0
        ? done(output)
        : fail(new Error(`${command} ${args.join(' ')} failed\n${output}`)),
    );
  });
}

async function check({ major, version }: Target) {
  // Outside the repository, so the app can't pick up its node_modules.
  const app = realpathSync(mkdtempSync(join(tmpdir(), `ngx-govuk-${major}-`)));
  try {
    cpSync(join(ROOT, 'compat'), app, { recursive: true });
    const packed = await run(
      LIBRARY,
      'npm',
      'pack',
      '--json',
      '--pack-destination',
      app,
    );
    const [{ filename }] = JSON.parse(packed.slice(packed.indexOf('[')));
    const examples = writeExamples(app);
    writeFileSync(
      join(app, 'package.json'),
      JSON.stringify(
        packageJson({ major, version }, join(app, filename)),
        null,
        2,
      ),
    );
    // Install scripts aren't needed, so don't run them.
    await run(
      app,
      'npx',
      ...NPM,
      'install',
      '--ignore-scripts',
      '--no-audit',
      '--no-fund',
    );
    await Promise.all([
      run(app, 'npx', 'ng', 'build'),
      run(app, 'npx', 'ng', 'test', '--watch=false'),
    ]);
    console.log(
      `✔ Angular ${version}: built, and rendered ${examples} examples`,
    );
  } finally {
    rmSync(app, { recursive: true, force: true });
  }
}

const majors = process.argv.slice(2);
const unknown = majors.filter((major) => !(major in VERSIONS));
if (unknown.length) {
  console.error(`Not a supported version of Angular: ${unknown.join(', ')}`);
  process.exit(1);
}
if (!existsSync(join(LIBRARY, 'package.json'))) {
  console.error('Build the library first: npm run lib:build');
  process.exit(1);
}

// Fetch npm once first, so the installs don't both fetch it at the same time.
await run(ROOT, 'npx', ...NPM, '--version');

// One major version at a time, so a small CI machine isn't overloaded.
for (const major of majors.length ? majors : Object.keys(VERSIONS)) {
  const selected = targets(major);
  const results = await Promise.allSettled(selected.map(check));
  results.forEach((result, i) => {
    if (result.status === 'fulfilled') return;
    console.error(`✘ Angular ${selected[i].version}: ${result.reason.message}`);
    process.exitCode = 1;
  });
}
