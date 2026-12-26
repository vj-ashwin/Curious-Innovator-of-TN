import { Link } from 'react-router'
import SocialLinks from '../components/SocialLinks.jsx'
import { site } from '../content.js'

export default function Home() {
  return (
    <>
      <h1>Home</h1>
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
      <SocialLinks />
    </>
  )
}
