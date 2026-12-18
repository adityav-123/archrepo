import { ChevronDown, ChevronRight, FileCode2, Folder, FolderOpen, Search } from 'lucide-react'
import { useState } from 'react'
import type { FileNode } from '../../types'

function nodeMatches(node: FileNode, query: string): boolean {
  return node.name.toLowerCase().includes(query) || Boolean(node.children?.some((child) => nodeMatches(child, query)))
}

function TreeNode({ node, path, depth, query, selected, onSelect }: { node: FileNode; path: string; depth: number; query: string; selected: string | null; onSelect: (path: string) => void }) {
  const [open, setOpen] = useState(depth === 0)
  const currentPath = path ? `${path}/${node.name}` : node.name
  const visibleChildren = node.children?.filter((child) => !query || nodeMatches(child, query))
  if (query && !nodeMatches(node, query)) return null
  return <div><button className={`tree-row ${selected === currentPath ? 'selected' : ''}`} style={{ paddingLeft: `${12 + depth * 16}px` }} onClick={() => node.kind === 'folder' ? setOpen(!open) : onSelect(currentPath)}>{node.kind === 'folder' ? <>{open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}{open ? <FolderOpen size={15} /> : <Folder size={15} />}</> : <><span className="tree-spacer" /><FileCode2 size={15} /></>}<span>{node.name}</span></button>{node.kind === 'folder' && (open || query) && visibleChildren?.map((child) => <TreeNode key={child.name} node={child} path={currentPath} depth={depth + 1} query={query} selected={selected} onSelect={onSelect} />)}</div>
}

export function FileTree({ nodes, selected, onSelect }: { nodes: FileNode[]; selected: string | null; onSelect: (path: string) => void }) {
  const [query, setQuery] = useState('')
  return <><label className="search-field tree-search"><Search size={15} /><span className="sr-only">Search files</span><input placeholder="Find a file..." value={query} onChange={(event) => setQuery(event.target.value)} /></label><div className="tree-list">{nodes.map((node) => <TreeNode key={node.name} node={node} path="" depth={0} query={query.toLowerCase()} selected={selected} onSelect={onSelect} />)}</div></>
}
