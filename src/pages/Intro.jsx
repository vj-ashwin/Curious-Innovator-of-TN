import { Link } from 'react-router'
import Icon from '../components/Icon.jsx'
import { useContent } from '../content-context.jsx'
import { app } from '../firebase.js'

export default function Intro() {
  const { site } = useContent()
  return (
    <section className="intro">
      <h1>{site.name}</h1>
      <p>{site.tagline}</p>
      <Link to="/home" className="button">Enter<Icon name="right" /></Link>
      {import.meta.env.DEV && (
        <p className="muted">Firebase: {app ? 'configured' : 'not configured'}</p>
      )}
    </section>
  )
}
