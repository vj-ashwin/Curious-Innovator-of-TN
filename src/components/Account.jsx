import { NavLink } from 'react-router'
import { useAuth } from '../auth.jsx'
import { auth } from '../firebase.js'
import { confirmLeave } from '../pages/admin/unsaved.js'

export default function Account() {
  const { user, loading, signOut } = useAuth()

  if (!auth || (loading && !user)) return null
  if (!user) return <NavLink to="/admin" className="button account">Sign in</NavLink>
  return (
    <div className="account">
      <span className="muted" title={user.email}>{user.displayName || user.email}</span>
      <button type="button" onClick={() => confirmLeave() && signOut()}>Sign out</button>
    </div>
  )
}
