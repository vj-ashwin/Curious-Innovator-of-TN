import { addDoc, collection, deleteDoc, doc, getDocs, query, where, writeBatch } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { db } from './firebase.js'

// Firestore rules refuse anything from 400,000 characters up.
const MAX_LENGTH = 390000
const loaded = new Map()

const photosOn = (on) => query(collection(db, 'photos'), where('on', '==', on))

async function load(on) {
  const result = await getDocs(photosOn(on))
  return result.docs
    .map((item) => ({ ...item.data(), id: item.id }))
    .sort((a, b) => a.createdAt - b.createdAt)
}

// Photos are fetched only on the page that shows them, then kept until they change.
function cached(on) {
  if (!loaded.has(on)) {
    loaded.set(
      on,
      load(on).catch((error) => {
        loaded.delete(on)
        throw error
      }),
    )
  }
  return loaded.get(on)
}

export function usePhotos(on, version = 0) {
  const [photos, setPhotos] = useState([])

  useEffect(() => {
    if (!db) return
    let current = true
    cached(on)
      .then((result) => current && setPhotos(result))
      .catch((error) => console.warn('Could not load photos', error))
    return () => {
      current = false
    }
  }, [on, version])

  return photos
}

async function shrink(file) {
  const image = await createImageBitmap(file).catch(() => {
    throw new Error(`${file.name} is not an image this browser can read.`)
  })

  for (let side = 1280; side >= 320; side = Math.round(side * 0.75)) {
    const scale = Math.min(1, side / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.width * scale)
    canvas.height = Math.round(image.height * scale)
    const context = canvas.getContext('2d')
    // JPEG has no transparency, so clear areas would otherwise turn black.
    context.fillStyle = 'white'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const data = canvas.toDataURL('image/jpeg', 0.82)
    if (data.length < MAX_LENGTH) return data
  }
  throw new Error(`${file.name} could not be made small enough.`)
}

export async function addPhoto(on, file) {
  const data = await shrink(file)
  await addDoc(collection(db, 'photos'), {
    on,
    data,
    alt: file.name.replace(/\.[^.]+$/, ''),
    createdAt: Date.now(),
  })
  loaded.delete(on)
}

export async function removePhoto(photo) {
  await deleteDoc(doc(db, 'photos', photo.id))
  loaded.delete(photo.on)
}

export async function deletePhotos(on) {
  const result = await getDocs(photosOn(on))
  const batch = writeBatch(db)
  result.docs.forEach((item) => batch.delete(item.ref))
  await batch.commit()
  loaded.delete(on)
}
