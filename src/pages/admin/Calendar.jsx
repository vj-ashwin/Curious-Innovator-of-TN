import { useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { byTime, dateKey, SyncStatus, useShared } from '../../shared.jsx'
import { googleCalendarUrl } from './google-calendar.js'

function EventForm({ event: saved, date, onSave, onCancel }) {
  function submit(event) {
    event.preventDefault()
    const form = event.target
    const data = new FormData(form)
    onSave({
      title: data.get('title').trim(),
      date: data.get('date'),
      time: data.get('time'),
      details: data.get('details'),
    })
    form.reset()
  }

  return (
    <form onSubmit={submit}>
      <fieldset>
        <label>Event<input name="title" defaultValue={saved?.title} required /></label>
        <label>Date<input key={date} name="date" type="date" defaultValue={saved?.date ?? date} required /></label>
        <label>Time (optional)<input name="time" type="time" defaultValue={saved?.time} /></label>
        <label>Details<textarea name="details" rows={3} defaultValue={saved?.details} /></label>
        <div className="actions">
          <button type="submit" className="button"><Icon name={saved ? 'save' : 'add'} />{saved ? 'Save' : 'Add event'}</button>
          {saved && <button type="button" onClick={onCancel}><Icon name="close" />Cancel</button>}
        </div>
      </fieldset>
    </form>
  )
}

export function EventList({ events, list }) {
  const [editing, setEditing] = useState(null)

  return list.map((event) => (
    <article key={event.id} className="card stack">
      {editing === event.id ? (
        <EventForm
          event={event}
          onCancel={() => setEditing(null)}
          onSave={(data) => {
            events.update(event.id, data)
            setEditing(null)
          }}
        />
      ) : (
        <>
          <strong>{event.time && `${event.time} · `}{event.title}</strong>
          {event.details && <p className="message">{event.details}</p>}
          <div className="actions">
            <a href={googleCalendarUrl(event)} target="_blank" rel="noreferrer"><Icon name="addevent" />Add to Google Calendar</a>
            <button type="button" disabled={list.some((item) => item.id === editing)} onClick={() => setEditing(event.id)}><Icon name="edit" />Edit</button>
            <button type="button" className="danger" onClick={() => window.confirm(`Delete "${event.title}"?`) && events.remove(event.id)}>
              <Icon name="delete" />
              Delete
            </button>
          </div>
        </>
      )}
    </article>
  ))
}

export default function Calendar() {
  const events = useShared('events')
  const todos = useShared('todos')
  const [selected, setSelected] = useState(dateKey)

  const [year, month] = selected.split('-').map(Number)
  const blanks = (new Date(year, month - 1, 1).getDay() + 6) % 7
  const length = new Date(year, month, 0).getDate()
  const marked = new Set([
    ...(events.items ?? []).map((event) => event.date),
    ...(todos.items ?? []).filter((todo) => !todo.done).map((todo) => todo.due),
  ])
  const move = (step) => setSelected(dateKey(new Date(year, month - 1 + step, 1)))
  const dayEvents = events.items?.filter((event) => event.date === selected).sort(byTime) ?? []
  const dayTodos = todos.items?.filter((todo) => todo.due === selected) ?? []

  return (
    <>
      <h1>Calendar</h1>
      <SyncStatus {...events} />
      <div className="month">
        <button type="button" onClick={() => move(-1)} aria-label="Previous month"><Icon name="previous" /></button>
        <strong>{new Date(year, month - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</strong>
        <button type="button" onClick={() => move(1)} aria-label="Next month"><Icon name="next" /></button>
      </div>
      <div className="days">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
          <span key={day} className="muted">{day}</span>
        ))}
        {Array.from({ length: blanks }, (_, index) => <span key={`blank-${index}`} />)}
        {Array.from({ length }, (_, index) => {
          const key = dateKey(new Date(year, month - 1, index + 1))
          return (
            <button
              key={key}
              type="button"
              className={marked.has(key) ? 'marked' : undefined}
              aria-pressed={key === selected}
              aria-label={marked.has(key) ? `${key}, has entries` : key}
              onClick={() => setSelected(key)}
            >
              {index + 1}
            </button>
          )
        })}
      </div>
      <h2>{selected}</h2>
      <EventList events={events} list={dayEvents} />
      {dayTodos.map((todo) => (
        <p key={todo.id} className={todo.done ? 'done' : undefined}>To-do: {todo.title}</p>
      ))}
      {dayEvents.length + dayTodos.length === 0 && <p className="muted">Nothing on this day.</p>}
      <details className="card">
        <summary><Icon name="add" />Add an event</summary>
        <EventForm date={selected} onSave={(data) => events.add({ ...data, createdAt: Date.now() })} />
      </details>
    </>
  )
}
