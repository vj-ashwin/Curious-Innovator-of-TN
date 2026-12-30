import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'
import { loadVideos, videoId } from '../youtube.js'

const loaded = new Map()

// GitHub allows 60 requests an hour without a key, so each user is fetched once per visit.
function repositories(user) {
  if (!loaded.has(user)) {
    loaded.set(
      user,
      fetch(`https://api.github.com/users/${encodeURIComponent(user)}/repos?sort=pushed&per_page=30`).then(
        async (response) => {
          if (!response.ok) throw new Error(`GitHub returned ${response.status}`)
          return (await response.json()).filter((repo) => !repo.fork).slice(0, 6)
        },
      ),
    )
    loaded.get(user).catch(() => loaded.delete(user))
  }
  return loaded.get(user)
}

export function GitHubFeed({ user }) {
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!user) return
    let current = true
    repositories(user)
      .then((repos) => current && setResult({ user, repos }))
      // The feed is an extra, so it is simply left out when GitHub cannot be reached.
      .catch((error) => console.warn('Could not load repositories', error))
    return () => {
      current = false
    }
  }, [user])

  if (!user || result?.user !== user || result.repos.length === 0) return null

  return (
    <>
      <h2><Icon name="github" />Latest repositories</h2>
      <div className="grid">
        {result.repos.map((repo) => (
          <a key={repo.id} href={repo.html_url} target="_blank" rel="noreferrer" className="card">
            <strong><Icon name="github" />{repo.name}</strong>
            {repo.description && <p>{repo.description}</p>}
            <p className="muted">
              {[repo.language, `Updated ${new Date(repo.pushed_at).toLocaleDateString()}`].filter(Boolean).join(' · ')}
            </p>
          </a>
        ))}
      </div>
    </>
  )
}

function VideoCards({ videos }) {
  return (
    <>
      <h2><Icon name="youtube" />Popular videos</h2>
      <div className="grid videos">
        {videos.map((video) => (
          <a key={video.id} href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noreferrer" className="card">
            <img src={`https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`} alt="" width="320" height="180" loading="lazy" />
            <strong>{video.title ?? 'Watch on YouTube'}</strong>
          </a>
        ))}
      </div>
    </>
  )
}

export function YouTubeFeed({ channel: channelId, links }) {
  const channel = /^UC[\w-]{22}$/.test(channelId ?? '') ? channelId : ''
  const pinned = links.map(videoId).filter(Boolean).slice(0, 4).join()
  const [result, setResult] = useState(null)
  const source = `${channel} ${pinned}`

  useEffect(() => {
    if (!channel && !pinned) return
    let current = true
    loadVideos(channel, pinned ? pinned.split(',') : [])
      .catch((error) => console.warn('Could not load videos', error))
      .then((videos) => current && setResult({ source: `${channel} ${pinned}`, videos }))
    return () => {
      current = false
    }
  }, [channel, pinned])

  if ((!channel && !pinned) || result?.source !== source) return null
  if (result.videos?.length > 0) return <VideoCards videos={result.videos} />
  // Without an answer from YouTube, show what can be shown without a key.
  if (pinned) return <VideoCards videos={pinned.split(',').map((id) => ({ id }))} />

  return (
    <>
      <h2><Icon name="youtube" />Latest videos</h2>
      {/* A channel's uploads playlist has the channel ID with UU in place of UC. */}
      <iframe
        className="video"
        src={`https://www.youtube-nocookie.com/embed/videoseries?list=UU${channel.slice(2)}`}
        title="Latest YouTube videos"
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        allow="encrypted-media; picture-in-picture; fullscreen"
      />
    </>
  )
}
