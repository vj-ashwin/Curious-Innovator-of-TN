import { Link } from 'react-router'
import Icon from '../components/Icon.jsx'

export default function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <Link to="/home" className="button"><Icon name="home" />Go to Home</Link>
    </>
  )
}
