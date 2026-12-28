import { useAuth } from '../../auth.jsx'
import { byDue, byTime, dateKey, SyncStatus, useShared } from '../../shared.jsx'
import { EventList } from './Calendar.jsx'
import { TodoList } from './Todos.jsx'

function Agenda() {
  const events = useShared('events')
  const todos = useShared('todos')
  const today = dateKey()
  const todayEvents = events.items?.filter((event) => event.date === today).sort(byTime) ?? []
  const due = todos.items?.filter((todo) => !todo.done && todo.due && todo.due <= today).sort(byDue) ?? []

  return (
    <>
      <h2>Events</h2>
      <SyncStatus {...events} />
      <EventList events={events} list={todayEvents} />
      {events.items && todayEvents.length === 0 && <p className="muted">No events today.</p>}
      <h2>Due to-dos</h2>
      <SyncStatus {...todos} />
      <TodoList todos={todos} list={due} />
      {todos.items && due.length === 0 && <p className="muted">Nothing due.</p>}
    </>
  )
}

export default function Today() {
  const { can } = useAuth()

  return (
    <>
      <h1>Today</h1>
      {can('private') ? <Agenda /> : <p className="muted">Use the menu above to manage the site.</p>}
    </>
  )
}
