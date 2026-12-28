import Gallery from '../components/Gallery.jsx'
import { useContent } from '../content-context.jsx'
import { usePhotos } from '../photos.js'

export default function About() {
  const { site } = useContent()
  const photos = usePhotos('about')
  return (
    <>
      <h1>About us</h1>
      {site.about.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      <h2>Photos</h2>
      {photos.length === 0 && <p className="muted">No photos added yet.</p>}
      <div className="grid">
        <Gallery photos={photos} />
      </div>
    </>
  )
}
