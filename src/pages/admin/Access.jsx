import { collection, deleteDoc, doc, getDocs, setDoc } from 'firebase/firestore'
import { useCallback, useEffect, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { permissions, useAuth } from '../../auth.jsx'
import { db } from '../../firebase.js'

function Checkboxes({ values, onChange }) {
  return permissions.map(([name, label]) => (
    <label key={name} className="check">
      <input
        type="checkbox"
        name={name}
        {...(onChange
          ? { checked: values[name] === true, onChange: (event) => onChange(name, event.target.checked) }
          : { defaultChecked: true })}
      />
      {label}
    </label>
  ))
}

export default function Access() {
  const { user, isOwner } = useAuth()
  const [people, setPeople] = useState(null)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  const reload = useCallback(async () => {
    const result = await getDocs(collection(db, 'users'))
    setPeople(result.docs.map((item) => ({ email: item.id, ...item.data() })))
  }, [])

  useEffect(() => {
    if (isOwner) reload().catch((error) => setStatus(error.message))
  }, [isOwner, reload])

  if (!isOwner) return <p role="alert">Only the owner can manage access.</p>

  async function save(action) {
    setBusy(true)
    setStatus('Saving…')
    try {
      await action()
      await reload()
      setStatus('Saved.')
      return true
    } catch (error) {
      setStatus(error.message)
      return false
    } finally {
      setBusy(false)
    }
  }

  async function add(event) {
    event.preventDefault()
    const form = event.target
    const data = new FormData(form)
    const email = data.get('email').trim().toLowerCase()
    if (email === user.email.toLowerCase()) return setStatus('You already have full access.')
    if (people?.some((person) => person.email === email)) {
      return setStatus('That email is already listed. Change its boxes above.')
    }
    const access = Object.fromEntries(permissions.map(([name]) => [name, data.has(name)]))
    if (await save(() => setDoc(doc(db, 'users', email), access))) form.reset()
  }

  return (
    <>
      <h1>Access</h1>
      <p>You ({user.email}) are the owner and always have full access.</p>
      {!people && <p className="muted">Loading…</p>}
      {people?.map(({ email, ...access }) => (
        <fieldset key={email} className="card stack" disabled={busy}>
          <strong>{email}</strong>
          <Checkboxes
            values={access}
            onChange={(name, checked) =>
              save(() => setDoc(doc(db, 'users', email), { ...access, [name]: checked }))
            }
          />
          <div className="actions">
            <button
              type="button"
              className="danger"
              onClick={() => {
                if (window.confirm(`Remove ${email}?`)) save(() => deleteDoc(doc(db, 'users', email)))
              }}
            >
              <Icon name="delete" />
              Remove
            </button>
          </div>
        </fieldset>
      ))}
      <h2>Add a person</h2>
      <form onSubmit={add}>
        <fieldset disabled={busy || !people}>
          <label>Google account email<input name="email" type="email" required /></label>
          <Checkboxes />
          <div className="actions">
            <button type="submit" className="button"><Icon name="add" />Add</button>
          </div>
        </fieldset>
      </form>
      <p role="status">{status}</p>
    </>
  )
}
