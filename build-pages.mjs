import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

const output = 'dist/pages';
const index = readFileSync(join(output, 'index.html'), 'utf8');
const content = readFileSync('src/data/portal-content.ts', 'utf8');
const slugs = [...content.matchAll(/slug: "([a-z0-9-]+)"/g)].map(match => match[1]);
if (!slugs.length) throw new Error('Library pages missing');

for (const slug of slugs) {
  const directory = join(output, 'section', slug);
  mkdirSync(directory, {recursive: true});
  writeFileSync(join(directory, 'index.html'), index.replace(/(href|src)="\.\//g, '$1="../../'));
}
writeFileSync(join(output, '.nojekyll'), '');
