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
  const [content, setContent] = useState(db ? null : starter)

  const reload = useCallback(async () => {
    if (db) setContent(await load())
  }, [])

  useEffect(() => {
    if (!db) return
    const timeout = setTimeout(() => setContent((current) => current ?? starter), 6000)
    reload()
      .catch((error) => {
        console.warn('Could not load content', error)
        setContent(starter)
      })
      .finally(() => clearTimeout(timeout))
    return () => clearTimeout(timeout)
  }, [reload])

  if (!content) return <p className="intro muted">Loading…</p>
  return <ContentContext value={{ ...content, reload }}>{children}</ContentContext>
}

export const useContent = () => useContext(ContentContext)
