import { useState } from 'react'
import { NavLink, Outlet } from 'react-router'
import { permissions, useAuth } from '../../auth.jsx'
import { auth } from '../../firebase.js'
import { confirmLeave, useUnsavedWarning } from './unsaved.js'

export default function AdminLayout() {
  const { loading, user, isOwner, can, error, signIn, signOut } = useAuth()
  const [signInError, setSignInError] = useState('')
  useUnsavedWarning()

  if (!auth) return <p>Firebase is not configured.</p>
  if (loading) return <p className="muted">Loading…</p>

  if (!user) {
    return (
      <>
        <h1>Admin</h1>
        <button
          type="button"
          className="button"
          onClick={() => {
            setSignInError('')
            signIn().catch((reason) => setSignInError(reason.message))
          }}
        >
          Sign in with Google
        </button>
        {signInError && <p role="alert">{signInError}</p>}
      </>
    )
  }

  const allowed = isOwner || permissions.some(([name]) => can(name))

  return (
    <>
      <p className="muted">
        Signed in as {user.email}{' '}
        <button type="button" onClick={() => confirmLeave() && signOut()}>Sign out</button>
      </p>
      {error && <p role="alert">Could not check your access: {error}</p>}
      {!allowed && !error && <p role="alert">This account does not have access.</p>}
      {allowed && (
        <>
          <nav aria-label="Admin">
            <NavLink to="/admin" end>Today</NavLink>
            {can('content') && <NavLink to="/admin/content">Content</NavLink>}
            {can('apps') && <NavLink to="/admin/apps">Apps</NavLink>}
            {can('inbox') && <NavLink to="/admin/inbox">Inbox</NavLink>}
            {can('private') && (
              <>
                <NavLink to="/admin/notes">Notes</NavLink>
                <NavLink to="/admin/codes">Codes</NavLink>
                <NavLink to="/admin/todos">To-dos</NavLink>
                <NavLink to="/admin/calendar">Calendar</NavLink>
              </>
            )}
            {isOwner && <NavLink to="/admin/access">Access</NavLink>}
          </nav>
          <Outlet />
        </>
      )}
    </>
  )
}
