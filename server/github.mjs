const API_ROOT = 'https://api.github.com'
const MAX_REPOSITORY_PAGES = 10
const MAX_INSTALLATION_PAGES = 3
const MAX_TREE_ENTRIES = 5000

export class GitHubApiError extends Error {
  constructor(status) {
    super(`GitHub API returned ${status}`)
    this.status = status
  }
}

export async function requestJson(fetchImpl, token, path, signal) {
  const response = await fetchImpl(`${API_ROOT}${path}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'ArchRepo',
    },
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15_000)]) : AbortSignal.timeout(15_000),
  })
  if (!response.ok) throw new GitHubApiError(response.status === 403 && response.headers.get('x-ratelimit-remaining') === '0' ? 429 : response.status)
  if (response.status === 202 || response.status === 204) return { status: response.status, data: null }
  return { status: response.status, data: await response.json() }
}

async function getJson(fetchImpl, token, path) {
  return (await requestJson(fetchImpl, token, path)).data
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
  const repositories = []
  const installations = []
  let installationCount = 0
  let truncated = false
  for (let installationPage = 1; installationPage <= MAX_INSTALLATION_PAGES; installationPage++) {
    const data = await getJson(fetchImpl, token, `/user/installations?per_page=100&page=${installationPage}`)
    if (!Array.isArray(data?.installations)) throw new Error('Invalid GitHub installation list')
    installationCount = Number.isSafeInteger(data.total_count) ? data.total_count : data.installations.length
    for (const installation of data.installations) {
      if (!Number.isSafeInteger(installation.id)) continue
      const installationInfo = {
        id: installation.id,
        account: typeof installation.account?.login === 'string' ? installation.account.login : 'GitHub account',
        selection: installation.repository_selection === 'all' ? 'all' : 'selected',
        contentsRead: ['read', 'write'].includes(installation.permissions?.contents),
        manageUrl: typeof installation.html_url === 'string' && installation.html_url.startsWith('https://github.com/') ? installation.html_url : null,
      }
      installations.push(installationInfo)
      for (let page = 1; page <= MAX_REPOSITORY_PAGES; page++) {
        const pageData = await getJson(fetchImpl, token, `/user/installations/${installation.id}/repositories?per_page=100&page=${page}`)
        if (!Array.isArray(pageData?.repositories)) throw new Error('Invalid GitHub repository list')
        repositories.push(...pageData.repositories.map(mapRepository).filter(Boolean))
        if (pageData.repositories.length < 100) break
        if (page === MAX_REPOSITORY_PAGES) truncated = true
      }
    }
    if (data.installations.length < 100) break
    if (installationPage === MAX_INSTALLATION_PAGES) truncated = true
  }
  return { repositories: [...new Map(repositories.map((repo) => [repo.id, repo])).values()], installations, installationCount, truncated }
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

export async function getRepositoryTree(fetchImpl, token, owner, repo, requestedBranch = '') {
  const base = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
  const metadata = await getJson(fetchImpl, token, base)
  const branch = requestedBranch || metadata.default_branch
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

function languageMix(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return []
  const entries = Object.entries(data).filter(([, bytes]) => Number.isFinite(bytes) && bytes > 0).sort((a, b) => b[1] - a[1])
  const total = entries.reduce((sum, [, bytes]) => sum + bytes, 0)
  if (!total) return []
  const selected = entries.length > 4
    ? [...entries.slice(0, 3), ['Other', entries.slice(3).reduce((sum, [, bytes]) => sum + bytes, 0)]]
    : entries
  let used = 0
  return selected.map(([name, bytes], index) => {
    const percent = index === selected.length - 1 ? 100 - used : Math.floor(bytes / total * 100)
    used += percent
    return { name, percent }
  })
}

function fileCount(nodes) {
  return nodes.reduce((count, node) => count + (node.kind === 'file' ? 1 : fileCount(node.children || [])), 0)
}

export async function getRepositoryInsight(fetchImpl, token, owner, repo, now = Date.now()) {
  const base = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
  const metadata = await getJson(fetchImpl, token, base)
  const [languageResult, activityResult, contributorResult, treeResult] = await Promise.allSettled([
    getJson(fetchImpl, token, `${base}/languages`),
    requestJson(fetchImpl, token, `${base}/stats/commit_activity`),
    getJson(fetchImpl, token, `${base}/contributors?per_page=100`),
    getRepositoryTree(fetchImpl, token, owner, repo),
  ])

  const languages = languageResult.status === 'fulfilled' ? languageMix(languageResult.value) : []
  const activity = activityResult.status === 'fulfilled' ? activityResult.value : null
  const weeks = activity?.status === 200 && Array.isArray(activity.data) ? activity.data : null
  const recent12 = weeks?.slice(-12) || []
  const cadence = weeks ? [...Array(Math.max(0, 12 - recent12.length)).fill(0), ...recent12.map((week) => Number.isFinite(week.total) ? week.total : 0)] : null
  const recent16 = weeks?.slice(-16) || []
  const heatmap = weeks ? [...Array(Math.max(0, 16 - recent16.length) * 7).fill(0), ...recent16.flatMap((week) => Array.isArray(week.days) ? week.days.slice(0, 7).map((day) => Number.isFinite(day) ? day : 0) : Array(7).fill(0))] : null
  const today = Math.floor(now / 86_400_000)
  const activeDays = weeks ? weeks.reduce((count, week) => count + (Array.isArray(week.days) ? week.days.filter((day, index) => day > 0 && Math.floor(week.week / 86_400 + index) >= today - 29 && Math.floor(week.week / 86_400 + index) <= today).length : 0), 0) : null
  const contributors = contributorResult.status === 'fulfilled' && Array.isArray(contributorResult.value) ? contributorResult.value.length : null
  const tree = treeResult.status === 'fulfilled' ? treeResult.value : null
  const activityStatus = weeks ? 'ready' : activity?.status === 202 ? 'pending' : 'unavailable'

  return {
    commits: cadence ? cadence.reduce((sum, count) => sum + count, 0) : null,
    cadence,
    heatmap,
    activeDays,
    languages,
    contributors,
    contributorsTruncated: contributors === 100,
    files: tree ? fileCount(tree.nodes) : null,
    filesTruncated: Boolean(tree?.truncated),
    activityStatus,
    stars: Number.isSafeInteger(metadata.stargazers_count) ? metadata.stargazers_count : null,
    updatedAt: typeof metadata.updated_at === 'string' ? metadata.updated_at : null,
  }
}
