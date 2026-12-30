import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import Icon from './Icon.jsx'
import { isAdmin, useAuth } from '../auth.jsx'
import { useContent } from '../content-context.jsx'
import { pageInfo } from '../page-info.js'
import Account from './Account.jsx'
import Backdrop from './Backdrop.jsx'
import ErrorBoundary from './ErrorBoundary.jsx'

function describePage({ title, description, url, indexed }) {
  document.title = title
  const set = (selector, name, value) => document.querySelector(selector)?.setAttribute(name, value)
  set('meta[name="description"]', 'content', description)
  set('meta[name="robots"]', 'content', indexed ? 'index, follow' : 'noindex')
  set('link[rel="canonical"]', 'href', url)
}

export default function Layout() {
  const { pathname } = useLocation()
  const { site, projects } = useContent()
  const access = useAuth()

  useEffect(() => {
    describePage(pageInfo(pathname, site, projects))
  }, [pathname, site, projects])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
      <Backdrop />
      <header>
        <div className="top">
          <Link to="/" className="brand">{site.name}</Link>
          <nav aria-label="Main">
            <NavLink to="/home"><Icon name="home" />Home</NavLink>
            <NavLink to="/projects"><Icon name="projects" />Projects</NavLink>
            <NavLink to="/downloads"><Icon name="download" />Downloads</NavLink>
            {isAdmin(access) && <NavLink to="/admin"><Icon name="admin" />Admin</NavLink>}
          </nav>
          <Account />
        </div>
      </header>
      <main>
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <nav className="bottom" aria-label="About and contact">
        <NavLink to="/about"><Icon name="person" />About</NavLink>
        <NavLink to="/contact"><Icon name="mail" />Contact</NavLink>
      </nav>
    </>
  )
}
