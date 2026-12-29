import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { useContent } from '../content-context.jsx'
import ErrorBoundary from './ErrorBoundary.jsx'

const titles = {
  '/home': 'Home',
  '/projects': 'Projects',
  '/downloads': 'Downloads',
  '/about': 'About us',
  '/contact': 'Contact us',
  '/admin': 'Admin',
  '/admin/content': 'Content',
  '/admin/apps': 'Apps',
  '/admin/inbox': 'Inbox',
  '/admin/notes': 'Notes',
  '/admin/codes': 'Codes',
  '/admin/todos': 'To-dos',
  '/admin/calendar': 'Calendar',
  '/admin/access': 'Access',
}

export default function Layout() {
  const { pathname } = useLocation()
  const { site } = useContent()

  useEffect(() => {
    const title = titles[pathname.replace(/\/$/, '')]
    document.title = title ? `${title} | ${site.name}` : site.name
    window.scrollTo(0, 0)
  }, [pathname, site.name])

  return (
    <>
      <header className="top">
        <Link to="/" className="brand">{site.name}</Link>
        <nav aria-label="Main">
          <NavLink to="/home">Home</NavLink>
          <NavLink to="/projects">Projects</NavLink>
          <NavLink to="/downloads">Downloads</NavLink>
        </nav>
      </header>
      <main>
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <nav className="bottom" aria-label="About and contact">
        <NavLink to="/about">About us</NavLink>
        <NavLink to="/contact">Contact us</NavLink>
      </nav>
    </>
  )
}
