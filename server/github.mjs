const API_ROOT = 'https://api.github.com'
const MAX_REPOSITORY_PAGES = 10
const MAX_TREE_ENTRIES = 5000

export class GitHubApiError extends Error {
  constructor(status) {
    super(`GitHub API returned ${status}`)
    this.status = status
  }
}

async function getJson(fetchImpl, token, path) {
  const response = await fetchImpl(`${API_ROOT}${path}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'ArchRepo',
    },
    signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) throw new GitHubApiError(response.status === 403 && response.headers.get('x-ratelimit-remaining') === '0' ? 429 : response.status)
  return response.json()
}

function mapRepository(repo) {
  if (!Number.isSafeInteger(repo.id) || typeof repo.name !== 'string' || typeof repo.owner?.login !== 'string') return null
  return {
    id: `github:${repo.id}`,
    source: 'github',
    githubId: repo.id,
    name: repo.name,
    owner: repo.owner.login,
    description: typeof repo.description === 'string' ? repo.description : '',
    language: typeof repo.language === 'string' ? repo.language : 'Unknown',
    visibility: repo.private ? 'Private' : 'Public',
    defaultBranch: typeof repo.default_branch === 'string' ? repo.default_branch : '',
    htmlUrl: typeof repo.html_url === 'string' ? repo.html_url : '',
    updatedAt: typeof repo.updated_at === 'string' ? repo.updated_at : null,
    stars: Number.isSafeInteger(repo.stargazers_count) ? repo.stargazers_count : 0,
  }
}

export async function listRepositories(fetchImpl, token) {
  const installations = await getJson(fetchImpl, token, '/user/installations?per_page=1')
  const installationCount = Number.isSafeInteger(installations.total_count) ? installations.total_count : 0
  if (installationCount === 0) return { repositories: [], installationCount, truncated: false }

  const repositories = []
  let truncated = false
  for (let page = 1; page <= MAX_REPOSITORY_PAGES; page++) {
    const data = await getJson(fetchImpl, token, `/user/repos?per_page=100&page=${page}&sort=updated&affiliation=owner,collaborator,organization_member`)
    if (!Array.isArray(data)) throw new Error('Invalid GitHub repository list')
    repositories.push(...data.map(mapRepository).filter(Boolean))
    if (data.length < 100) break
    if (page === MAX_REPOSITORY_PAGES) truncated = true
  }
  return { repositories, installationCount, truncated }
}

function toFileTree(entries) {
  const roots = []
  const folders = new Map([['', roots]])
  for (const entry of entries.slice(0, MAX_TREE_ENTRIES)) {
    if (typeof entry.path !== 'string' || !['blob', 'tree'].includes(entry.type)) continue
    const parts = entry.path.split('/').filter(Boolean)
    let parentPath = ''
    for (let index = 0; index < parts.length; index++) {
      const name = parts[index]
      const path = parentPath ? `${parentPath}/${name}` : name
      const isFolder = index < parts.length - 1 || entry.type === 'tree'
      if (isFolder) {
        if (!folders.has(path)) {
          const children = []
          folders.get(parentPath)?.push({ name, kind: 'folder', children })
          folders.set(path, children)
        }
      } else if (!folders.has(path)) {
        folders.get(parentPath)?.push({ name, kind: 'file' })
      }
      parentPath = path
    }
  }
  const sort = (nodes) => {
    nodes.sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === 'folder' ? -1 : 1))
    nodes.forEach((node) => { if (node.children) sort(node.children) })
  }
  sort(roots)
  return roots
}

export async function getRepositoryTree(fetchImpl, token, owner, repo) {
  const base = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
  const metadata = await getJson(fetchImpl, token, base)
  const branch = metadata.default_branch
  if (typeof branch !== 'string' || !branch) return { nodes: [], branch: null, truncated: false, empty: true }
  let data
  try { data = await getJson(fetchImpl, token, `${base}/git/trees/${encodeURIComponent(branch)}?recursive=1`) }
  catch (error) {
    if (metadata.size === 0 && error instanceof GitHubApiError && error.status === 404) return { nodes: [], branch, truncated: false, empty: true }
    throw error
  }
  if (!Array.isArray(data.tree)) throw new Error('Invalid GitHub tree')
  return {
    nodes: toFileTree(data.tree),
    branch,
    truncated: Boolean(data.truncated) || data.tree.length > MAX_TREE_ENTRIES,
    empty: false,
  }
}
