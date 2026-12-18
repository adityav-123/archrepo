export type Repository = {
  id: string
  name: string
  owner: string
  description: string
  language: string
  visibility: 'Public' | 'Private'
  source?: 'github' | 'sample'
  githubId?: number
  defaultBranch?: string
  htmlUrl?: string
  updatedAt?: string | null
  stars?: number
}

export type FileNode = {
  name: string
  kind: 'file' | 'folder'
  children?: FileNode[]
}
