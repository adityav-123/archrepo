import { posix } from 'node:path'
import { createScanner, LanguageVariant, SyntaxKind } from 'typescript/ast'
import { GitHubApiError, requestJson } from './github.mjs'

const MAX_FILES = 80
const MAX_FILE_BYTES = 100_000
const MAX_TOTAL_BYTES = 2_000_000
const EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.mts', '.cts', '.py']
const IGNORED_DIRS = new Set(['.git', 'node_modules', 'venv', '.venv', '__pycache__', 'dist', 'build', '.next', 'coverage', 'vendor'])
const SECRET_NAME = /^(?:\.env(?:\..*)?|id_rsa(?:\.pub)?|credentials(?:\..*)?|secrets?(?:\..*)?)$|\.(?:pem|key|p12|pfx)$/i

const api = async (fetchImpl, token, path, signal) => (await requestJson(fetchImpl, token, path, signal)).data
const basePath = (owner, repo) => `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
const languageOf = (path) => path.endsWith('.py') ? 'Python' : /\.[cm]?[jt]sx?$/.test(path) ? 'TypeScript / JavaScript' : null

export async function getRepositoryBranches(fetchImpl, token, owner, repo, signal) {
  const base = basePath(owner, repo)
  const [metadata, branches] = await Promise.all([
    api(fetchImpl, token, base, signal),
    api(fetchImpl, token, `${base}/branches?per_page=100`, signal),
  ])
  if (!Array.isArray(branches)) throw new Error('Invalid GitHub branch list')
  const defaultBranch = typeof metadata.default_branch === 'string' ? metadata.default_branch : null
  const names = branches.map((branch) => branch.name).filter((name) => typeof name === 'string')
  if (defaultBranch && !names.includes(defaultBranch)) names.unshift(defaultBranch)
  return { defaultBranch, branches: names, truncated: branches.length === 100 }
}

function eligible(path) {
  const parts = path.split('/')
  return Boolean(languageOf(path))
    && !parts.some((part) => IGNORED_DIRS.has(part))
    && !parts.some((part) => SECRET_NAME.test(part))
    && !path.endsWith('.min.js')
    && !path.endsWith('.d.ts')
}

function selectFiles(tree) {
  const candidates = tree.filter((entry) => entry.type === 'blob' && typeof entry.path === 'string' && eligible(entry.path))
    .sort((a, b) => Number(!a.path.startsWith('src/')) - Number(!b.path.startsWith('src/')) || a.path.localeCompare(b.path))
  const selected = []
  let bytes = 0
  let skippedLarge = 0
  for (const entry of candidates) {
    if (!Number.isSafeInteger(entry.size) || entry.size > MAX_FILE_BYTES) { skippedLarge++; continue }
    if (selected.length === MAX_FILES || bytes + entry.size > MAX_TOTAL_BYTES) continue
    if (!/^[a-f\d]{40}$/i.test(entry.sha || '')) continue
    selected.push(entry)
    bytes += entry.size
  }
  return { selected, eligibleCount: candidates.length, skippedLarge }
}

function javascriptImports(source) {
  const scanner = createScanner(true, LanguageVariant.Standard, source)
  const tokens = []
  let kind
  while ((kind = scanner.scan()) !== SyntaxKind.EndOfFile) {
    tokens.push({ kind, text: scanner.getTokenText(), value: scanner.getTokenValue(), start: scanner.getTokenStart() })
  }
  const imports = []
  const add = (token, start) => {
    if (token?.kind === SyntaxKind.StringLiteral) imports.push({ specifier: token.value, line: source.slice(0, start).split('\n').length })
  }
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]
    if (token.kind === SyntaxKind.ImportKeyword || token.kind === SyntaxKind.ExportKeyword) {
      if (tokens[i + 1]?.kind === SyntaxKind.StringLiteral) { add(tokens[i + 1], token.start); continue }
      if (token.kind === SyntaxKind.ImportKeyword && tokens[i + 1]?.kind === SyntaxKind.OpenParenToken) { add(tokens[i + 2], token.start); continue }
      for (let j = i + 1; j < Math.min(i + 50, tokens.length - 1); j++) {
        if (tokens[j].kind === SyntaxKind.SemicolonToken || tokens[j].kind === SyntaxKind.ImportKeyword || tokens[j].kind === SyntaxKind.ExportKeyword) break
        if (tokens[j].text === 'from') { add(tokens[j + 1], token.start); break }
      }
    } else if (token.text === 'require' && tokens[i - 1]?.kind !== SyntaxKind.DotToken && tokens[i + 1]?.kind === SyntaxKind.OpenParenToken) {
      add(tokens[i + 2], token.start)
    }
  }
  return imports
}

function pythonImports(source) {
  const imports = []
  let tripleQuote = null
  source.split(/\r?\n/).forEach((text, index) => {
    let visible = ''
    for (let offset = 0; offset < text.length;) {
      if (tripleQuote) {
        const end = text.indexOf(tripleQuote, offset)
        if (end < 0) break
        offset = end + 3
        tripleQuote = null
      } else if (text.startsWith("'''", offset) || text.startsWith('"""', offset)) {
        tripleQuote = text.slice(offset, offset + 3)
        offset += 3
      } else if (text[offset] === '#') break
      else visible += text[offset++]
    }
    const line = visible.trim()
    const from = /^from\s+([.\w]+)\s+import\s+([\w*,\s]+)/.exec(line)
    if (from) {
      imports.push({ specifier: from[1], members: from[2].split(',').map((part) => part.trim()), line: index + 1 })
      return
    }
    const direct = /^import\s+([\w.,\s]+)/.exec(line)
    if (direct) for (const part of direct[1].split(',')) {
      const name = part.trim().split(/\s+as\s+/)[0]
      if (name) imports.push({ specifier: name, line: index + 1 })
    }
  })
  return imports
}

function firstKnown(candidates, known) {
  return candidates.find((candidate) => known.has(candidate)) || null
}

function resolveJavaScript(path, specifier, known) {
  if (!specifier.startsWith('.')) return null
  const normalized = posix.normalize(posix.join(posix.dirname(path), specifier))
  if (normalized.startsWith('../') || normalized === '..') return null
  const stem = normalized.replace(/\.[cm]?[jt]sx?$/, '')
  return firstKnown([normalized, ...EXTENSIONS.filter((ext) => ext !== '.py').map((ext) => stem + ext),
    ...EXTENSIONS.filter((ext) => ext !== '.py').map((ext) => posix.join(normalized, 'index' + ext))], known)
}

function resolvePython(path, item, known) {
  const dots = /^\.+/.exec(item.specifier)?.[0].length || 0
  const packagePath = path.endsWith('/__init__.py') ? posix.dirname(path) : posix.dirname(path)
  let prefix = dots ? packagePath : ''
  for (let up = 1; up < dots; up++) prefix = posix.dirname(prefix)
  const modulePart = item.specifier.slice(dots).replaceAll('.', '/')
  const modulePath = posix.normalize(posix.join(prefix, modulePart))
  if (modulePath.startsWith('../')) return null
  const candidates = []
  for (const member of item.members || []) {
    if (member !== '*' && /^\w+$/.test(member)) {
      candidates.push(posix.join(modulePath, member + '.py'), posix.join(modulePath, member, '__init__.py'))
    }
  }
  candidates.push(modulePath + '.py', posix.join(modulePath, '__init__.py'))
  return firstKnown(candidates, known)
}

export function buildGraph(files, owner, repo, branch, commitSha, treeTruncated, stats = {}) {
  const known = new Set(files.map((file) => file.path))
  const nodes = files.map(({ path, source }) => ({
    id: path,
    label: posix.basename(path),
    path,
    language: languageOf(path),
    lineCount: source.split(/\r?\n/).length,
    preview: source.split(/\r?\n/).slice(0, 28).join('\n'),
    url: `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/blob/${commitSha}/${path.split('/').map(encodeURIComponent).join('/')}`,
  }))
  const edges = []
  const unresolved = []
  const seen = new Set()
  for (const { path, source } of files) {
    const imports = path.endsWith('.py') ? pythonImports(source) : javascriptImports(source)
    for (const item of imports) {
      const target = path.endsWith('.py')
        ? resolvePython(path, item, known)
        : resolveJavaScript(path, item.specifier, known)
      if (target && target !== path) {
        const key = `${path}\0${target}`
        if (!seen.has(key)) { edges.push({ source: path, target, line: item.line }); seen.add(key) }
      } else if (item.specifier.startsWith('.')) {
        unresolved.push({ source: path, specifier: item.specifier, line: item.line })
      }
    }
  }
  return {
    owner, repo, branch, commitSha, treeTruncated,
    nodes, edges, unresolved: unresolved.slice(0, 40),
    stats: { indexedFiles: nodes.length, relationships: edges.length, unresolvedImports: unresolved.length, ...stats },
  }
}

export async function analyzeRepository(fetchImpl, token, owner, repo, requestedBranch, onProgress = () => {}, signal) {
  onProgress({ stage: 'Resolving branch', completed: 0, total: 1 })
  const branchData = await getRepositoryBranches(fetchImpl, token, owner, repo, signal)
  const branch = requestedBranch || branchData.defaultBranch
  if (!branch || !branchData.branches.includes(branch)) throw new Error('Choose an available branch to analyze.')
  const base = basePath(owner, repo)
  const commit = await api(fetchImpl, token, `${base}/commits/${encodeURIComponent(branch)}`, signal)
  const commitSha = commit?.sha
  const treeSha = commit?.commit?.tree?.sha
  if (!/^[a-f\d]{40}$/i.test(commitSha || '') || !/^[a-f\d]{40}$/i.test(treeSha || '')) throw new Error('GitHub did not return a valid commit snapshot.')

  onProgress({ stage: 'Discovering source files', completed: 0, total: 1 })
  const tree = await api(fetchImpl, token, `${base}/git/trees/${treeSha}?recursive=1`, signal)
  if (!Array.isArray(tree?.tree)) throw new Error('GitHub did not return a repository tree.')
  const { selected, eligibleCount, skippedLarge } = selectFiles(tree.tree)
  const files = new Array(selected.length)
  let next = 0
  let completed = 0
  let failedFiles = 0
  onProgress({ stage: 'Reading source files', completed, total: selected.length })
  const worker = async () => {
    while (next < selected.length) {
      if (signal?.aborted) throw signal.reason
      const index = next++
      const entry = selected[index]
      try {
        const blob = await api(fetchImpl, token, `${base}/git/blobs/${entry.sha}`, signal)
        if (blob?.encoding === 'base64' && typeof blob.content === 'string') {
          const buffer = Buffer.from(blob.content.replace(/\s/g, ''), 'base64')
          if (buffer.length <= MAX_FILE_BYTES && !buffer.includes(0)) files[index] = { path: entry.path, source: buffer.toString('utf8') }
          else failedFiles++
        } else failedFiles++
      } catch (error) {
        if (error instanceof GitHubApiError && [401, 403, 429].includes(error.status)) throw error
        if (signal?.aborted) throw error
        failedFiles++
      }
      completed++
      onProgress({ stage: 'Reading source files', completed, total: selected.length })
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, selected.length) }, worker))
  if (selected.length && !files.some(Boolean)) throw new Error('GitHub source files could not be read.')
  onProgress({ stage: 'Resolving imports', completed: 0, total: 1 })
  return buildGraph(files.filter(Boolean), owner, repo, branch, commitSha, Boolean(tree.truncated), {
    eligibleFiles: eligibleCount,
    skippedLarge,
    skippedByLimit: Math.max(0, eligibleCount - selected.length - skippedLarge),
    failedFiles,
  })
}
