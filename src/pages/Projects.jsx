import { useContent } from '../content-context.jsx'

export default function Projects() {
  const { projects } = useContent()
  return (
    <>
      <h1>Projects</h1>
      {projects.length === 0 && <p className="muted">No projects added yet.</p>}
      <div className="grid">
        {projects.map((project) => (
          <article key={project.id} className="card">
            {project.photos.length > 0 && (
              <div className="shots">
                {project.photos.map((photo) => (
                  <a key={photo.src} href={photo.src} target="_blank" rel="noreferrer">
                    <img src={photo.src} alt={photo.alt} loading="lazy" />
                  </a>
                ))}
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
        ))}
      </div>
    </>
  )
}
