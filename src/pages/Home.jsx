import { Link } from 'react-router'
import { GitHubFeed, YouTubeFeed } from '../components/Feeds.jsx'
import SocialLinks from '../components/SocialLinks.jsx'
import { useContent } from '../content-context.jsx'

export default function Home() {
  const { site } = useContent()
  return (
    <>
      <h1>{site.name}</h1>
      <p>{site.summary}</p>
      <div className="grid">
        <Link to="/projects" className="card">
          <h2>Projects</h2>
          <p>Things I have built.</p>
        </Link>
        <Link to="/downloads" className="card">
          <h2>Downloads</h2>
          <p>Android and Windows apps.</p>
        </Link>
      </div>
      <GitHubFeed user={site.githubUser} />
      <YouTubeFeed channel={site.youtubeChannel} links={site.videos} />
      <SocialLinks />
    </>
  )
}
