import { useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { byDue, dateKey, SyncStatus, useShared } from '../../shared.jsx'

function TodoForm({ todo, onSave, onCancel }) {
  function submit(event) {
    event.preventDefault()
    const form = event.target
    const data = new FormData(form)
    onSave({ title: data.get('title').trim(), due: data.get('due') })
    form.reset()
  }

  return (
    <form onSubmit={submit}>
      <fieldset>
        <label>To-do<input name="title" defaultValue={todo?.title} required /></label>
        <label>Due date (optional)<input name="due" type="date" defaultValue={todo?.due} /></label>
        <div className="actions">
          <button type="submit" className="button"><Icon name={todo ? 'save' : 'add'} />{todo ? 'Save' : 'Add'}</button>
          {todo && <button type="button" onClick={onCancel}><Icon name="close" />Cancel</button>}
        </div>
      </fieldset>
    </form>
  )
}

export function TodoList({ todos, list }) {
  const [editing, setEditing] = useState(null)

  return list.map((todo) => (
    <article key={todo.id} className="card stack">
      {editing === todo.id ? (
        <TodoForm
          todo={todo}
          onCancel={() => setEditing(null)}
          onSave={(data) => {
            todos.update(todo.id, data)
            setEditing(null)
          }}
        />
      ) : (
        <>
          <label className="check">
            <input
              type="checkbox"
              checked={todo.done}
              onChange={(event) => todos.update(todo.id, { done: event.target.checked })}
            />
            <span className={todo.done ? 'done' : undefined}>{todo.title}</span>
          </label>
          {todo.due && (
            <p className="muted">
              Due {todo.due} {!todo.done && todo.due < dateKey() && <strong>(overdue)</strong>}
            </p>
          )}
          <div className="actions">
            <button type="button" disabled={list.some((item) => item.id === editing)} onClick={() => setEditing(todo.id)}><Icon name="edit" />Edit</button>
            <button type="button" className="danger" onClick={() => window.confirm(`Delete "${todo.title}"?`) && todos.remove(todo.id)}>
              <Icon name="delete" />
              Delete
            </button>
          </div>
        </>
      )}
    </article>
  ))
}

export default function Todos() {
  const todos = useShared('todos')
  const sorted = todos.items?.toSorted(byDue) ?? []
  const done = sorted.filter((todo) => todo.done)

  return (
    <>
      <h1>To-dos</h1>
      <SyncStatus {...todos} />
      <TodoForm onSave={(data) => todos.add({ ...data, done: false, createdAt: Date.now() })} />
      <h2>Open</h2>
      <TodoList todos={todos} list={sorted.filter((todo) => !todo.done)} />
      {done.length > 0 && (
        <details>
          <summary>Done ({done.length})</summary>
          <TodoList todos={todos} list={done} />
        </details>
      )}
    </>
  )
}
