import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { useState } from 'react'
import Icon from '../components/Icon.jsx'
import SocialLinks from '../components/SocialLinks.jsx'
import { db } from '../firebase.js'

const wait = (time) => new Promise((resolve) => setTimeout(resolve, time, 'slow'))

export default function Contact() {
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  async function send(event) {
    event.preventDefault()
    const form = event.target
    const data = new FormData(form)
    // People never see this field, so only a bot fills it in.
    if (data.get('website')) return
    const name = data.get('name').trim()
    const message = data.get('message').trim()
    if (!name || !message) return setStatus('Enter your name and a message.')

    if (!navigator.onLine) return setStatus('You are offline. Connect to the internet, then select Send again.')

    setBusy(true)
    setStatus('Sending…')
    try {
      const sent = addDoc(collection(db, 'comments'), { name, message, createdAt: serverTimestamp(), status: 'new' })
      if ((await Promise.race([sent, wait(10000)])) === 'slow') {
        // Firestore keeps the comment on this device and sends it itself, so sending again would post it twice.
        setBusy(false)
        form.reset()
        setStatus('The connection is slow. Your comment is saved and will be sent when you are back online. No need to send it again.')
        await sent
        return setStatus((current) => (current.startsWith('The connection') ? 'Thank you. Your comment was sent.' : current))
      }
      form.reset()
      setStatus('Thank you. Your comment was sent.')
    } catch (error) {
      console.warn('Could not send comment', error)
      setStatus('Your comment could not be sent. Please try again later.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <h1>Contact</h1>
      <SocialLinks />
      <h2>Leave a comment</h2>
      <p className="muted">Comments are private and only visible to the site admins.</p>
      <form onSubmit={send}>
        <fieldset disabled={busy || !db}>
          <label>
            Name
            <input name="name" maxLength={60} required />
          </label>
          <label>
            Message
            <textarea name="message" maxLength={1000} rows={5} required />
          </label>
          <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          <button type="submit" className="button"><Icon name="send" />Send</button>
        </fieldset>
      </form>
      <p role="status">{status}</p>
    </>
  )
}
