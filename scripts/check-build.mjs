import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE = '/portfolio-webpage/';
const SITE = 'https://example.invalid';
const PAGES = [
  'index.html',
  'experience/index.html',
  'education/index.html',
  'projects/index.html',
];
const ANCHORS = {
  'dist/education/index.html': [
    'msc-in-engineering-robot-systems-advanced-robotics-technology',
    'master-thesis-generating-2d-data-for-pose-estimation-of-rigid-objects-with-neural-networks',
    'bsc-in-engineering-robot-systems',
    'bachelor-thesis-neural-networks-for-object-classification-and-localization-of-consumables-in-a-robotic-picking-application',
  ],
  'dist/projects/index.html': ['annual-review-assistant-arsopgoerelses-assistent'],
};

const failures = new Set();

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

const target = (pathname) => {
  const rest = pathname.slice(BASE.length);
  return join('dist', rest === '' || rest.endsWith('/') ? `${rest}index.html` : rest);
};

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');

  if (!/<html[^>]*\blang="en"/.test(html)) {
    failures.add(`${file}: missing lang="en"`);
  }

  const title = /<title>([^<]*)<\/title>/.exec(html)?.[1];
  if (title === undefined || !title.trim() || /\b(undefined|null)\b/.test(title)) {
    failures.add(`${file}: empty or placeholder <title>: "${title ?? ''}"`);
  }

  const h1Count = (html.match(/<h1[\s>]/gi) ?? []).length;
  if (h1Count !== 1) {
    failures.add(`${file}: expected exactly one <h1>, found ${h1Count}`);
  }
  if (/<script[\s>]/i.test(html)) {
    failures.add(`${file}: contains a <script> tag`);
  }

  const pageUrl = new URL(
    BASE + file.slice('dist/'.length).replace(/index\.html$/, ''),
    SITE,
  );
  for (const [, value] of html.matchAll(/(?:href|src)="([^"]*)"/g)) {
    if (
      !value ||
      value.startsWith('#') ||
      value.startsWith('//') ||
      /^[a-z][a-z0-9+.-]*:/i.test(value)
    ) {
      continue;
    }
    const { pathname } = new URL(value, pageUrl);
    if (!pathname.startsWith(BASE)) {
      failures.add(`${file}: URL resolves outside ${BASE}: ${value}`);
      continue;
    }
    if (!existsSync(target(pathname))) {
      failures.add(`${file}: URL does not resolve to a file: ${value} (${pathname})`);
    }
  }
}

for (const [file, ids] of Object.entries(ANCHORS)) {
  if (!existsSync(file)) continue;
  const html = readFileSync(file, 'utf8');
  for (const id of ids) {
    if (!html.includes(`id="${id}"`)) {
      failures.add(`${file}: missing anchor #${id}`);
    }
  }
}

if (failures.size > 0) {
  console.log([...failures].join('\n'));
  process.exit(1);
}

console.log('build check passed');
