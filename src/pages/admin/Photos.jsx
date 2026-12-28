import { useState } from 'react'
import { addPhoto, removePhoto, usePhotos } from '../../photos.js'

export default function Photos({ on }) {
  const [version, setVersion] = useState(0)
  const photos = usePhotos(on, version)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(action) {
    setBusy(true)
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

  function remove(photo) {
    if (window.confirm('Remove this photo?')) run(() => removePhoto(photo))
  }

  return (
    <div>
      <div className="grid">
        {photos.map((photo) => (
          <figure key={photo.id}>
            <img src={photo.data} alt={photo.alt} />
            <button type="button" disabled={busy} onClick={() => remove(photo)}>Remove</button>
          </figure>
        ))}
      </div>
      <label>
        Add photos
        <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple disabled={busy} onChange={choose} />
      </label>
      <p role="status">{status}</p>
    </div>
  )
}
