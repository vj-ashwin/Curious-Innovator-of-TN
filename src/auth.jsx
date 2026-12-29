import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth'
import { addDoc, clearIndexedDbPersistence, doc, getDocFromServer, getDocsFromServer, collection, serverTimestamp, terminate } from 'firebase/firestore'
import { createContext, useContext, useEffect, useState } from 'react'
import { auth, db } from './firebase.js'

export const permissions = [
  ['content', 'Edit public pages'],
  ['apps', 'Publish apps'],
  ['inbox', 'Comment inbox'],
  ['private', 'Private notes, codes, to-dos, calendar'],
]

const AuthContext = createContext(null)
const storageKey = (user) => `access:${user.uid}`

async function fetchAccess(user) {
  // Only the owner is allowed to list every user, so no owner address is needed here.
  try {
    await getDocsFromServer(collection(db, 'users'))
    return { isOwner: true }
  } catch (error) {
    if (error.code !== 'permission-denied') throw error
  }
  const own = await getDocFromServer(doc(db, 'users', user.email.toLowerCase()))
  const data = own.data() ?? {}
  return { isOwner: false, granted: permissions.map(([name]) => name).filter((name) => data[name] === true) }
}

// The last answer is kept so the private pages open offline.
// The Firestore rules still check every request that reaches the server.
async function loadAccess(user) {
  let access
  try {
    access = await fetchAccess(user)
    localStorage.setItem(storageKey(user), JSON.stringify(access))
  } catch (error) {
    access = error.code === 'unavailable' && JSON.parse(localStorage.getItem(storageKey(user)))
    if (!access) throw error
  }
  return {
    isOwner: access.isOwner,
    can: (name) => access.isOwner || access.granted.includes(name),
  }
}

async function signIn() {
  const { user } = await signInWithPopup(auth, new GoogleAuthProvider())
  addDoc(collection(db, 'signins'), {
    name: (user.displayName ?? '').slice(0, 100),
    email: user.email,
    at: serverTimestamp(),
  }).catch((error) => console.warn('Could not record the sign-in', error))
}

// Signing out also removes the offline copy of private data from this device.
async function signOut() {
  if (!navigator.onLine && !window.confirm('You are offline. Changes that have not synced will be lost. Sign out?')) return
  if (auth.currentUser) localStorage.removeItem(storageKey(auth.currentUser))
  await firebaseSignOut(auth)
  try {
    await terminate(db)
    await clearIndexedDbPersistence(db)
  } catch (error) {
    console.warn('Could not clear the offline copy', error)
    window.alert('Close the other tabs of this site, then sign in and out again to clear the offline copy.')
  }
  window.location.reload()
}

export function AuthProvider({ children }) {
  const [state, setState] = useState({ loading: Boolean(auth), user: null })

  useEffect(() => {
    if (!auth) return
    let latest = 0
    return onAuthStateChanged(auth, async (user) => {
      const request = ++latest
      if (!user) return setState({ loading: false, user: null })
      setState({ loading: true, user })
      let next
      try {
        next = { loading: false, user, ...(await loadAccess(user)) }
      } catch (error) {
        next = { loading: false, user, isOwner: false, can: () => false, error: error.message }
      }
      if (request === latest) setState(next)
    })
  }, [])

  return (
    <AuthContext
      value={{
        ...state,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext>
  )
}

export const useAuth = () => useContext(AuthContext)

export const isAdmin = ({ user, loading, can }) => Boolean(user) && !loading && permissions.some(([name]) => can(name))
