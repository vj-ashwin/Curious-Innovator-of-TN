// Reads a release file's details from GitHub, given the link copied from the release page.
export async function releaseAsset(link) {
  const match = link.match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/releases\/download\/([^/]+)\/([^/?#]+)$/)
  if (!match) {
    throw new Error('Paste the file link from a GitHub release: https://github.com/…/releases/download/…')
  }
  const [, owner, repo, tag, file] = match
  const name = decodeURIComponent(file)
  const platform = { apk: 'Android', exe: 'Windows' }[name.split('.').pop().toLowerCase()]
  if (!platform) throw new Error('The link must point to an .apk or .exe file.')

  const response = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/releases/tags/${encodeURIComponent(decodeURIComponent(tag))}`,
  )
  if (!response.ok) {
    throw new Error(
      response.status === 404
        ? 'GitHub has no public release at that link.'
        : `GitHub returned ${response.status}. Try again later.`,
    )
  }
  const asset = (await response.json()).assets.find((item) => item.name === name)
  if (!asset) throw new Error(`That release has no file called ${name}.`)

  return {
    platform,
    size:
      asset.size < 1024 ** 2
        ? `${Math.ceil(asset.size / 1024)} KB`
        : `${(asset.size / 1024 ** 2).toFixed(1)} MB`,
    checksum: asset.digest?.replace(/^sha256:/, '') ?? '',
    url: asset.browser_download_url,
  }
}
