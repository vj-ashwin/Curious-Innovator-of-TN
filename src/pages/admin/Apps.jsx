import { addDoc, collection, deleteDoc, doc } from 'firebase/firestore'
import { useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { useAuth } from '../../auth.jsx'
import { useContent } from '../../content-context.jsx'
import { db } from '../../firebase.js'
import { releaseAsset } from './release.js'

export default function Apps() {
  const { can } = useAuth()
  const { apps, reload } = useContent()
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  if (!can('apps')) return <p role="alert">You cannot publish apps.</p>

  async function run(action, done) {
    setBusy(true)
    setStatus('Saving…')
    try {
      await action()
      await reload()
      setStatus(done)
      return true
    } catch (error) {
      setStatus(error.message)
      return false
    } finally {
      setBusy(false)
    }
  }

  async function publish(event) {
    event.preventDefault()
    const form = event.target
    const data = new FormData(form)
    const published = await run(async () => {
      const asset = await releaseAsset(data.get('link').trim())
      await addDoc(collection(db, 'apps'), {
        name: data.get('name').trim(),
        version: data.get('version').trim(),
        ...asset,
        createdAt: Date.now(),
      })
    }, 'Published.')
    if (published) form.reset()
  }

  function remove(app) {
    if (!window.confirm(`Remove ${app.name} ${app.version} from Downloads?`)) return
    run(() => deleteDoc(doc(db, 'apps', app.id)), 'Removed. The file is still on GitHub.')
  }

  return (
    <>
      <h1>Apps</h1>
      <p>Attach the .apk or .exe to a GitHub release, then paste the file's link here.</p>
      <form onSubmit={publish}>
        <fieldset disabled={busy}>
          <label>App name<input name="name" required /></label>
          <label>Version<input name="version" required /></label>
          <label>File link<input name="link" type="url" required /></label>
          <button type="submit" className="button"><Icon name="upload" />Publish</button>
        </fieldset>
      </form>
      <p role="status">{status}</p>
      <h2>Published</h2>
      {apps.length === 0 && <p className="muted">No apps published yet.</p>}
      {apps.map((app) => (
        <article key={app.id} className="card stack">
          <h3>{app.name} {app.version}</h3>
          <p className="muted">{app.platform} · {app.size}</p>
          <button type="button" className="danger" disabled={busy} onClick={() => remove(app)}><Icon name="delete" />Remove</button>
        </article>
      ))}
    </>
  )
}
