import {mkdirSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {build} from 'esbuild';

const assets = {};
const types = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  png: 'image/png',
  webp: 'image/webp'
};
for (const file of readdirSync('dist/client', {recursive: true, withFileTypes: true})) {
  if (!file.isFile()) continue;
  const fullPath = join(file.parentPath, file.name);
  const path = fullPath.slice('dist/client'.length);
  const type = types[file.name.split('.').pop()];
  if (!type) throw new Error('Unexpected asset type ' + fullPath);
  const binary = type.startsWith('image/');
  assets[path === '/index.html' ? '/' : path] = {
    type, binary, content: readFileSync(fullPath, binary ? 'base64' : 'utf8')
  };
}

mkdirSync('dist/server', {recursive: true});
await build({
  entryPoints: ['src/worker.js'],
  outfile: 'dist/server/index.js',
  bundle: true,
  format: 'esm',
  minify: true,
  plugins: [{
    name: 'portal-assets',
    setup(context) {
      context.onResolve({filter: /^portal:assets$/}, args => ({path: args.path, namespace: 'portal'}));
      context.onLoad({filter: /.*/, namespace: 'portal'}, () => ({
        contents: 'export default ' + JSON.stringify(assets)
      }));
    }
  }]
});
