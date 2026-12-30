import { useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { addPhoto, removePhoto, replacePhoto, rotatePhoto, setCaption, swapPhotos, usePhotos } from '../../photos.js'

const accept = 'image/jpeg,image/png,image/webp,image/gif'

export default function Photos({ on }) {
  const [version, setVersion] = useState(0)
  const photos = usePhotos(on, version)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(action) {
    setBusy(true)
    setStatus('Saving…')
    try {
      await action()
      setStatus('Saved.')
    } catch (error) {
      setStatus(error.message)
    } finally {
      // Reload even after an error: some photos may already have been saved.
      setVersion((current) => current + 1)
      setBusy(false)
    }
  }

  async function choose(event) {
    const input = event.target
    await run(async () => {
      for (const file of input.files) {
        setStatus(`Saving ${file.name}…`)
        await addPhoto(on, file)
      }
    })
    input.value = ''
  }

  async function replace(photo, event) {
    const input = event.target
    const file = input.files[0]
    if (file) await run(() => replacePhoto(photo, file))
    input.value = ''
  }

  function saveCaption(photo, event) {
    event.preventDefault()
    const caption = new FormData(event.target).get('caption').trim()
    run(() => setCaption(photo, caption))
  }

  function remove(photo) {
    if (window.confirm('Remove this photo?')) run(() => removePhoto(photo))
  }

  return (
    <div>
      <div className="grid">
        {photos.map((photo, index) => (
          <fieldset key={photo.id} className="card" disabled={busy}>
            <img src={photo.data} alt={photo.caption || photo.alt} />
            <form onSubmit={(event) => saveCaption(photo, event)}>
              <label>Caption<input name="caption" maxLength={200} defaultValue={photo.caption} /></label>
              <button type="submit"><Icon name="save" />Save caption</button>
            </form>
            <div className="actions">
              <button type="button" disabled={index === 0} onClick={() => run(() => swapPhotos(photo, photos[index - 1]))}>
                <Icon name="left" />
                Move earlier
              </button>
              <button type="button" disabled={index === photos.length - 1} onClick={() => run(() => swapPhotos(photo, photos[index + 1]))}>
                <Icon name="right" />
                Move later
              </button>
              <button type="button" onClick={() => run(() => rotatePhoto(photo))}><Icon name="rotate" />Rotate</button>
              <button type="button" className="danger" onClick={() => remove(photo)}><Icon name="delete" />Remove</button>
            </div>
            <label>Replace photo<input type="file" accept={accept} onChange={(event) => replace(photo, event)} /></label>
          </fieldset>
        ))}
      </div>
      <label>
        Add photos
        <input type="file" accept={accept} multiple disabled={busy} onChange={choose} />
      </label>
      <p role="status">{status}</p>
    </div>
  )
}
