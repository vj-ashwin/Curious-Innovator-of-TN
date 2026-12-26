import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { site } from '../content.js'

const titles = {
  '/home': 'Home',
  '/projects': 'Projects',
  '/downloads': 'Downloads',
  '/about': 'About us',
  '/contact': 'Contact us',
}

export default function Layout() {
  const { pathname } = useLocation()

  useEffect(() => {
    const title = titles[pathname.replace(/\/$/, '')]
    document.title = title ? `${title} | ${site.name}` : site.name
    window.scrollTo(0, 0)
  }, [pathname])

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
        <Outlet />
      </main>
      <nav className="bottom" aria-label="About and contact">
        <NavLink to="/about">About us</NavLink>
        <NavLink to="/contact">Contact us</NavLink>
      </nav>
    </>
  )
}
