import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { isAdmin, useAuth } from '../../auth.jsx'
import { auth } from '../../firebase.js'
import { useUnsavedWarning } from './unsaved.js'

export default function AdminLayout() {
  const access = useAuth()
  const { loading, user, isOwner, can, error, signIn } = access
  const [signInError, setSignInError] = useState('')
  const menu = useRef(null)
  const { pathname } = useLocation()
  useUnsavedWarning()

  // The menu scrolls sideways on phones, so bring the current page's link into view.
  useEffect(() => {
    const link = menu.current?.querySelector('.active')
    if (link) menu.current.scrollLeft = link.offsetLeft - (menu.current.clientWidth - link.offsetWidth) / 2
  }, [pathname, loading])

  if (!auth) return <p>Firebase is not configured.</p>
  if (loading) return <p className="muted">Loading…</p>

  if (!user) {
    return (
      <>
        <h1>Sign in</h1>
        <p>Your name, email address and the time are recorded when you sign in. Only the site admins can see them.</p>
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

  const allowed = isAdmin(access)

  return (
    <>
      {error && <p role="alert">Could not check your access: {error}</p>}
      {!allowed && !error && (
        <>
          <h1>Signed in</h1>
          <p role="alert">You are signed in as {user.email}. This account does not have access to the admin pages.</p>
        </>
      )}
      {allowed && (
        <>
          <nav aria-label="Admin" className="menu" ref={menu}>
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
            <NavLink to="/admin/signins">Sign-ins</NavLink>
            {isOwner && <NavLink to="/admin/access">Access</NavLink>}
          </nav>
          <Outlet />
        </>
      )}
    </>
  )
}
