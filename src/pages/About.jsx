import { useContent } from '../content-context.jsx'
import { photos } from '../content.js'

export default function About() {
  const { site } = useContent()
  return (
    <>
      <h1>About us</h1>
      {site.about.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
      <h2>Photos</h2>
      {photos.length === 0 && <p className="muted">No photos added yet.</p>}
      <div className="grid">
        {photos.map((photo) => (
          <img key={photo.src} src={photo.src} alt={photo.alt} loading="lazy" />
        ))}
      </div>
    </>
  )
}
