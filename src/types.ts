export type Repository = {
  id: string
  name: string
  owner: string
  description: string
  language: string
  visibility: 'Public' | 'Private'
  source: 'github'
  githubId: number
  defaultBranch: string
  htmlUrl: string
  updatedAt?: string | null
  stars?: number
}

export type GitHubInstallation = {
  id: number
  account: string
  selection: 'all' | 'selected'
  contentsRead: boolean
  manageUrl: string | null
}

export type RepositoryInsight = {
  commits: number | null
  cadence: number[] | null
  heatmap: number[] | null
  activeDays: number | null
  languages: { name: string; percent: number }[]
  contributors: number | null
  contributorsTruncated: boolean
  files: number | null
  filesTruncated: boolean
  activityStatus: 'ready' | 'pending' | 'unavailable'
  stars: number | null
  updatedAt: string | null
}

export type FileNode = {
  name: string
  kind: 'file' | 'folder'
  children?: FileNode[]
}
