import { useContent } from '../content-context.jsx'

export default function Downloads() {
  const { apps, status } = useContent()
  return (
    <>
      <h1>Downloads</h1>
      {apps.length === 0 && <p className="muted">{status === 'loading' ? 'Loading…' : 'No apps published yet.'}</p>}
      <div className="grid">
        {apps.map((app) => (
          <article key={app.id} className="card">
            <h2>{app.name}</h2>
            <p className="muted">{app.platform} · Version {app.version} · {app.size}</p>
            {app.checksum && <p className="checksum">SHA-256: {app.checksum}</p>}
            <a href={app.url} className="button">Download</a>
          </article>
        ))}
      </div>
    </>
  )
}
