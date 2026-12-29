import { useLocation } from 'react-router'
import banner from '../assets/background.webp'
import { useContent } from '../content-context.jsx'
import { useImages } from '../photos.js'

const pages = ['/', '/home', '/projects', '/downloads', '/about', '/contact']

// Shows one background per page, taking turns when admins have added several.
export default function Backdrop() {
  const { pathname } = useLocation()
  const { site } = useContent()
  // Asking again on each page picks up changes made by an admin; unchanged photos are not fetched twice.
  const images = useImages('background', banner, pathname)

  if (!site.showBackground || !images) return null
  return <img className="backdrop" src={images[Math.max(0, pages.indexOf(pathname)) % images.length]} alt="" />
}
