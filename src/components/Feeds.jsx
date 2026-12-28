import { useEffect, useState } from 'react'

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
      <h2>Latest repositories</h2>
      <div className="grid">
        {result.repos.map((repo) => (
          <a key={repo.id} href={repo.html_url} target="_blank" rel="noreferrer" className="card">
            <strong>{repo.name}</strong>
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

export function YouTubeFeed({ channel }) {
  if (!/^UC[\w-]{22}$/.test(channel ?? '')) return null

  return (
    <>
      <h2>Latest videos</h2>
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
