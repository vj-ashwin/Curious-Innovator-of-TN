import { doc, getDocFromServer, getDocsFromServer, onSnapshot, runTransaction, writeBatch } from 'firebase/firestore'
import { useEffect, useEffectEvent, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { db } from '../../firebase.js'
import { dateKey, sharedCollection, SyncStatus, useShared } from '../../shared.jsx'
import { createVault, decrypt, encrypt, MIN_LENGTH, openVault, passwordProblem } from '../../vault.js'

const IDLE_LIMIT = 5 * 60 * 1000
const HIDDEN_LIMIT = 60 * 1000
const SHOW_LIMIT = 30 * 1000
const CLIPBOARD_LIMIT = 60 * 1000
const metaDoc = () => doc(sharedCollection('vault'), 'meta')

let clipboardTimer

// Kept outside the page, so the clipboard is still cleared after locking or moving to another page.
async function copySecret(secret) {
  await navigator.clipboard.writeText(secret)
  clearTimeout(clipboardTimer)
  window.removeEventListener('focus', clearClipboard)
  clipboardTimer = setTimeout(clearClipboard, CLIPBOARD_LIMIT)
}

function clearClipboard() {
  window.removeEventListener('focus', clearClipboard)
  // Browsers refuse this while the window is in the background, so try again on return.
  navigator.clipboard.writeText('').catch(() => window.addEventListener('focus', clearClipboard))
}

// Compares clock times, because timers pause while a device sleeps.
function useAutoLock(active, onLock) {
  const lock = useEffectEvent(onLock)

  useEffect(() => {
    if (!active) return
    let lastUsed = Date.now()
    let hiddenAt = document.hidden ? Date.now() : null

    function check() {
      const now = Date.now()
      if (now - lastUsed < IDLE_LIMIT && (!hiddenAt || now - hiddenAt < HIDDEN_LIMIT)) return true
      lock()
      return false
    }
    function used() {
      if (check()) lastUsed = Date.now()
    }
    function visibility() {
      if (document.hidden) hiddenAt = Date.now()
      else if (check()) hiddenAt = null
    }

    const events = ['pointerdown', 'keydown', 'scroll']
    const timer = setInterval(check, 5000)
    events.forEach((name) => window.addEventListener(name, used, { passive: true }))
    document.addEventListener('visibilitychange', visibility)
    return () => {
      clearInterval(timer)
      events.forEach((name) => window.removeEventListener(name, used))
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [active])
}

function checkNewPassword(data) {
  const problem = passwordProblem(data.get('password'))
  if (problem) throw new Error(problem)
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
        <button type="submit" className="button"><Icon name="key" />{label}</button>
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
          <button type="submit" className="button"><Icon name={code ? 'save' : 'add'} />{code ? 'Save' : 'Add code'}</button>
          {code && <button type="button" onClick={onCancel}><Icon name="close" />Cancel</button>}
        </div>
      </fieldset>
    </form>
  )
}

function Code({ code, onSave, onRemove }) {
  const [shown, setShown] = useState(false)
  const [editing, setEditing] = useState(false)
  const [copied, setCopied] = useState('')

  useEffect(() => {
    if (!shown) return
    const timer = setTimeout(() => setShown(false), SHOW_LIMIT)
    return () => clearTimeout(timer)
  }, [shown])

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
            <button type="button" onClick={() => setShown(!shown)}><Icon name={shown ? 'hide' : 'show'} />{shown ? 'Hide' : 'Show'}</button>
            <button
              type="button"
              onClick={() =>
                copySecret(code.secret).then(
                  () => setCopied('Copied. The clipboard is cleared after a minute.'),
                  () => setCopied('Could not copy.'),
                )
              }
            >
              <Icon name="copy" />
              Copy
            </button>
            <button type="button" onClick={() => setEditing(true)}><Icon name="edit" />Edit</button>
          </>
        )}
        <button type="button" className="danger" onClick={() => window.confirm(`Delete "${code.title}"?`) && onRemove()}><Icon name="delete" />Delete</button>
      </div>
      <p role="status">{copied}</p>
    </article>
  )
}

function Backup({ onDownload }) {
  const [status, setStatus] = useState('')

  return (
    <details className="card">
      <summary><Icon name="download" />Download a backup</summary>
      <p className="muted">
        The file stays encrypted and opens only with the current master password. Download a new one after adding codes
        or changing the password. Needs an internet connection.
      </p>
      <button
        type="button"
        onClick={() => onDownload().then(() => setStatus('Downloaded.'), (error) => setStatus(error.message))}
      >
        <Icon name="download" />
        Download backup
      </button>
      <p role="status">{status}</p>
    </details>
  )
}

function Restore({ onRestore }) {
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const form = event.target
    setBusy(true)
    setStatus('Working…')
    try {
      const count = await onRestore(new FormData(form))
      form.reset()
      setStatus(`Codes restored: ${count}.`)
    } catch (error) {
      setStatus(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <details className="card">
      <summary><Icon name="restore" />Restore a backup</summary>
      <p className="muted">Brings back missing codes. Codes that can already be opened are not changed.</p>
      <form onSubmit={submit}>
        <fieldset disabled={busy}>
          <label>Backup file<input name="file" type="file" accept="application/json,.json" required /></label>
          <label>Master password of the backup<input name="password" type="password" required /></label>
          <button type="submit" className="button"><Icon name="restore" />Restore</button>
        </fieldset>
        <p role="status">{status}</p>
      </form>
    </details>
  )
}

// Mounted only while unlocked, so locking discards everything that was decrypted.
function Unlocked({ vaultKey, onChangePassword, onDownload, onLock }) {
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
      <button type="button" onClick={onLock}><Icon name="lock" />Lock</button>
      <SyncStatus {...stored} />
      <details className="card">
        <summary><Icon name="add" />New code</summary>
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
      <Backup onDownload={onDownload} />
      <details className="card">
        <summary><Icon name="key" />Change master password</summary>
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

  // A password change elsewhere replaces the salt, which locks this screen.
  const vaultKey = unlocked && unlocked.salt === meta?.salt ? unlocked.key : null
  useAutoLock(Boolean(vaultKey), () => setUnlocked(null))

  if (!crypto.subtle) return <p role="alert">Codes only work on a secure (https) address or on localhost.</p>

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

  async function download() {
    const [savedMeta, codes] = await Promise.all([
      getDocFromServer(metaDoc()),
      getDocsFromServer(sharedCollection('codes')),
    ])
    const backup = {
      meta: savedMeta.data(),
      codes: codes.docs.map((item) => ({ id: item.id, iv: item.data().iv, data: item.data().data })),
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `codes-backup-${dateKey()}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function restore(data) {
    const backup = await data.get('file').text().then(JSON.parse).catch(() => null)
    if (!backup?.meta?.salt || !backup.meta.check || !Array.isArray(backup.codes)) {
      throw new Error('That file is not a codes backup.')
    }
    const backupKey = await openVault(data.get('password'), backup.meta)
    if (!vaultKey && meta?.salt === backup.meta.salt) throw new Error('Unlock with the master password first, then restore.')
    if (
      !vaultKey &&
      meta &&
      !window.confirm(
        'Continue only if the current master password no longer works. The password of the backup will replace it, and codes saved with the current password will be lost.',
      )
    ) {
      throw new Error('Nothing was changed.')
    }

    const key = vaultKey ?? backupKey
    const current = await getDocsFromServer(sharedCollection('codes'))
    const readable = new Set()
    for (const item of current.docs) {
      if (await decrypt(key, item.data()).then(() => true, () => false)) readable.add(item.id)
    }
    const batch = writeBatch(db)
    let count = 0
    for (const item of backup.codes) {
      const value = readable.has(item.id) ? null : await decrypt(backupKey, item).catch(() => null)
      if (!value) continue
      batch.set(doc(sharedCollection('codes'), item.id), await encrypt(key, value))
      count += 1
    }
    if (count > 499) throw new Error('Too many codes to restore in one step.')
    if (!vaultKey) batch.set(metaDoc(), { salt: backup.meta.salt, check: backup.meta.check })
    await batch.commit()
    if (!vaultKey) setUnlocked({ key, salt: backup.meta.salt })
    return count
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
      {vaultKey && (
        <Unlocked
          vaultKey={vaultKey}
          onChangePassword={changePassword}
          onDownload={download}
          onLock={() => setUnlocked(null)}
        />
      )}
      {meta !== undefined && <Restore onRestore={restore} />}
    </>
  )
}
