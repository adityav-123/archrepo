import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildGraph } from './graph.mjs'

test('graph resolves local TypeScript and Python imports without inventing external links', () => {
  const graph = buildGraph([
    { path: 'src/main.ts', source: "import { load } from './loader.js'\nimport React from 'react'\nexport * from './types'\n" },
    { path: 'src/loader.ts', source: 'export const load = () => 1\n' },
    { path: 'src/types.ts', source: 'export type Item = string\n' },
    { path: 'pkg/api.py', source: 'from .helpers import run\nimport os\n' },
    { path: 'pkg/helpers.py', source: 'def run(): pass\n' },
  ], 'owner', 'repo', 'main', 'a'.repeat(40), false)
  assert.deepEqual(graph.edges.map(({ source, target }) => [source, target]), [
    ['src/main.ts', 'src/loader.ts'],
    ['src/main.ts', 'src/types.ts'],
    ['pkg/api.py', 'pkg/helpers.py'],
  ])
  assert.equal(graph.unresolved.length, 0)
  assert.equal(graph.nodes[0].url, `https://github.com/owner/repo/blob/${'a'.repeat(40)}/src/main.ts`)
})

test('unresolved relative imports stay visible without a fabricated target', () => {
  const graph = buildGraph([{ path: 'src/index.ts', source: "import './missing'\n" }], 'owner', 'repo', 'main', 'a'.repeat(40), false)
  assert.equal(graph.edges.length, 0)
  assert.deepEqual(graph.unresolved, [{ source: 'src/index.ts', specifier: './missing', line: 1 }])
})

test('Python imports inside docstrings do not create graph edges', () => {
  const graph = buildGraph([
    { path: 'pkg/api.py', source: '"""\nfrom .helpers import run\n"""\nimport os\n' },
    { path: 'pkg/helpers.py', source: 'def run(): pass\n' },
  ], 'owner', 'repo', 'main', 'a'.repeat(40), false)
  assert.equal(graph.edges.length, 0)
})
