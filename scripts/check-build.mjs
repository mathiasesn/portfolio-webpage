import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE = '/portfolio-webpage/';
const PAGES = [
  'index.html',
  'experience/index.html',
  'education/index.html',
  'projects/index.html',
];

const failures = new Set();

const routes = new Map([
  [BASE, 'index.html'],
  [`${BASE}experience/`, 'experience/index.html'],
  [`${BASE}education/`, 'education/index.html'],
  [`${BASE}projects/`, 'projects/index.html'],
]);

for (const page of PAGES) {
  if (!existsSync(join('dist', page))) {
    failures.add(`missing route: dist/${page}`);
  }
}

const htmlFiles = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (entry.name.endsWith('.html')) htmlFiles.push(path);
  }
};
if (existsSync('dist')) walk('dist');

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');

  if (!/<html[^>]*\blang="en"/.test(html)) {
    failures.add(`${file}: missing lang="en"`);
  }
  if (!/<title>[^<]+<\/title>/.test(html)) {
    failures.add(`${file}: missing or empty <title>`);
  }
  const h1Count = (html.match(/<h1[\s>]/gi) ?? []).length;
  if (h1Count !== 1) {
    failures.add(`${file}: expected exactly one <h1>, found ${h1Count}`);
  }
  if (/<script[\s>]/i.test(html)) {
    failures.add(`${file}: contains a <script> tag`);
  }

  for (const [, value] of html.matchAll(/(?:href|src)="([^"]*)"/g)) {
    if (!value.startsWith('/') || value.startsWith('//')) continue;
    if (!value.startsWith(BASE)) {
      failures.add(`${file}: root-relative URL outside base: ${value}`);
      continue;
    }
    const target = routes.get(value);
    if (target && !existsSync(join('dist', target))) {
      failures.add(`missing route: dist/${target}`);
    }
  }
}

if (failures.size > 0) {
  console.log([...failures].join('\n'));
  process.exit(1);
}

console.log('build check passed');
