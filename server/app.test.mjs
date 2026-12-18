import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { after, test } from 'node:test'
import { createAuthHandler } from './app.mjs'
import { getRepositoryInsight, listRepositories } from './github.mjs'

const appOrigin = 'http://localhost:5173'
const calls = []
const githubFetch = async (url, options) => {
  calls.push({ url, options })
  if (url === 'https://github.com/login/oauth/access_token') {
    return Response.json({ access_token: 'test-token', expires_in: 3600 })
  }
  if (url === 'https://api.github.com/user') {
    return Response.json({ id: 42, login: 'octocat', name: 'The Octocat', avatar_url: 'https://example.com/avatar.png', html_url: 'https://github.com/octocat' })
  }
  if (url === 'https://api.github.com/user/installations?per_page=100&page=1') return Response.json({ total_count: 1, installations: [{ id: 77, account: { login: 'octocat' }, repository_selection: 'selected', permissions: { contents: 'read' }, html_url: 'https://github.com/settings/installations/77' }] })
  if (url === 'https://api.github.com/user/installations/77/repositories?per_page=100&page=1') return Response.json({ total_count: 1, repositories: [{ id: 123, name: 'hello', owner: { login: 'octocat' }, description: 'A real repository', language: 'TypeScript', private: true, default_branch: 'main', html_url: 'https://github.com/octocat/hello', stargazers_count: 8 }] })
  if (url === 'https://api.github.com/repos/octocat/hello') return Response.json({ default_branch: 'main', stargazers_count: 8, updated_at: '2026-12-01T00:00:00Z' })
  if (url === 'https://api.github.com/repos/octocat/hello/branches?per_page=100') return Response.json([{ name: 'main' }])
  if (url === 'https://api.github.com/repos/octocat/hello/commits/main') return Response.json({ sha: 'a'.repeat(40), commit: { tree: { sha: 'b'.repeat(40) } } })
  if (url === `https://api.github.com/repos/octocat/hello/git/trees/${'b'.repeat(40)}?recursive=1`) return Response.json({ truncated: false, tree: [{ path: 'src/index.ts', type: 'blob', size: 23, sha: 'c'.repeat(40) }, { path: 'src/util.ts', type: 'blob', size: 18, sha: 'd'.repeat(40) }, { path: '.env.ts', type: 'blob', size: 30, sha: 'e'.repeat(40) }] })
  if (url === `https://api.github.com/repos/octocat/hello/git/blobs/${'c'.repeat(40)}`) return Response.json({ encoding: 'base64', content: Buffer.from("import './util'\nexport {}\n").toString('base64') })
  if (url === `https://api.github.com/repos/octocat/hello/git/blobs/${'d'.repeat(40)}`) return Response.json({ encoding: 'base64', content: Buffer.from('export const value = 1\n').toString('base64') })
  if (url === 'https://api.github.com/repos/octocat/hello/languages') return Response.json({ TypeScript: 750, CSS: 250 })
  if (url === 'https://api.github.com/repos/octocat/hello/stats/commit_activity') return Response.json([{ week: Math.floor(Date.now() / 604800000) * 604800, total: 5, days: [0, 1, 2, 0, 1, 1, 0] }])
  if (url === 'https://api.github.com/repos/octocat/hello/contributors?per_page=100') return Response.json([{ login: 'octocat' }, { login: 'friend' }])
  if (url === 'https://api.github.com/repos/octocat/hello/git/trees/main?recursive=1') return Response.json({ truncated: false, tree: [{ path: 'src', type: 'tree' }, { path: 'src/index.ts', type: 'blob' }, { path: 'README.md', type: 'blob' }] })
  throw new Error(`Unexpected URL: ${url}`)
}

const server = createServer(createAuthHandler({ clientId: 'test-id', clientSecret: 'test-secret', appOrigin, fetchImpl: githubFetch }))
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
after(() => server.close())
const base = `http://127.0.0.1:${server.address().port}`

test('GitHub sign in verifies state, creates a session, and signs out', async () => {
  const start = await fetch(`${base}/auth/github`, { redirect: 'manual' })
  assert.equal(start.status, 302)
  const authorize = new URL(start.headers.get('location'))
  assert.equal(authorize.origin, 'https://github.com')
  assert.equal(authorize.searchParams.get('client_id'), 'test-id')
  assert.equal(authorize.searchParams.get('redirect_uri'), `${appOrigin}/auth/github/callback`)
  const state = authorize.searchParams.get('state')
  const stateCookie = start.headers.get('set-cookie').split(';')[0]
  assert.ok(stateCookie.startsWith('archrepo_oauth_state='))
  assert.match(start.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/)

  const rejected = await fetch(`${base}/auth/github/callback?code=abc&state=wrong`, { redirect: 'manual', headers: { Cookie: stateCookie } })
  assert.equal(rejected.headers.get('location'), '/?error=invalid_state')
  assert.equal(calls.length, 0)

  const callback = await fetch(`${base}/auth/github/callback?code=abc&state=${state}`, { redirect: 'manual', headers: { Cookie: stateCookie } })
  assert.equal(callback.status, 302)
  assert.equal(callback.headers.get('location'), '/dashboard')
  const sessionCookie = callback.headers.getSetCookie().find((value) => value.startsWith('archrepo_session=')).split(';')[0]
  assert.equal(calls.length, 2)
  assert.equal(JSON.parse(calls[0].options.body).client_secret, 'test-secret')
  assert.equal(calls[1].options.headers.Authorization, 'Bearer test-token')

  const anonymous = await fetch(`${base}/api/session`)
  assert.deepEqual(await anonymous.json(), { user: null })
  const authenticated = await fetch(`${base}/api/session`, { headers: { Cookie: sessionCookie } })
  const data = await authenticated.json()
  assert.equal(data.user.login, 'octocat')
  assert.equal(data.user.id, 42)
  assert.equal(JSON.stringify(data).includes('test-token'), false)

  const repositories = await fetch(`${base}/api/github/repositories`, { headers: { Cookie: sessionCookie } })
  const listing = await repositories.json()
  assert.equal(listing.installationCount, 1)
  assert.equal(listing.repositories[0].id, 'github:123')
  assert.equal(listing.repositories[0].visibility, 'Private')
  assert.equal(listing.installations[0].selection, 'selected')
  assert.equal(listing.installations[0].manageUrl, 'https://github.com/settings/installations/77')
  const tree = await fetch(`${base}/api/github/tree?owner=octocat&repo=hello`, { headers: { Cookie: sessionCookie } })
  const files = await tree.json()
  assert.equal(files.branch, 'main')
  assert.deepEqual(files.nodes.map((node) => node.name), ['src', 'README.md'])
  assert.equal(files.nodes[0].children[0].name, 'index.ts')
  const insightResponse = await fetch(`${base}/api/github/insight?owner=octocat&repo=hello`, { headers: { Cookie: sessionCookie } })
  const insight = await insightResponse.json()
  assert.equal(insightResponse.status, 200)
  assert.equal(insight.commits, 5)
  assert.equal(insight.files, 2)
  assert.equal(insight.contributors, 2)
  assert.deepEqual(insight.languages, [{ name: 'TypeScript', percent: 75 }, { name: 'CSS', percent: 25 }])
  assert.equal(insight.heatmap.length, 112)
  const branchResponse = await fetch(`${base}/api/github/branches?owner=octocat&repo=hello`, { headers: { Cookie: sessionCookie } })
  assert.deepEqual(await branchResponse.json(), { defaultBranch: 'main', branches: ['main'], truncated: false })
  const graphResponse = await fetch(`${base}/api/github/graph?owner=octocat&repo=hello&branch=main`, { headers: { Cookie: sessionCookie } })
  const events = (await graphResponse.text()).trim().split('\n').map((line) => JSON.parse(line))
  const graph = events.find((event) => event.type === 'result')?.graph
  assert.equal(graphResponse.status, 200)
  assert.ok(events.some((event) => event.type === 'progress' && event.stage === 'Reading source files'))
  assert.equal(graph.commitSha, 'a'.repeat(40))
  assert.deepEqual(graph.nodes.map((node) => node.path), ['src/index.ts', 'src/util.ts'])
  assert.deepEqual(graph.edges.map((edge) => [edge.source, edge.target]), [['src/index.ts', 'src/util.ts']])
  const invalidTree = await fetch(`${base}/api/github/tree?owner=octocat&repo=..%2Fsecret`, { headers: { Cookie: sessionCookie } })
  assert.equal(invalidTree.status, 400)

  const blockedLogout = await fetch(`${base}/api/logout`, { method: 'POST', headers: { Cookie: sessionCookie, Origin: 'https://evil.example' } })
  assert.equal(blockedLogout.status, 403)
  const logout = await fetch(`${base}/api/logout`, { method: 'POST', headers: { Cookie: sessionCookie, Origin: appOrigin } })
  assert.equal(logout.status, 204)
  const afterLogout = await fetch(`${base}/api/session`, { headers: { Cookie: sessionCookie } })
  assert.deepEqual(await afterLogout.json(), { user: null })
})

test('missing GitHub credentials produce a setup error', async () => {
  const unconfigured = createServer(createAuthHandler({ appOrigin }))
  await new Promise((resolve) => unconfigured.listen(0, '127.0.0.1', resolve))
  try {
    const response = await fetch(`http://127.0.0.1:${unconfigured.address().port}/auth/github`, { redirect: 'manual' })
    assert.equal(response.headers.get('location'), '/?error=not_configured')
  } finally {
    unconfigured.close()
  }
})

test('repository listing explains an app with no installations', async () => {
  let requests = 0
  const result = await listRepositories(async (url) => {
    requests++
    assert.equal(url, 'https://api.github.com/user/installations?per_page=100&page=1')
    return Response.json({ total_count: 0, installations: [] })
  }, 'test-token')
  assert.deepEqual(result, { repositories: [], installations: [], installationCount: 0, truncated: false })
  assert.equal(requests, 1)
})

test('pending GitHub statistics do not become made-up chart values', async () => {
  const result = await getRepositoryInsight(async (url) => {
    if (url.endsWith('/stats/commit_activity')) return new Response(null, { status: 202 })
    if (url.endsWith('/languages')) return Response.json({ TypeScript: 80, CSS: 20 })
    if (url.endsWith('/contributors?per_page=100')) return Response.json([])
    if (url.endsWith('/git/trees/main?recursive=1')) return Response.json({ tree: [], truncated: false })
    return Response.json({ default_branch: 'main', stargazers_count: 3 })
  }, 'test-token', 'octocat', 'hello')
  assert.equal(result.activityStatus, 'pending')
  assert.equal(result.commits, null)
  assert.equal(result.heatmap, null)
  assert.deepEqual(result.languages, [{ name: 'TypeScript', percent: 80 }, { name: 'CSS', percent: 20 }])
})
