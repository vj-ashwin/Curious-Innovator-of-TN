import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import banner from '../assets/background.webp'
import { useContent } from '../content-context.jsx'
import { loadPhotos } from '../photos.js'

const pages = ['/', '/home', '/projects', '/downloads', '/about', '/contact']

// Shows one background per page, taking turns when admins have added several.
export default function Backdrop() {
  const { pathname } = useLocation()
  const { site } = useContent()
  const [images, setImages] = useState(null)

  // Asking again on each page picks up changes made by an admin; unchanged photos are not fetched twice.
  useEffect(() => {
    if (!site.showBackground) return
    let current = true
    // The database can be slow to answer, so the built-in image does not wait for it for long.
    const timer = setTimeout(() => setImages((shown) => shown ?? [banner]), 2000)
    loadPhotos('background')
      .catch((error) => {
        console.warn('Could not load backgrounds', error)
        return []
      })
      .then((photos) => current && setImages(photos.length > 0 ? photos.map((photo) => photo.data) : [banner]))
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [pathname, site.showBackground])

  if (!site.showBackground || !images) return null
  return <img className="backdrop" src={images[Math.max(0, pages.indexOf(pathname)) % images.length]} alt="" />
}
