import { Link } from 'react-router'
import { site } from '../content.js'
import { app } from '../firebase.js'

export default function Intro() {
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
