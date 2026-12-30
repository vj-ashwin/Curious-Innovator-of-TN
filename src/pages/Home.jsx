import { Link } from 'react-router'
import Icon from '../components/Icon.jsx'
import portrait from '../assets/portrait.webp'
import { GitHubFeed, YouTubeFeed } from '../components/Feeds.jsx'
import ProjectCard from '../components/ProjectCard.jsx'
import SocialLinks from '../components/SocialLinks.jsx'
import { useContent } from '../content-context.jsx'
import { useImages } from '../photos.js'

export default function Home() {
  const { site, projects, status } = useContent()
  const photo = useImages('profile', portrait)?.[0]
  const chosen = projects.filter((project) => project.featured)
  const featured = (chosen.length > 0 ? chosen : projects).slice(0, 3)

  return (
    <>
      <section className="hero">
        <div className="portrait">{photo && <img src={photo} alt={`Portrait for ${site.name}`} />}</div>
        <div>
          <h1>{site.name}</h1>
          <p>{site.summary}</p>
          <div className="actions">
            <Link to="/projects" className="button"><Icon name="projects" />See my projects</Link>
            <Link to="/downloads" className="pill"><Icon name="download" />Get my apps</Link>
            <Link to="/contact" className="pill"><Icon name="send" />Say hello</Link>
          </div>
        </div>
      </section>
      {featured.length > 0 && (
        <>
          <h2><Icon name="star" />Featured projects</h2>
          <div className="grid wide">
            {featured.map((project) => <ProjectCard key={project.id} project={project} />)}
          </div>
        </>
      )}
      {/* Waiting avoids asking GitHub and YouTube twice when the saved names differ from the built-in ones. */}
      {status !== 'loading' && (
        <>
          <GitHubFeed user={site.githubUser} />
          <YouTubeFeed channel={site.youtubeChannel} links={site.videos} />
        </>
      )}
      <h2><Icon name="globe" />Find me online</h2>
      <SocialLinks />
    </>
  )
}
