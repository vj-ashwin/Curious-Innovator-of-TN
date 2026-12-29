import { usePhotos } from '../photos.js'
import Gallery from './Gallery.jsx'

export default function ProjectCard({ project }) {
  const photos = usePhotos(project.id)

  return (
    <article className="card project">
      {photos.length > 0 ? (
        <div className="shots">
          <Gallery photos={photos} />
        </div>
      ) : (
        <div className="cover" aria-hidden="true">{[...project.title][0]}</div>
      )}
      <h2>{project.title}</h2>
      <p>{project.description}</p>
      {project.tags.length > 0 && (
        <ul className="tags" aria-label="Tags">
          {project.tags.map((tag) => <li key={tag}>{tag}</li>)}
        </ul>
      )}
      {project.links.length > 0 && (
        <div className="actions">
          {project.links.map((link) => (
            <a key={link.url} href={link.url} target="_blank" rel="noreferrer" className="pill">{link.label}</a>
          ))}
        </div>
      )}
    </article>
  )
}
