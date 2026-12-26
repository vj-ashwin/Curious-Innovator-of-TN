import { site } from '../content.js'

export default function SocialLinks() {
  return (
    <ul className="links">
      {site.links.map((link) => (
        <li key={link.url}>
          <a href={link.url} target="_blank" rel="noreferrer">{link.label}</a>
        </li>
      ))}
    </ul>
  )
}
