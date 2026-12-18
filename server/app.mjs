import { randomBytes, timingSafeEqual } from 'node:crypto'
import { analyzeRepository, getRepositoryBranches } from './graph.mjs'
import { getRepositoryInsight, getRepositoryTree, GitHubApiError, listRepositories } from './github.mjs'

const STATE_COOKIE = 'archrepo_oauth_state'
const SESSION_COOKIE = 'archrepo_session'
const STATE_MAX_AGE = 10 * 60
const SESSION_MAX_AGE = 8 * 60 * 60

function cookies(request) {
  return Object.fromEntries((request.headers.cookie || '').split(';').map((part) => {
    const separator = part.indexOf('=')
    return separator < 0 ? [] : [part.slice(0, separator).trim(), part.slice(separator + 1).trim()]
  }).filter((pair) => pair.length === 2))
}

function cookie(name, value, { maxAge, path = '/', secure = false } = {}) {
  return `${name}=${value}; Path=${path}; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}${maxAge === undefined ? '' : `; Max-Age=${maxAge}`}`
}

function json(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  response.end(JSON.stringify(body))
}

function redirect(response, location, setCookie) {
  response.writeHead(302, { Location: location, 'Cache-Control': 'no-store', ...(setCookie ? { 'Set-Cookie': setCookie } : {}) })
  response.end()
}

function matchesState(actual, expected) {
  if (!actual || !expected) return false
  const left = Buffer.from(actual)
  const right = Buffer.from(expected)
  return left.length === right.length && timingSafeEqual(left, right)
}

export function createAuthHandler({ clientId, clientSecret, appOrigin, fetchImpl = fetch, onUnhandled = null }) {
  const origin = new URL(appOrigin).origin
  const secure = origin.startsWith('https:')
  const callback = `${origin}/auth/github/callback`
  const sessions = new Map()
  const stateCookie = (value, maxAge) => cookie(STATE_COOKIE, value, { path: '/auth/github/callback', maxAge, secure })
  const sessionCookie = (value, maxAge) => cookie(SESSION_COOKIE, value, { maxAge, secure })
  const currentSession = (request) => {
    const sessionId = cookies(request)[SESSION_COOKIE]
    const session = sessions.get(sessionId)
    if (!session || session.expiresAt <= Date.now()) {
      if (sessionId) sessions.delete(sessionId)
      return null
    }
    return session
  }
  const githubError = (response, error) => {
    if (error instanceof GitHubApiError) {
      const status = [401, 403, 404, 429].includes(error.status) ? error.status : 502
      const message = status === 403 ? 'GitHub denied access. Check your app installation and repository permissions.'
        : status === 404 ? 'Repository not found or no longer accessible. Check its app installation and Contents permission.'
          : status === 429 ? 'GitHub API rate limit reached. Please try again later.'
            : status === 401 ? 'GitHub authorization expired. Sign out and sign in again.' : 'GitHub request failed.'
      return json(response, status, { error: message })
    }
    return json(response, 502, { error: 'Could not reach GitHub. Please try again.' })
  }

  return async (request, response) => {
    const url = new URL(request.url || '/', origin)
    const path = url.pathname
    if (path === '/auth/github' && request.method === 'GET') {
      if (!clientId || !clientSecret) return redirect(response, '/?error=not_configured')
      const state = randomBytes(32).toString('base64url')
      const authorize = new URL('https://github.com/login/oauth/authorize')
      authorize.searchParams.set('client_id', clientId)
      authorize.searchParams.set('redirect_uri', callback)
      authorize.searchParams.set('state', state)
      return redirect(response, authorize.toString(), stateCookie(state, STATE_MAX_AGE))
    }

    if (path === '/auth/github/callback' && request.method === 'GET') {
      const expected = cookies(request)[STATE_COOKIE]
      response.setHeader('Set-Cookie', stateCookie('', 0))
      if (!matchesState(url.searchParams.get('state'), expected)) return redirect(response, '/?error=invalid_state')
      if (url.searchParams.has('error')) return redirect(response, '/?error=access_denied')
      const code = url.searchParams.get('code')
      if (!code || !clientId || !clientSecret) return redirect(response, '/?error=exchange_failed')

      try {
        const tokenResponse = await fetchImpl('https://github.com/login/oauth/access_token', {
          method: 'POST',
          headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'User-Agent': 'ArchRepo' },
          body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, code, redirect_uri: callback }),
          signal: AbortSignal.timeout(10_000),
        })
        if (!tokenResponse.ok) throw new Error('Token exchange failed')
        const tokenData = await tokenResponse.json()
        if (typeof tokenData.access_token !== 'string' || !tokenData.access_token) throw new Error('Missing access token')

        const userResponse = await fetchImpl('https://api.github.com/user', {
          headers: {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${tokenData.access_token}`,
            'X-GitHub-Api-Version': '2022-11-28',
            'User-Agent': 'ArchRepo',
          },
          signal: AbortSignal.timeout(10_000),
        })
        if (!userResponse.ok) throw new Error('Could not load GitHub user')
        const account = await userResponse.json()
        if (!Number.isSafeInteger(account.id) || typeof account.login !== 'string') throw new Error('Invalid GitHub user')
        const user = {
          id: account.id,
          login: account.login,
          name: typeof account.name === 'string' && account.name ? account.name : account.login,
          avatarUrl: typeof account.avatar_url === 'string' ? account.avatar_url : '',
          profileUrl: typeof account.html_url === 'string' ? account.html_url : `https://github.com/${account.login}`,
        }
        const tokenLifetime = Number.isFinite(tokenData.expires_in) && tokenData.expires_in > 0
          ? Math.min(tokenData.expires_in, SESSION_MAX_AGE)
          : SESSION_MAX_AGE
        const sessionId = randomBytes(32).toString('base64url')
        sessions.set(sessionId, { user, accessToken: tokenData.access_token, expiresAt: Date.now() + tokenLifetime * 1000 })
        response.setHeader('Set-Cookie', [stateCookie('', 0), sessionCookie(sessionId, Math.floor(tokenLifetime))])
        return redirect(response, '/dashboard')
      } catch {
        return redirect(response, '/?error=exchange_failed')
      }
    }

    if (path === '/api/session' && request.method === 'GET') {
      return json(response, 200, { user: currentSession(request)?.user || null })
    }

    if (path === '/api/github/repositories' && request.method === 'GET') {
      const session = currentSession(request)
      if (!session) return json(response, 401, { error: 'Sign in with GitHub to see repositories.' })
      try { return json(response, 200, await listRepositories(fetchImpl, session.accessToken)) }
      catch (error) { return githubError(response, error) }
    }

    if (path === '/api/github/tree' && request.method === 'GET') {
      const session = currentSession(request)
      if (!session) return json(response, 401, { error: 'Sign in with GitHub to see repository files.' })
      const owner = url.searchParams.get('owner') || ''
      const repo = url.searchParams.get('repo') || ''
      const branch = url.searchParams.get('branch') || ''
      if (!/^[a-z\d-]{1,39}$/i.test(owner) || !/^[a-z\d._-]{1,100}$/i.test(repo) || branch.length > 255) return json(response, 400, { error: 'Invalid repository or branch name.' })
      try { return json(response, 200, await getRepositoryTree(fetchImpl, session.accessToken, owner, repo, branch)) }
      catch (error) { return githubError(response, error) }
    }

    if (path === '/api/github/insight' && request.method === 'GET') {
      const session = currentSession(request)
      if (!session) return json(response, 401, { error: 'Sign in with GitHub to see repository metrics.' })
      const owner = url.searchParams.get('owner') || ''
      const repo = url.searchParams.get('repo') || ''
      if (!/^[a-z\d-]{1,39}$/i.test(owner) || !/^[a-z\d._-]{1,100}$/i.test(repo)) return json(response, 400, { error: 'Invalid repository name.' })
      try { return json(response, 200, await getRepositoryInsight(fetchImpl, session.accessToken, owner, repo)) }
      catch (error) { return githubError(response, error) }
    }

    if (path === '/api/github/branches' && request.method === 'GET') {
      const session = currentSession(request)
      if (!session) return json(response, 401, { error: 'Sign in with GitHub to see repository branches.' })
      const owner = url.searchParams.get('owner') || ''
      const repo = url.searchParams.get('repo') || ''
      if (!/^[a-z\d-]{1,39}$/i.test(owner) || !/^[a-z\d._-]{1,100}$/i.test(repo)) return json(response, 400, { error: 'Invalid repository name.' })
      try { return json(response, 200, await getRepositoryBranches(fetchImpl, session.accessToken, owner, repo)) }
      catch (error) { return githubError(response, error) }
    }

    if (path === '/api/github/graph' && request.method === 'GET') {
      const session = currentSession(request)
      if (!session) return json(response, 401, { error: 'Sign in with GitHub to analyze a repository.' })
      const owner = url.searchParams.get('owner') || ''
      const repo = url.searchParams.get('repo') || ''
      const branch = url.searchParams.get('branch') || ''
      if (!/^[a-z\d-]{1,39}$/i.test(owner) || !/^[a-z\d._-]{1,100}$/i.test(repo) || branch.length > 255) return json(response, 400, { error: 'Invalid repository or branch name.' })
      response.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Accel-Buffering': 'no' })
      const controller = new AbortController()
      response.on('close', () => controller.abort())
      const send = (event) => { if (!response.destroyed) response.write(`${JSON.stringify(event)}\n`) }
      try {
        const graph = await analyzeRepository(fetchImpl, session.accessToken, owner, repo, branch, (progress) => send({ type: 'progress', ...progress }), controller.signal)
        send({ type: 'result', graph })
      } catch (error) {
        if (!controller.signal.aborted) send({ type: 'error', error: error instanceof GitHubApiError ? 'GitHub could not provide repository source. Check the installation and Contents permission.' : error instanceof Error ? error.message : 'Repository analysis failed.' })
      } finally { response.end() }
      return
    }

    if (path === '/api/logout' && request.method === 'POST') {
      if (request.headers.origin !== origin) return json(response, 403, { error: 'Invalid origin' })
      const sessionId = cookies(request)[SESSION_COOKIE]
      if (sessionId) sessions.delete(sessionId)
      response.writeHead(204, { 'Set-Cookie': sessionCookie('', 0), 'Cache-Control': 'no-store' })
      return response.end()
    }

    if (path.startsWith('/api/') || path.startsWith('/auth/')) return json(response, 404, { error: 'Not found' })
    if (onUnhandled) return onUnhandled(request, response, url)
    return json(response, 404, { error: 'Not found' })
  }
}
