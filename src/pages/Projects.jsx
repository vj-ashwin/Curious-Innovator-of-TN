import Gallery from '../components/Gallery.jsx'
import { useContent } from '../content-context.jsx'
import { usePhotos } from '../photos.js'

function ProjectCard({ project }) {
  const photos = usePhotos(project.id)

  return (
    <article className="card">
      {photos.length > 0 && (
        <div className="shots">
          <Gallery photos={photos} />
        </div>
      )}
      <h2>{project.title}</h2>
      <p>{project.description}</p>
      {project.tags.length > 0 && <p className="muted">{project.tags.join(', ')}</p>}
      <ul className="links">
        {project.links.map((link) => (
          <li key={link.url}>
            <a href={link.url} target="_blank" rel="noreferrer">{link.label}</a>
          </li>
        ))}
      </ul>
    </article>
  )
}

export default function Projects() {
  const { projects } = useContent()
  return (
    <>
      <h1>Projects</h1>
      {projects.length === 0 && <p className="muted">No projects added yet.</p>}
      <div className="grid">
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </div>
    </>
  )
}
