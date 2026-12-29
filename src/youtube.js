const key = import.meta.env.VITE_YOUTUBE_API_KEY
const DAY = 24 * 60 * 60 * 1000
const COUNT = 4
const PAGES = 10

export function videoId(link) {
  return link.match(/^https:\/\/(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})(?![\w-])/)?.[1]
}

async function get(path, parameters) {
  const response = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams({ ...parameters, key })}`)
  if (!response.ok) throw new Error(`YouTube returned ${response.status}`)
  return response.json()
}

// Listing and counting costs 2 units per 50 videos; YouTube's own search would cost 100 each time.
async function fetchVideos(channel, pinned) {
  const ids = new Set(pinned)
  let pageToken = ''
  for (let page = 0; channel && page < PAGES; page += 1) {
    const result = await get('playlistItems', {
      part: 'contentDetails',
      // A channel's uploads playlist has the channel ID with UU in place of UC.
      playlistId: `UU${channel.slice(2)}`,
      maxResults: 50,
      pageToken,
      fields: 'nextPageToken,items/contentDetails/videoId',
    })
    result.items.forEach((item) => ids.add(item.contentDetails.videoId))
    pageToken = result.nextPageToken
    if (!pageToken) break
  }

  const all = [...ids]
  const groups = []
  for (let start = 0; start < all.length; start += 50) groups.push(all.slice(start, start + 50))
  const results = await Promise.all(
    groups.map((group) =>
      get('videos', { part: 'snippet,statistics', id: group.join(','), fields: 'items(id,snippet/title,statistics/viewCount)' }),
    ),
  )
  const rank = (id) => (pinned.includes(id) ? pinned.indexOf(id) : pinned.length)
  return results
    .flatMap((result) => result.items)
    .map((item) => ({ id: item.id, title: item.snippet.title, views: Number(item.statistics?.viewCount ?? 0) }))
    .sort((a, b) => rank(a.id) - rank(b.id) || b.views - a.views)
    .slice(0, COUNT)
}

// The answer is kept for a day, so repeat visits do not use up the free daily quota.
export async function loadVideos(channel, pinned) {
  if (!key) return null
  const name = 'youtube-videos'
  const source = [channel, ...pinned].join()
  try {
    const saved = JSON.parse(localStorage.getItem(name))
    if (saved?.source === source && Date.now() - saved.time < DAY) return saved.videos
  } catch {
    // An unreadable copy is simply replaced.
  }
  const videos = await fetchVideos(channel, pinned)
  try {
    localStorage.setItem(name, JSON.stringify({ source, time: Date.now(), videos }))
  } catch {
    // Storage can be full or blocked; the videos still show.
  }
  return videos
}
