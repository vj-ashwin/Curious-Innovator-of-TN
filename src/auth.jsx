import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import { collection, doc, getDoc, getDocs } from 'firebase/firestore'
import { createContext, useContext, useEffect, useState } from 'react'
import { auth, db } from './firebase.js'

export const permissions = [
  ['content', 'Edit public pages'],
  ['apps', 'Upload apps and photos'],
  ['inbox', 'Comment inbox'],
  ['private', 'Private notes, codes, to-dos, calendar'],
]

const AuthContext = createContext(null)

async function loadAccess(user) {
  // Only the owner is allowed to list every user, so no owner address is needed here.
  try {
    await getDocs(collection(db, 'users'))
    return { isOwner: true, can: () => true }
  } catch (error) {
    if (error.code !== 'permission-denied') throw error
  }
  const own = await getDoc(doc(db, 'users', user.email.toLowerCase()))
  const data = own.data() ?? {}
  return { isOwner: false, can: (name) => data[name] === true }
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
        signIn: () => signInWithPopup(auth, new GoogleAuthProvider()),
        signOut: () => signOut(auth),
      }}
    >
      {children}
    </AuthContext>
  )
}

export const useAuth = () => useContext(AuthContext)
