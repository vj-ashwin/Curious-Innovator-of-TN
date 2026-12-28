import { addDoc, collection, deleteDoc, doc, onSnapshot, updateDoc } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { db } from './firebase.js'

export const sharedCollection = (name) => collection(db, 'private', 'shared', name)

// Writes are not awaited: offline they only finish once the device reconnects,
// while the live listener shows the change immediately.
export function useShared(name) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  useEffect(
    () =>
      onSnapshot(
        sharedCollection(name),
        { includeMetadataChanges: true },
        (snapshot) => {
          setItems(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })))
          setPending(snapshot.metadata.hasPendingWrites)
        },
        (reason) => setError(reason.message),
      ),
    [name],
  )

  const report = (promise) => promise.catch((reason) => setError(reason.message))

  return {
    items,
    error,
    pending,
    add: (data) => report(addDoc(sharedCollection(name), data)),
    update: (id, data) => report(updateDoc(doc(sharedCollection(name), id), data)),
    remove: (id) => report(deleteDoc(doc(sharedCollection(name), id))),
  }
}

export function SyncStatus({ error, pending, items }) {
  if (error) return <p role="alert">{error}</p>
  if (!items) return <p className="muted">Loading…</p>
  return pending ? <p className="muted">Waiting to sync…</p> : null
}

// Dates are stored as YYYY-MM-DD in local time.
export function dateKey(date = new Date()) {
  const pad = (number) => String(number).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const byDue = (a, b) => (a.due || '9999').localeCompare(b.due || '9999') || a.createdAt - b.createdAt
export const byTime = (a, b) => (a.time || '').localeCompare(b.time || '') || a.createdAt - b.createdAt
