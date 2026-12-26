import { app } from './firebase.js'

export default function App() {
  return (
    <main>
      <h1>Curious Innovator of TN</h1>
      <p>The website is being built.</p>
      {import.meta.env.DEV && <p>Firebase: {app ? 'configured' : 'not configured'}</p>}
    </main>
  )
}
