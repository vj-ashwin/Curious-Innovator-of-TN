import { addDoc, collection, serverTimestamp } from 'firebase/firestore'
import { useState } from 'react'
import SocialLinks from '../components/SocialLinks.jsx'
import { db } from '../firebase.js'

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

    setBusy(true)
    setStatus('Sending…')
    try {
      await addDoc(collection(db, 'comments'), { name, message, createdAt: serverTimestamp(), status: 'new' })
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
      <h1>Contact us</h1>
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
          <button type="submit" className="button">Send</button>
        </fieldset>
      </form>
      <p role="status">{status}</p>
    </>
  )
}
