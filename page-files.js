import { projects, site } from './src/content.js'
import { origin, pageInfo, publicPages } from './src/page-info.js'

const MARKER = '<!-- page info -->'
const escape = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

function tags(path) {
  const { title, description, url, indexed } = pageInfo(path, site, projects)
  const lines = [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}" />`,
    `<meta name="robots" content="${indexed ? 'index, follow' : 'noindex'}" />`,
  ]
  if (indexed) {
    lines.push(
      `<link rel="canonical" href="${url}" />`,
      '<meta property="og:type" content="website" />',
      `<meta property="og:site_name" content="${escape(site.name)}" />`,
      `<meta property="og:title" content="${escape(title)}" />`,
      `<meta property="og:description" content="${escape(description)}" />`,
      `<meta property="og:url" content="${url}" />`,
      `<meta property="og:image" content="${origin}/share.jpg" />`,
      '<meta property="og:image:width" content="1200" />',
      '<meta property="og:image:height" content="630" />',
      '<meta name="twitter:card" content="summary_large_image" />',
    )
  }
  return lines.join('\n    ')
}

// Sites that preview shared links do not run scripts, so each page gets its own HTML file.
export default function pageFiles() {
  let building = false
  return {
    name: 'page-files',
    enforce: 'post',
    configResolved(config) {
      building = config.command === 'build'
    },
    transformIndexHtml: (html) => (building ? html : html.replace(MARKER, () => tags('/'))),
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const index = bundle['index.html']
        const template = String(index.source)
        if (!template.includes(MARKER)) this.error(`index.html needs ${MARKER}`)
        const emit = (fileName, source) => this.emitFile({ type: 'asset', fileName, source })
        const paths = Object.keys(publicPages(site, projects))

        index.source = template.replace(MARKER, () => tags('/'))
        for (const path of [...paths.slice(1), '/admin']) {
          emit(`${path.slice(1)}/index.html`, template.replace(MARKER, () => tags(path)))
        }
        emit('404.html', template.replace(MARKER, () => tags('/404')))
        emit(
          'sitemap.xml',
          `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => `  <url><loc>${origin}${path}</loc></url>`).join('\n')}
</urlset>
`,
        )
        // Admin pages are not blocked here: Google has to open them to see that they are "noindex".
        emit('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`)
      },
    },
  }
}
