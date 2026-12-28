export default function Gallery({ photos }) {
  return photos.map((photo) => (
    <figure key={photo.id}>
      <img src={photo.data} alt={photo.caption || photo.alt} loading="lazy" />
      {photo.caption && <figcaption className="muted">{photo.caption}</figcaption>}
    </figure>
  ))
}
