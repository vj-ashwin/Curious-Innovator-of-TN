import Icon, { siteIcon } from './Icon.jsx'
import { useContent } from '../content-context.jsx'

export default function SocialLinks() {
  const { site } = useContent()
  return (
    <ul className="links">
      {site.links.map((link) => (
        <li key={link.url}>
          <a href={link.url} target="_blank" rel="noreferrer" className="pill"><Icon name={siteIcon(link.url)} />{link.label}</a>
        </li>
      ))}
    </ul>
  )
}
