// Bundles the ES modules into one self-contained dist/neon-fang.html (no dependencies)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const order = [], seen = new Set();

function visit(file) {
  if (seen.has(file)) return;
  seen.add(file);
  const src = readFileSync(file, 'utf8'), names = [];
  let head = '';
  const body = src
    .replace(/^import\s*\{([^}]*)\}\s*from\s*'([^']+)';?[^\n]*$/gm, (_, list, spec) => {
      const dep = resolve(dirname(file), spec); visit(dep);
      head += `const {${list.replace(/\sas\s/g, ': ')}} = M[${JSON.stringify(id(dep))}];\n`; // renames become destructuring aliases
      return '';
    })
    .replace(/^export\s+(const|let|class|function)\s+([\w$]+)(.*)$/gm, (line, kind, name, rest) => {
      names.push(name);
      // comma-separated constants: export const A = 1, B = 2;
      if (kind === 'const') for (const m of rest.matchAll(/,\s*([A-Z][A-Z0-9_]*)\s*=/g)) names.push(m[1]);
      return `${kind} ${name}${rest}`;
    });
  if (/^(import|export)\s/m.test(body)) throw new Error('unsupported module syntax in ' + file);
  order.push(`// ${id(file)}\nM[${JSON.stringify(id(file))}] = (() => {\n${head}${body}\nreturn { ${names.join(', ')} };\n})();`);
}
const id = (f) => relative(root, f).replace(/\\/g, '/');

visit(resolve(root, 'src/main.js'));
const code = `'use strict';\nconst M = {};\n${order.join('\n')}`.replace(/<\/script/gi, '<\\/script');
const html = readFileSync(resolve(root, 'index.html'), 'utf8'), tag = '<script type="module" src="./src/main.js"></script>';
if (!html.includes(tag)) throw new Error('entry script tag not found in index.html');
mkdirSync(resolve(root, 'dist'), { recursive: true });
const out = html.replace(tag, () => `<script>\n(() => {\n${code}\n})();\n</script>`);
writeFileSync(resolve(root, 'dist/neon-fang.html'), out);
console.log(`dist/neon-fang.html  ${(out.length / 1024).toFixed(1)} KB  ${order.length} modules`);
