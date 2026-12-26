import { Link } from 'react-router'
import { useContent } from '../content-context.jsx'
import { app } from '../firebase.js'

export default function Intro() {
  const { site } = useContent()
  return (
    <section className="intro">
      <h1>{site.name}</h1>
      <p>{site.tagline}</p>
      <Link to="/home" className="button">Enter</Link>
      {import.meta.env.DEV && (
        <p className="muted">Firebase: {app ? 'configured' : 'not configured'}</p>
      )}
    </section>
  )
}
