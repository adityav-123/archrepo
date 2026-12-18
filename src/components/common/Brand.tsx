import { Link } from 'react-router'
import { LogoMark } from './LogoMark'

export function Brand({ to = '/' }: { to?: string }) {
  return <Link className="brand" to={to} aria-label="ArchRepo home"><span className="brand-mark"><LogoMark /></span><span>ArchRepo</span></Link>
}
