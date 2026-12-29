import { useEffect } from 'react'
import { useBlocker } from 'react-router'

const tidy = (text) => text.replace(/\s+/g, ' ').trim()

function changed(field) {
  if (field.type === 'password' || field.type === 'submit' || field.type === 'button') return false
  if (field.type === 'checkbox') return field.checked !== field.defaultChecked
  return 'defaultValue' in field && tidy(field.value) !== tidy(field.defaultValue)
}

// Forms keep what was last saved as their default values, so any difference is unsaved.
const hasUnsaved = () => [...document.querySelectorAll('main form')].some((form) => [...form.elements].some(changed))

export const confirmLeave = () => !hasUnsaved() || window.confirm('You have unsaved changes. Leave without saving?')

export function useUnsavedWarning() {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => currentLocation.pathname !== nextLocation.pathname && hasUnsaved(),
  )

  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (confirmLeave()) blocker.proceed()
    else blocker.reset()
  }, [blocker])

  useEffect(() => {
    const warn = (event) => {
      if (hasUnsaved()) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])
}
