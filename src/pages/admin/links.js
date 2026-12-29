import { videoId } from '../../youtube.js'

export function textToVideos(text) {
  const links = text.split('\n').map((line) => line.trim()).filter(Boolean)
  const wrong = links.find((link) => !videoId(link))
  if (wrong) throw new Error(`This is not a YouTube video link: ${wrong}`)
  if (links.length > 4) throw new Error('Choose up to 4 videos.')
  return links
}

// Links are edited as one "Label | https://address" per line.
export const linksToText = (links) => links.map((link) => `${link.label} | ${link.url}`).join('\n')

export function textToLinks(text) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, ...rest] = line.split('|')
      const url = rest.join('|').trim()
      if (!label.trim() || !/^https?:\/\//i.test(url)) {
        throw new Error(`Write links as "Label | https://address". Check this line: ${line}`)
      }
      return { label: label.trim(), url }
    })
}
