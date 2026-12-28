// Browsers refuse to open data: links in a new tab, so the images are not wrapped in links.
export default function Gallery({ photos }) {
  return photos.map((photo) => <img key={photo.id} src={photo.data} alt={photo.alt} loading="lazy" />)
}
