export type Repository = {
  id: string
  name: string
  owner: string
  description: string
  language: string
  visibility: 'Public' | 'Private'
}

export type FileNode = {
  name: string
  kind: 'file' | 'folder'
  children?: FileNode[]
}
