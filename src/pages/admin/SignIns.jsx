import { collection, getDocs, limit, orderBy, query, writeBatch } from 'firebase/firestore'
import { useCallback, useEffect, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { useAuth } from '../../auth.jsx'
import { db } from '../../firebase.js'

export default function SignIns() {
  const { isOwner } = useAuth()
  const [entries, setEntries] = useState(null)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  const reload = useCallback(async () => {
    const result = await getDocs(query(collection(db, 'signins'), orderBy('at', 'desc'), limit(100)))
    setEntries(result.docs)
  }, [])

  useEffect(() => {
    reload().catch((error) => setStatus(error.message))
  }, [reload])

  async function clear() {
    if (!window.confirm(`Delete the ${entries.length} sign-ins shown here?`)) return
    setBusy(true)
    try {
      const batch = writeBatch(db)
      entries.forEach((entry) => batch.delete(entry.ref))
      await batch.commit()
      await reload()
      setStatus('Deleted.')
    } catch (error) {
      setStatus(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <h1>Sign-ins</h1>
      <p className="muted">The latest 100, including accounts without access.</p>
      <p role="status">{status}</p>
      {!entries && !status && <p className="muted">Loading…</p>}
      {entries?.length === 0 && <p className="muted">No sign-ins yet.</p>}
      <ul className="list">
        {entries?.map((entry) => {
          const { name, email, at } = entry.data()
          return (
            <li key={entry.id}>
              <strong>{name || email}</strong>
              {name && <div>{email}</div>}
              <div className="muted">{at.toDate().toLocaleString()}</div>
            </li>
          )
        })}
      </ul>
      {isOwner && entries?.length > 0 && (
        <button type="button" className="danger" disabled={busy} onClick={clear}><Icon name="delete" />Delete these entries</button>
      )}
    </>
  )
}
