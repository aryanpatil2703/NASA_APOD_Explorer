import React, { useEffect, useState } from 'react'
import { fetchApod } from '../services/api'

export default function Placeholder() {
  const [apod, setApod] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let mounted = true
    fetchApod()
      .then((data) => {
        if (!mounted) return
        setApod(data)
      })
      .catch((err) => {
        if (!mounted) return
        setError(err.message || 'Failed to load')
      })
      .finally(() => mounted && setLoading(false))

    return () => { mounted = false }
  }, [])

  if (loading) return <div>Loading today's APOD…</div>
  if (error) return <div>Error: {error}</div>
  if (!apod) return <div>No data</div>

  return (
    <div>
      <h2>{apod.title} <small>({apod.date})</small></h2>
      {apod.media_type === 'image' ? (
        <img src={apod.url} alt={apod.title} style={{ maxWidth: '100%', height: 'auto' }} />
      ) : (
        <iframe title={apod.title} src={apod.url} style={{ width: '100%', height: '480px' }} frameBorder="0" allowFullScreen></iframe>
      )}
      <p>{apod.explanation}</p>
      {apod.copyright && <p>© {apod.copyright}</p>}
    </div>
  )
}
