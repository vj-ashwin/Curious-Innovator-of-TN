import ProjectCard from '../components/ProjectCard.jsx'
import { useContent } from '../content-context.jsx'

export default function Projects() {
  const { projects } = useContent()
  return (
    <>
      <h1>Projects</h1>
      {projects.length === 0 && <p className="muted">No projects added yet.</p>}
      <div className="grid wide">
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </div>
    </>
  )
}
