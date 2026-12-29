import { addDoc, collection, deleteDoc, doc, getDocs, query, updateDoc, where, writeBatch } from 'firebase/firestore'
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

// Like usePhotos, but with a built-in image for when admins have not added any.
// The database can be slow to answer, so the built-in image does not wait for it for long.
export function useImages(on, fallback, refresh) {
  const [images, setImages] = useState(null)

  useEffect(() => {
    let current = true
    const timer = setTimeout(() => setImages((shown) => shown ?? [fallback]), 2000)
    const photos = db ? cached(on) : Promise.resolve([])
    photos
      .catch((error) => {
        console.warn('Could not load photos', error)
        return []
      })
      .then((result) => current && setImages(result.length > 0 ? result.map((photo) => photo.data) : [fallback]))
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [on, fallback, refresh])

  return images
}

async function shrink(blob, { name = 'The photo', rotate = false } = {}) {
  const image = await createImageBitmap(blob).catch(() => {
    throw new Error(`${name} is not an image this browser can read.`)
  })
  const width = rotate ? image.height : image.width
  const height = rotate ? image.width : image.height

  for (let side = 1280; side >= 320; side = Math.round(side * 0.75)) {
    const scale = Math.min(1, side / Math.max(width, height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    const context = canvas.getContext('2d')
    // JPEG has no transparency, so clear areas would otherwise turn black.
    context.fillStyle = 'white'
    context.fillRect(0, 0, canvas.width, canvas.height)
    if (rotate) {
      context.translate(canvas.width, 0)
      context.rotate(Math.PI / 2)
    }
    context.drawImage(image, 0, 0, image.width * scale, image.height * scale)
    const data = canvas.toDataURL('image/jpeg', 0.82)
    if (data.length < MAX_LENGTH) return data
  }
  throw new Error(`${name} could not be made small enough.`)
}

const defaultAlt = (file) => file.name.replace(/\.[^.]+$/, '')

export async function addPhoto(on, file) {
  const data = await shrink(file, { name: file.name })
  await addDoc(collection(db, 'photos'), { on, data, alt: defaultAlt(file), createdAt: Date.now() })
  loaded.delete(on)
}

async function change(photo, changes) {
  await updateDoc(doc(db, 'photos', photo.id), changes)
  loaded.delete(photo.on)
}

export const setCaption = (photo, caption) => change(photo, { caption })

export async function replacePhoto(photo, file) {
  await change(photo, { data: await shrink(file, { name: file.name }), alt: defaultAlt(file) })
}

export async function rotatePhoto(photo) {
  const blob = await (await fetch(photo.data)).blob()
  await change(photo, { data: await shrink(blob, { rotate: true }) })
}

// Photos are shown in createdAt order, so swapping the two values swaps their places.
export async function swapPhotos(first, second) {
  const batch = writeBatch(db)
  batch.update(doc(db, 'photos', first.id), { createdAt: second.createdAt })
  batch.update(doc(db, 'photos', second.id), { createdAt: first.createdAt })
  await batch.commit()
  loaded.delete(first.on)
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
