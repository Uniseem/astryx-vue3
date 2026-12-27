// Use the same v0.7.36 examples and filenames as the public registry.
export async function setup({ upstream, patch, read, write, overlay }) {
  const root = upstream + '/packages/cli/assets/templates/blocks/components/CodeDiff/'
  const { doc } = await import(root + 'CodeDiffViewedFiles.doc.mjs')
  const source = read(root + 'CodeDiffViewedFiles.tsx')
  const showcase = read(root + 'CodeDiffShowcase.tsx')
  const path = 'src/website/pages/sandbox/blocks/CodeDiff/'
  write(
    path + 'Showcase.vue',
    overlay('Showcase.vue').replace(
      '// SOURCE',
      showcase.slice(showcase.indexOf('const PATH'), showcase.indexOf('export default'))
    )
  )
  write(
    path + 'ViewedFiles.vue',
    overlay('ViewedFiles.vue').replace(
      '// SOURCE',
      source.slice(source.indexOf('interface ChangedFile'), source.indexOf('function ReviewFile'))
    )
  )
  write(
    'src/website/data/example-blocks/CodeDiff.json',
    JSON.stringify({
      component: 'CodeDiff',
      examples: [
        {
          name: doc.displayName,
          anchorId: 'example-CodeDiffViewedFiles',
          description: doc.description,
          registryItemPath: 'examples/code-diff/viewed-files',
          source,
          html: null,
        },
      ],
      showcase: { basename: 'CodeDiffShowcase', html: null, registryItemPath: 'showcases/code-diff/default' },
    })
  )
  patch('components/component-detail/liveExampleRegistry.ts', [
    ' = {\n',
    ` = {
  "showcases/code-diff/default": () => import('../../pages/sandbox/blocks/CodeDiff/Showcase.vue'),
  "examples/code-diff/viewed-files": () => import('../../pages/sandbox/blocks/CodeDiff/ViewedFiles.vue'),
`,
  ])
  // Authored code is TSX. Send it to the upstream TSX runner. Vue templates
  // and the local editor use the built-in sandboxed SFC runtime.
  patch(
    'components/component-detail/ExampleBlock.vue',
    ['#/playground?code=', 'https://astryx.atmeta.com/playground#code='],
    [
      'label="Open in Playground"',
      'label="Open in React Playground" target="_blank" rel="noopener noreferrer"',
    ]
  )
}
