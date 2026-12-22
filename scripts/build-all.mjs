import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { build as esbuild } from 'esbuild';

function run(command) {
  console.log(`> ${command}`);
  execSync(command, { stdio: 'inherit' });
}

// 1. Build Website
console.log('Building Website...');
run('npm run build -w @emilio/website');

// 2. Build Recipes
console.log('Building Recipes...');
run('npm run build -w @emilio/recipes');

// 3. Build Meals
console.log('Building Meals...');
run('npm run build -w @emilio/meals');

// 4. Merge Outputs
console.log('Merging outputs...');
const distDir = path.resolve('dist');

// Clean dist
if (fs.existsSync(distDir)) {
  fs.rmSync(distDir, { recursive: true, force: true });
}
fs.mkdirSync(distDir);

// --- Static Assets ---

// Copy Website Statics (excluding worker)
console.log('Copying Website statics...');
fs.cpSync('apps/website/dist', 'dist', {
  recursive: true,
  filter: (source) => path.basename(source) !== '_worker.js',
});

// Copy Recipes Statics (excluding worker)
console.log('Copying Recipes statics...');
// We merge directly into dist because Astro already created the /protected/recipes structure in the output
fs.cpSync('apps/recipes/dist', 'dist', {
  recursive: true,
  filter: (source) => path.basename(source) !== '_worker.js',
});

// Copy Meals Statics (preserve /protected/meals/* paths without overwriting root _headers/_routes.json)
console.log('Copying Meals statics...');
const mealsStaticSrc = path.resolve('apps/meals/.svelte-kit/cloudflare/protected/meals');
const mealsStaticDest = path.join(distDir, 'protected', 'meals');
fs.mkdirSync(mealsStaticDest, { recursive: true });
fs.cpSync(mealsStaticSrc, mealsStaticDest, { recursive: true });

// Append Meals immutable asset headers if present
const mealsHeadersPath = path.resolve('apps/meals/.svelte-kit/cloudflare/_headers');
if (fs.existsSync(mealsHeadersPath)) {
  const distHeadersPath = path.join(distDir, '_headers');
  const existingHeaders = fs.existsSync(distHeadersPath)
    ? fs.readFileSync(distHeadersPath, 'utf8') + '\n'
    : '';
  const mealsHeaders = fs.readFileSync(mealsHeadersPath, 'utf8');
  if (!existingHeaders.includes('/protected/meals/_app/*')) {
    fs.writeFileSync(distHeadersPath, existingHeaders + mealsHeaders.trimEnd() + '\n');
  }
}

// Merge Meals _routes.json excludes so static assets bypass Worker invocations
const mealsRoutesPath = path.resolve('apps/meals/.svelte-kit/cloudflare/_routes.json');
const distRoutesPath = path.join(distDir, '_routes.json');
if (fs.existsSync(mealsRoutesPath) && fs.existsSync(distRoutesPath)) {
  const distRoutes = JSON.parse(fs.readFileSync(distRoutesPath, 'utf8'));
  const mealsRoutes = JSON.parse(fs.readFileSync(mealsRoutesPath, 'utf8'));
  const mergedExcludes = new Set([
    ...(Array.isArray(distRoutes.exclude) ? distRoutes.exclude : []),
    ...(Array.isArray(mealsRoutes.exclude) ? mealsRoutes.exclude : []),
  ]);
  distRoutes.exclude = [...mergedExcludes];
  fs.writeFileSync(distRoutesPath, JSON.stringify(distRoutes, null, 2) + '\n');
}

// --- Gateway Worker ---

const gatewayDir = path.join(distDir, '_worker.js');
fs.mkdirSync(gatewayDir, { recursive: true });

// Copy Astro Workers to subdirectories
run(`cp -r apps/website/dist/_worker.js "${gatewayDir}/website"`);
run(`cp -r apps/recipes/dist/_worker.js "${gatewayDir}/recipes"`);

// Bundle Meals SvelteKit worker into a self-contained ESM module (its generated
// `_worker.js` otherwise carries relative imports to `../output/server` and
// `../cloudflare-tmp` plus bare npm imports).
console.log('Bundling Meals worker...');
const mealsWorkerDir = path.join(gatewayDir, 'meals');
fs.mkdirSync(mealsWorkerDir, { recursive: true });
await esbuild({
  entryPoints: [path.resolve('apps/meals/.svelte-kit/cloudflare/_worker.js')],
  outfile: path.join(mealsWorkerDir, 'index.js'),
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2022',
  mainFields: ['module', 'main'],
  conditions: ['workerd', 'worker', 'browser', 'module', 'import', 'default'],
  external: ['cloudflare:*', 'node:*'],
  logLevel: 'warning',
});

// Create Router Script
const routerCode = `
import website from './website/index.js';
import recipes from './recipes/index.js';
import meals from './meals/index.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/protected/recipes')) {
      return recipes.fetch(request, env, ctx);
    }
    if (url.pathname === '/protected/meals' || url.pathname.startsWith('/protected/meals/')) {
      return meals.fetch(request, env, ctx);
    }
    return website.fetch(request, env, ctx);
  }
};
`;

fs.writeFileSync(path.join(gatewayDir, 'index.js'), routerCode);

console.log('Unified build complete in dist/ (with Gateway Worker)');
