import { useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { SyncStatus, useShared } from '../../shared.jsx'

function NoteForm({ note, onSave, onCancel }) {
  function submit(event) {
    event.preventDefault()
    const form = event.target
    const data = new FormData(form)
    onSave({ title: data.get('title').trim(), body: data.get('body'), updatedAt: Date.now() })
    form.reset()
  }

  return (
    <form onSubmit={submit}>
      <fieldset>
        <label>Title<input name="title" defaultValue={note?.title} required /></label>
        <label>Note<textarea name="body" rows={6} defaultValue={note?.body} /></label>
        <div className="actions">
          <button type="submit" className="button"><Icon name={note ? 'save' : 'add'} />{note ? 'Save' : 'Add note'}</button>
          {note && <button type="button" onClick={onCancel}><Icon name="close" />Cancel</button>}
        </div>
      </fieldset>
    </form>
  )
}

export default function Notes() {
  const notes = useShared('notes')
  const [editing, setEditing] = useState(null)

  return (
    <>
      <h1>Notes</h1>
      <SyncStatus {...notes} />
      <details className="card">
        <summary><Icon name="add" />New note</summary>
        <NoteForm onSave={notes.add} />
      </details>
      {notes.items?.toSorted((a, b) => b.updatedAt - a.updatedAt).map((note) => (
        <article key={note.id} className="card stack">
          {editing === note.id ? (
            <NoteForm
              note={note}
              onCancel={() => setEditing(null)}
              onSave={(data) => {
                notes.update(note.id, data)
                setEditing(null)
              }}
            />
          ) : (
            <>
              <h2>{note.title}</h2>
              <p className="message">{note.body}</p>
              <div className="actions">
                <button type="button" disabled={notes.items.some((item) => item.id === editing)} onClick={() => setEditing(note.id)}><Icon name="edit" />Edit</button>
                <button type="button" className="danger" onClick={() => window.confirm(`Delete "${note.title}"?`) && notes.remove(note.id)}>
                  <Icon name="delete" />
                  Delete
                </button>
              </div>
            </>
          )}
        </article>
      ))}
    </>
  )
}
