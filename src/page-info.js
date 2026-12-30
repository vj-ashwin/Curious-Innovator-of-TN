// Titles and descriptions for search engines and shared links.
// The build uses the built-in text; in the browser they follow what admins have saved.
export const origin = 'https://curious-innovator-of-tn.vercel.app'

const adminTitles = {
  '/admin': 'Admin',
  '/admin/content': 'Content',
  '/admin/apps': 'Apps',
  '/admin/inbox': 'Inbox',
  '/admin/notes': 'Notes',
  '/admin/codes': 'Codes',
  '/admin/todos': 'To-dos',
  '/admin/calendar': 'Calendar',
  '/admin/signins': 'Sign-ins',
  '/admin/access': 'Access',
}

// Search results cut off longer descriptions.
function shorten(text, length = 160) {
  const line = text.replace(/\s+/g, ' ').trim()
  return line.length <= length ? line : `${line.slice(0, length - 1).replace(/\s+\S*$/, '')}…`
}

export function publicPages(site, projects) {
  return {
    '/': { title: site.name, description: site.tagline },
    '/home': { title: `Home | ${site.name}`, description: site.summary },
    '/projects': {
      title: `Projects | ${site.name}`,
      description: `Projects by ${site.name}: ${projects.map((project) => project.title).join(', ')}.`,
    },
    '/downloads': { title: `Downloads | ${site.name}`, description: `Android and Windows apps to download from ${site.name}.` },
    '/about': { title: `About | ${site.name}`, description: site.about[0] ?? site.tagline },
    '/contact': { title: `Contact | ${site.name}`, description: `Send a message to ${site.name}, or find the social links.` },
  }
}

export function pageInfo(pathname, site, projects) {
  const path = pathname.replace(/\/+$/, '') || '/'
  const page = publicPages(site, projects)[path]
  if (page) return { title: page.title, description: shorten(page.description), url: origin + path, indexed: true }
  const title = adminTitles[path] ?? (path.startsWith('/admin/') ? 'Admin' : 'Page not found')
  return { title: `${title} | ${site.name}`, description: '', url: origin + path, indexed: false }
}
