import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { after, test } from 'node:test'
import { createAuthHandler } from './app.mjs'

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
  assert.equal(rejected.headers.get('location'), '/login?error=invalid_state')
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
    assert.equal(response.headers.get('location'), '/login?error=not_configured')
  } finally {
    unconfigured.close()
  }
})
