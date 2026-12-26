import SocialLinks from '../components/SocialLinks.jsx'

export default function Contact() {
  return (
    <>
      <h1>Contact us</h1>
      <SocialLinks />
      <h2>Leave a comment</h2>
      <p className="muted">Comments are not open yet.</p>
      <form>
        <fieldset disabled>
          <label>
            Name
            <input name="name" maxLength={60} />
          </label>
          <label>
            Message
            <textarea name="message" maxLength={1000} rows={5} />
          </label>
          <button type="submit" className="button">Send</button>
        </fieldset>
      </form>
    </>
  )
}
