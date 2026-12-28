import { doc, getDocsFromServer, onSnapshot, runTransaction, writeBatch } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { db } from '../../firebase.js'
import { sharedCollection, SyncStatus, useShared } from '../../shared.jsx'
import { createVault, decrypt, encrypt, openVault } from '../../vault.js'

const MIN_LENGTH = 12
const metaDoc = () => doc(sharedCollection('vault'), 'meta')

function checkNewPassword(data) {
  if (data.get('password').length < MIN_LENGTH) throw new Error(`Use at least ${MIN_LENGTH} characters.`)
  if (data.get('password') !== data.get('repeat')) throw new Error('The two passwords do not match.')
  return data.get('password')
}

function PasswordForm({ label, repeat, onSubmit }) {
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const form = event.target
    setBusy(true)
    setStatus('Working…')
    try {
      await onSubmit(new FormData(form))
      form.reset()
      setStatus('')
    } catch (error) {
      setStatus(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <fieldset disabled={busy}>
        <label>{repeat ? 'New master password' : 'Master password'}<input name="password" type="password" required /></label>
        {repeat && <label>Repeat it<input name="repeat" type="password" required /></label>}
        <button type="submit" className="button">{label}</button>
      </fieldset>
      <p role="status">{status}</p>
    </form>
  )
}

function CodeForm({ code, onSave, onCancel }) {
  async function submit(event) {
    event.preventDefault()
    const form = event.target
    const data = new FormData(form)
    await onSave({ title: data.get('title').trim(), secret: data.get('secret') })
    form.reset()
  }

  return (
    <form onSubmit={submit}>
      <fieldset>
        <label>Name<input name="title" defaultValue={code?.title} autoComplete="off" required /></label>
        <label>Code<textarea name="secret" rows={3} defaultValue={code?.secret} spellCheck={false} required /></label>
        <div className="actions">
          <button type="submit" className="button">{code ? 'Save' : 'Add code'}</button>
          {code && <button type="button" onClick={onCancel}>Cancel</button>}
        </div>
      </fieldset>
    </form>
  )
}

function Code({ code, onSave, onRemove }) {
  const [shown, setShown] = useState(false)
  const [editing, setEditing] = useState(false)
  const [copied, setCopied] = useState('')

  if (editing) {
    return (
      <article className="card stack">
        <CodeForm
          code={code}
          onCancel={() => setEditing(false)}
          onSave={async (value) => {
            await onSave(value)
            setEditing(false)
          }}
        />
      </article>
    )
  }

  return (
    <article className="card stack">
      <h2>{code.title}</h2>
      {!code.broken && <p className="message checksum">{shown ? code.secret : '••••••••'}</p>}
      <div className="actions">
        {!code.broken && (
          <>
            <button type="button" onClick={() => setShown(!shown)}>{shown ? 'Hide' : 'Show'}</button>
            <button
              type="button"
              onClick={() =>
                navigator.clipboard.writeText(code.secret).then(
                  () => setCopied('Copied.'),
                  () => setCopied('Could not copy.'),
                )
              }
            >
              Copy
            </button>
            <button type="button" onClick={() => setEditing(true)}>Edit</button>
          </>
        )}
        <button type="button" onClick={() => window.confirm(`Delete "${code.title}"?`) && onRemove()}>Delete</button>
      </div>
      <p role="status">{copied}</p>
    </article>
  )
}

// Mounted only while unlocked, so locking discards everything that was decrypted.
function Unlocked({ vaultKey, onChangePassword, onLock }) {
  const stored = useShared('codes')
  const [codes, setCodes] = useState([])

  useEffect(() => {
    let current = true
    Promise.all(
      (stored.items ?? []).map(async (item) => {
        try {
          return { ...(await decrypt(vaultKey, item)), id: item.id }
        } catch {
          return { id: item.id, title: 'Cannot be decrypted with this password', broken: true }
        }
      }),
    ).then((result) => current && setCodes(result.sort((a, b) => a.title.localeCompare(b.title))))
    return () => {
      current = false
    }
  }, [stored.items, vaultKey])

  return (
    <>
      <button type="button" onClick={onLock}>Lock</button>
      <SyncStatus {...stored} />
      <details className="card">
        <summary>New code</summary>
        <CodeForm onSave={async (value) => void stored.add(await encrypt(vaultKey, value))} />
      </details>
      {codes.map((code) => (
        <Code
          key={code.id}
          code={code}
          onSave={async (value) => void stored.update(code.id, await encrypt(vaultKey, value))}
          onRemove={() => stored.remove(code.id)}
        />
      ))}
      <details className="card">
        <summary>Change master password</summary>
        <p className="muted">Needs an internet connection. Tell the other admins the new password yourself.</p>
        <PasswordForm repeat label="Change password" onSubmit={onChangePassword} />
      </details>
    </>
  )
}

export default function Codes() {
  const [meta, setMeta] = useState(undefined)
  const [unlocked, setUnlocked] = useState(null)
  const [error, setError] = useState('')

  useEffect(
    () =>
      onSnapshot(
        metaDoc(),
        { includeMetadataChanges: true },
        (snapshot) => {
          // An empty offline copy does not prove that there is no vault yet.
          if (snapshot.exists()) setMeta(snapshot.data())
          else if (!snapshot.metadata.fromCache) setMeta(null)
        },
        (reason) => setError(reason.message),
      ),
    [],
  )

  if (!crypto.subtle) return <p role="alert">Codes only work on a secure (https) address or on localhost.</p>

  // A password change elsewhere replaces the salt, which locks this screen.
  const vaultKey = unlocked && unlocked.salt === meta?.salt ? unlocked.key : null

  async function create(data) {
    const { key, meta: created } = await createVault(checkNewPassword(data))
    await runTransaction(db, async (transaction) => {
      if ((await transaction.get(metaDoc())).exists()) throw new Error('A master password already exists.')
      transaction.set(metaDoc(), created)
    })
    setUnlocked({ key, salt: created.salt })
  }

  async function unlock(data) {
    const key = await openVault(data.get('password'), meta)
    setUnlocked({ key, salt: meta.salt })
  }

  async function changePassword(data) {
    const { key, meta: next } = await createVault(checkNewPassword(data))
    const current = await getDocsFromServer(sharedCollection('codes'))
    if (current.size > 499) throw new Error('Too many codes to change in one step.')
    const batch = writeBatch(db)
    for (const item of current.docs) {
      const value = await decrypt(vaultKey, item.data()).catch(() => null)
      if (value) batch.set(item.ref, await encrypt(key, value))
    }
    batch.set(metaDoc(), next)
    await batch.commit()
    setUnlocked({ key, salt: next.salt })
  }

  return (
    <>
      <h1>Codes</h1>
      {error && <p role="alert">{error}</p>}
      {meta === undefined && !error && <p className="muted">Loading… The first visit needs an internet connection.</p>}
      {meta === null && (
        <>
          <p>
            Choose a master password of at least {MIN_LENGTH} characters. If it is forgotten, the codes cannot be
            recovered.
          </p>
          <PasswordForm repeat label="Create" onSubmit={create} />
        </>
      )}
      {meta && !vaultKey && <PasswordForm label="Unlock" onSubmit={unlock} />}
      {vaultKey && <Unlocked vaultKey={vaultKey} onChangePassword={changePassword} onLock={() => setUnlocked(null)} />}
    </>
  )
}
