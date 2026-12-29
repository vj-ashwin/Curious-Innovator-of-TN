import { collection, doc, getDoc, getDocFromServer, getDocs, writeBatch } from 'firebase/firestore'
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { apps as starterApps, projects as starterProjects, site as starterSite } from './content.js'
import { db } from './firebase.js'

const ContentContext = createContext(null)
const starter = {
  site: starterSite,
  projects: starterProjects,
  apps: starterApps,
  published: false,
}
const COPY = 'site-content'

// The last content seen on this device, so a repeat visit does not wait for the database.
function savedCopy() {
  try {
    return JSON.parse(localStorage.getItem(COPY))
  } catch {
    return null
  }
}

function saveCopy(content) {
  // A damaged record must not be kept, or the page would stay broken after it is repaired.
  if (!Array.isArray(content.site.links) || !Array.isArray(content.site.about)) return
  try {
    localStorage.setItem(COPY, JSON.stringify(content))
  } catch {
    // Storage can be full or blocked; the site still works.
  }
}

// status: "loading" (built-in text), "saved" (copy from an earlier visit), "ready" or "failed".
function initial() {
  if (!db) return { ...starter, status: 'failed' }
  const copy = savedCopy()
  return copy ? { ...copy, status: 'saved' } : { ...starter, status: 'loading' }
}

async function loadApps() {
  try {
    const result = await getDocs(collection(db, 'apps'))
    return result.docs.map((item) => ({ ...item.data(), id: item.id })).sort((a, b) => b.createdAt - a.createdAt)
  } catch (error) {
    console.warn('Could not load apps', error)
    return starterApps
  }
}

// Until site/main exists, the site shows the starting text in content.js.
async function load() {
  const [siteDoc, projectDocs, apps] = await Promise.all([
    getDoc(doc(db, 'site', 'main')),
    getDocs(collection(db, 'projects')),
    loadApps(),
  ])
  if (!siteDoc.exists()) return { ...starter, apps }
  const projects = projectDocs.docs
    .map((item) => ({ tags: [], links: [], ...item.data(), id: item.id }))
    .sort((a, b) => a.order - b.order)
  const site = { ...starter.site, ...siteDoc.data() }
  return { site, projects, apps, published: true }
}

export async function publishStarterContent() {
  // Never overwrite content that has already been published.
  if ((await getDocFromServer(doc(db, 'site', 'main'))).exists()) return
  const batch = writeBatch(db)
  batch.set(doc(db, 'site', 'main'), starterSite)
  starterProjects.forEach(({ id, ...project }, order) => {
    batch.set(doc(db, 'projects', id), { ...project, order })
  })
  await batch.commit()
}

export function ContentProvider({ children }) {
  const [content, setContent] = useState(initial)

  const reload = useCallback(async () => {
    if (!db) return
    const next = await load()
    saveCopy(next)
    setContent({ ...next, status: 'ready' })
  }, [])

  useEffect(() => {
    if (!db) return
    const fail = () => setContent((current) => (current.status === 'ready' ? current : { ...current, status: 'failed' }))
    const timeout = setTimeout(fail, 6000)
    reload()
      .catch((error) => {
        console.warn('Could not load content', error)
        fail()
      })
      .finally(() => clearTimeout(timeout))
    return () => clearTimeout(timeout)
  }, [reload])

  return <ContentContext value={{ ...content, reload }}>{children}</ContentContext>
}

export const useContent = () => useContext(ContentContext)
