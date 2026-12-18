import type { FileNode, Repository } from '../types'

export const mockRepositories: Repository[] = [
  { id: 'atlas-ui', name: 'atlas-ui', owner: 'acme', description: 'Shared components and design foundations for the Atlas product.', language: 'TypeScript', visibility: 'Private' },
  { id: 'platform-api', name: 'platform-api', owner: 'acme', description: 'Services and endpoints behind the core platform.', language: 'Go', visibility: 'Private' },
  { id: 'docs-starter', name: 'docs-starter', owner: 'community', description: 'A lightweight starter for product documentation.', language: 'JavaScript', visibility: 'Public' },
  { id: 'orbit-cli', name: 'orbit-cli', owner: 'community', description: 'Developer tooling for local workflows.', language: 'Rust', visibility: 'Public' },
]

export const mockFileTree: FileNode[] = [
  { name: 'src', kind: 'folder', children: [
    { name: 'components', kind: 'folder', children: [
      { name: 'Header.tsx', kind: 'file' },
      { name: 'Button.tsx', kind: 'file' },
    ] },
    { name: 'pages', kind: 'folder', children: [
      { name: 'Home.tsx', kind: 'file' },
      { name: 'Settings.tsx', kind: 'file' },
    ] },
    { name: 'App.tsx', kind: 'file' },
    { name: 'main.tsx', kind: 'file' },
  ] },
  { name: 'public', kind: 'folder', children: [{ name: 'favicon.svg', kind: 'file' }] },
  { name: 'package.json', kind: 'file' },
  { name: 'README.md', kind: 'file' },
]
