// Opens Google Calendar with the event filled in; no sign-in permissions are needed.
export function googleCalendarUrl({ title, date, time, details }) {
  const pad = (number) => String(number).padStart(2, '0')
  const [year, month, day] = date.split('-').map(Number)
  const [hour, minute] = time ? time.split(':').map(Number) : [0, 0]
  const start = new Date(year, month - 1, day, hour, minute)
  // Timed events last an hour; all-day events end on the following day.
  const end = new Date(year, month - 1, time ? day : day + 1, time ? hour + 1 : 0, minute)
  const stamp = (value) =>
    `${value.getFullYear()}${pad(value.getMonth() + 1)}${pad(value.getDate())}` +
    (time ? `T${pad(value.getHours())}${pad(value.getMinutes())}00` : '')

  const url = new URL('https://calendar.google.com/calendar/render')
  url.search = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${stamp(start)}/${stamp(end)}`,
    details: details ?? '',
    ctz: Intl.DateTimeFormat().resolvedOptions().timeZone,
  })
  return url.href
}
