import { collection, deleteDoc, doc, getDocs, limit, orderBy, query, updateDoc } from 'firebase/firestore'
import { useCallback, useEffect, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { useAuth } from '../../auth.jsx'
import { db } from '../../firebase.js'

export default function Inbox() {
  const { can } = useAuth()
  const allowed = can('inbox')
  const [comments, setComments] = useState(null)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  const reload = useCallback(async () => {
    const result = await getDocs(query(collection(db, 'comments'), orderBy('createdAt', 'desc'), limit(100)))
    setComments(result.docs.map((item) => ({ ...item.data(), id: item.id })))
  }, [])

  useEffect(() => {
    if (allowed) reload().catch((error) => setStatus(error.message))
  }, [allowed, reload])

  if (!allowed) return <p role="alert">You cannot read the comment inbox.</p>

  async function run(action) {
    setBusy(true)
    try {
      await action()
      await reload()
      setStatus('')
    } catch (error) {
      setStatus(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <h1>Inbox</h1>
      <button type="button" disabled={busy} onClick={() => run(async () => {})}><Icon name="refresh" />Refresh</button>
      <p role="status">{status}</p>
      {!comments && !status && <p className="muted">Loading…</p>}
      {comments?.length === 0 && <p className="muted">No comments yet.</p>}
      {comments?.map((comment) => (
        <article key={comment.id} className="card stack">
          <h2>
            {comment.name} {comment.status === 'new' && <small>(new)</small>}
          </h2>
          <p className="muted">{comment.createdAt.toDate().toLocaleString()}</p>
          <p className="message">{comment.message}</p>
          <div className="actions">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                run(() => updateDoc(doc(db, 'comments', comment.id), { status: comment.status === 'new' ? 'read' : 'new' }))
              }
            >
              <Icon name={comment.status === 'new' ? 'read' : 'mail'} />
              {comment.status === 'new' ? 'Mark as read' : 'Mark as new'}
            </button>
            <button
              type="button"
              className="danger"
              disabled={busy}
              onClick={() => {
                if (window.confirm('Delete this comment?')) run(() => deleteDoc(doc(db, 'comments', comment.id)))
              }}
            >
              <Icon name="delete" />
              Delete
            </button>
          </div>
        </article>
      ))}
    </>
  )
}
