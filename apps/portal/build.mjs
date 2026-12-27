import { build } from 'vite'
import { readFile, writeFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
await build({logLevel:'error'})
const vendor = '.tools/astryx-vue3/'
const paths = [
  vendor + 'LICENSE',
  ...['Astryx-MIT.txt', 'Lucide-ISC.txt', 'Heroicons-MIT.txt', 'Astryx-Syntax-Third-Party.md'].map(
    (x) => vendor + 'LICENSES/' + x
  ),
]
for (const d of (await readdir(vendor)).filter((n) => n.startsWith('theme-'))) {
  const dir = vendor + d + '/fonts/'
  for (const f of await readdir(dir)) if (f.endsWith('.txt')) paths.push(dir + f)
}
for (const [pkg, license] of [
  ['vue', 'LICENSE'],
  ['.reference/node_modules/react', 'LICENSE'],
  ['.reference/node_modules/react-dom', 'LICENSE'],
])
  paths.push('../../' + (pkg === 'vue' ? 'node_modules/' : '') + pkg + '/' + license)
await writeFile(
  'dist/licenses.txt',
  (
    await Promise.all(
      paths.map(
        async (file) => file.split('/').slice(-2).join('/') + '\n' + (await readFile(file, 'utf8'))
      )
    )
  ).join('\n\n')
)
