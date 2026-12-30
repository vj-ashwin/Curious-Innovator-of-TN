import { deleteDoc, doc, setDoc } from 'firebase/firestore'
import { useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { useAuth } from '../../auth.jsx'
import { publishStarterContent, useContent } from '../../content-context.jsx'
import { db } from '../../firebase.js'
import { deletePhotos } from '../../photos.js'
import { linksToText, textToLinks, textToVideos } from './links.js'
import Photos from './Photos.jsx'

function useSave() {
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  async function save(action, done = 'Saved.') {
    setBusy(true)
    setStatus('Saving…')
    try {
      await action()
      setStatus(done)
      return true
    } catch (error) {
      setStatus(error.message)
      return false
    } finally {
      setBusy(false)
    }
  }

  return { status, busy, save }
}

function SiteForm() {
  const { site, reload } = useContent()
  const { status, busy, save } = useSave()

  function submit(event) {
    event.preventDefault()
    const data = new FormData(event.target)
    save(async () => {
      await setDoc(doc(db, 'site', 'main'), {
        name: data.get('name').trim(),
        tagline: data.get('tagline').trim(),
        summary: data.get('summary').trim(),
        about: data.get('about').split(/\n\s*\n/).map((text) => text.trim()).filter(Boolean),
        links: textToLinks(data.get('links')),
        githubUser: data.get('githubUser').trim(),
        youtubeChannel: data.get('youtubeChannel').trim(),
        videos: textToVideos(data.get('videos')),
        showBackground: data.has('showBackground'),
      }, { merge: true })
      await reload()
    })
  }

  return (
    <form onSubmit={submit}>
      <fieldset disabled={busy}>
        <label>Site name<input name="name" defaultValue={site.name} required /></label>
        <label>Introduction<textarea name="tagline" rows={3} defaultValue={site.tagline} /></label>
        <label>Home summary<textarea name="summary" rows={4} defaultValue={site.summary} /></label>
        <label>
          About (leave a blank line between paragraphs)
          <textarea name="about" rows={12} defaultValue={site.about.join('\n\n')} />
        </label>
        <label>
          Social links (Label | address, one per line)
          <textarea name="links" rows={7} defaultValue={linksToText(site.links)} />
        </label>
        <label>
          GitHub username for latest repositories (leave empty to hide)
          <input name="githubUser" defaultValue={site.githubUser} pattern="\s*[A-Za-z0-9\-]{0,39}\s*" />
        </label>
        <label>
          YouTube channel ID, starting with UC (leave empty to hide)
          <input name="youtubeChannel" defaultValue={site.youtubeChannel} pattern="\s*(UC[A-Za-z0-9_\-]{22})?\s*" />
        </label>
        <label>
          Videos to show first (up to 4 YouTube links, one per line; the most viewed fill the other places)
          <textarea name="videos" rows={4} defaultValue={site.videos.join('\n')} />
        </label>
        <label className="check">
          <input type="checkbox" name="showBackground" defaultChecked={site.showBackground} />
          Show background images
        </label>
        <button type="submit" className="button"><Icon name="save" />Save page text</button>
      </fieldset>
      <p role="status">{status}</p>
    </form>
  )
}

function ProjectForm({ project }) {
  const { reload } = useContent()
  const { status, busy, save } = useSave()
  // A new project gets its id up front, so saving twice cannot create duplicates.
  const [newId, setNewId] = useState(() => crypto.randomUUID?.() ?? String(Date.now()))

  async function submit(event) {
    event.preventDefault()
    const form = event.target
    const data = new FormData(form)
    const saved = await save(async () => {
      await setDoc(doc(db, 'projects', project?.id ?? newId), {
        title: data.get('title').trim(),
        description: data.get('description').trim(),
        tags: data.get('tags').split(',').map((tag) => tag.trim()).filter(Boolean),
        links: textToLinks(data.get('links')),
        order: Number(data.get('order')),
        featured: data.has('featured'),
      }, { merge: true })
      await reload()
    })
    if (saved && !project) {
      form.reset()
      setNewId(crypto.randomUUID?.() ?? String(Date.now()))
    }
  }

  function remove() {
    if (!window.confirm(`Delete "${project.title}"?`)) return
    save(async () => {
      // Photos go first: if that fails, the project stays and can be deleted again.
      await deletePhotos(project.id)
      await deleteDoc(doc(db, 'projects', project.id))
      await reload()
    })
  }

  return (
    <form onSubmit={submit}>
      <fieldset disabled={busy}>
        <label>Title<input name="title" defaultValue={project?.title} required /></label>
        <label>Description<textarea name="description" rows={4} defaultValue={project?.description} /></label>
        <label>Tags (separated by commas)<input name="tags" defaultValue={project?.tags.join(', ')} /></label>
        <label>
          Links (Label | address, one per line)
          <textarea name="links" rows={3} defaultValue={project && linksToText(project.links)} />
        </label>
        <label>
          Position (lower numbers show first)
          <input name="order" type="number" defaultValue={project?.order ?? 100} required />
        </label>
        <label className="check">
          <input type="checkbox" name="featured" defaultChecked={project?.featured} />
          Feature on Home (the first 3 are shown)
        </label>
        <div className="actions">
          <button type="submit" className="button"><Icon name={project ? 'save' : 'add'} />{project ? 'Save project' : 'Add project'}</button>
          {project && <button type="button" className="danger" onClick={remove}><Icon name="delete" />Delete</button>}
        </div>
      </fieldset>
      <p role="status">{status}</p>
    </form>
  )
}

export default function Content() {
  const { can } = useAuth()
  const { projects, published, reload, status: loaded } = useContent()
  const { status, busy, save } = useSave()

  if (!can('content')) return <p role="alert">You cannot edit public pages.</p>

  // Forms filled from an old copy could overwrite newer text.
  if (loaded !== 'ready') {
    return (
      <>
        <h1>Content</h1>
        <p role="status">
          {loaded === 'failed' ? 'The latest content could not be loaded. Check your connection and reload the page.' : 'Loading…'}
        </p>
      </>
    )
  }

  if (!published) {
    return (
      <>
        <h1>Content</h1>
        <p>Copy the current text and projects into the database, then edit them here.</p>
        <button
          type="button"
          className="button"
          disabled={busy}
          onClick={() =>
            save(async () => {
              await publishStarterContent()
              await reload()
            })
          }
        >
          <Icon name="edit" />
          Start editing
        </button>
        <p role="status">{status}</p>
      </>
    )
  }

  return (
    <>
      <h1>Content</h1>
      <h2>Page text</h2>
      <SiteForm />
      <h2>Your photo</h2>
      <p className="muted">Shown at the top of Home. With several, the first is used; with none, the photo from the YouTube banner.</p>
      <Photos on="profile" />
      <h2>About page photos</h2>
      <Photos on="about" />
      <h2>Background images</h2>
      <p className="muted">
        Pages take turns when there are several. One to three keeps the site fast. With none, the circuit design is shown.
      </p>
      <Photos on="background" />
      <h2>Projects</h2>
      {projects.map((project) => (
        <details key={project.id} className="card">
          <summary><Icon name="projects" />{project.title}</summary>
          <ProjectForm project={project} />
          <Photos on={project.id} />
        </details>
      ))}
      <details className="card">
        <summary><Icon name="add" />Add a project</summary>
        <ProjectForm />
      </details>
    </>
  )
}
