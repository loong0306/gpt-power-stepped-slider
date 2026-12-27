import {execFileSync} from 'node:child_process'
import {copyFile, mkdir, mkdtemp, readFile, rename, rmdir, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {levels} from '../assets/levels.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const src = join(root, 'browser')
const out = join(root, 'dist', '龙娘-浏览器插件')
const manifest = JSON.parse(await readFile(join(src, 'manifest.json'), 'utf8'))
const files = ['manifest.json', ...manifest.content_scripts[0].js, 'picker.css', ...Object.values(manifest.icons)]
const notices = ['LICENSE', 'ARTWORK.md']
await mkdir(out, {recursive:true})
for (const file of files) await copyFile(join(src, file), join(out, file))
for (const file of notices) await copyFile(join(root, file), join(out, file))
await copyFile(join(root, 'assets/dragons.png'), join(out, 'dragons.png'))

// The menu and its trigger use the same resolved effort.
const css = levels.map(({key, name, ink, color, size}, i) => `
[data-longniang="${key}"] {
  --ln-name: "${name}";
  --ln-ink: light-dark(${ink}, ${color});
  --ln-size: ${size}px;
  --ln-position: ${i % 3 * 50}% ${Math.floor(i / 3) * 100}%;
}
`).join('')
await writeFile(join(out,'levels.css'), css)

if (process.argv.includes('--zip')) {
  const temp = await mkdtemp(join(root, 'dist', '.browser-'))
  const zip = join(temp, 'extension.zip')
  execFileSync('zip', ['-q', '-X', zip, ...files, 'levels.css', 'dragons.png', ...notices], {cwd:out})
  await rename(zip, out + '.zip')
  await rmdir(temp)
  console.log('压缩包', out + '.zip')
}
console.log('在 chrome://extensions 中加载已解压的扩展程序，选择目录', out)
