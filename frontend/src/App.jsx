import React, { useEffect, useState } from 'react'
import { apiGet } from './services/api'

export default function App() {
  const [view, setView] = useState('today')
  const [apod, setApod] = useState(null)
  const [gallery, setGallery] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [retryAfter, setRetryAfter] = useState(null)
  const [selected, setSelected] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [date, setDate] = useState('')

  useEffect(() => {
    loadToday()
    loadGallery(12)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function loadToday() {
    setLoading(true); setError(null)
    try {
      const data = await apiGet('/api/apod')
      setApod(data)
    } catch (e) { setError(e.message); setRetryAfter(e.retryAfter || null) } finally { setLoading(false) }
  }

  function retryLast() {
    setError(null)
    setRetryAfter(null)
    if (view === 'date' && date) {
      fetchByDate(date)
      return
    }
    if (view === 'gallery') {
      loadGallery(12)
      return
    }
    loadToday()
  }

  async function loadGallery(count = 8) {
    // Prefer server-provided recent endpoint, but fall back to fetching
    // the last `count` days individually if /recent is missing (404)
    try {
      const list = await apiGet(`/api/apod/recent?count=${count}`)
      setGallery(Array.isArray(list) ? list : [])
      return
    } catch (e) {
      console.warn('/recent failed, falling back to per-day fetch', e)
      setError(e.message)
      setRetryAfter(e.retryAfter || null)
    }

    // Fallback: fetch APODs for the last `count` days (including today)
    try {
      const items = []
      const today = new Date()
      for (let i = 0; i < count; i++) {
        const d = new Date(today)
        d.setDate(today.getDate() - i)
        const yyyy = d.getFullYear()
        const mm = String(d.getMonth() + 1).padStart(2, '0')
        const dd = String(d.getDate()).padStart(2, '0')
        const ds = `${yyyy}-${mm}-${dd}`
        try {
          const data = await apiGet(`/api/apod?date=${ds}`)
          if (data) items.push(data)
        } catch (err) {
          // skip days that are not available
          console.debug(`no apod for ${ds}:`, err.message || err)
        }
      }
      setGallery(items)
    } catch (err) {
      console.warn('fallback gallery fetch failed', err)
      setError(err.message)
      setRetryAfter(err.retryAfter || null)
      if (apod) setGallery([apod])
    }
  }

  async function fetchByDate(d) {
    if (!d) {
      setError('Please select a date')
      return
    }

    // validate format YYYY-MM-DD
    const isoRe = /^\d{4}-\d{2}-\d{2}$/
    if (!isoRe.test(d)) {
      setError('Enter a valid date in YYYY-MM-DD format')
      return
    }

    // check real date
    const parts = d.split('-').map((p) => parseInt(p, 10))
    const dd = parts[2], mm = parts[1] - 1, yyyy = parts[0]
    const dateObj = new Date(yyyy, mm, dd)
    if (isNaN(dateObj.getTime()) || dateObj.getFullYear() !== yyyy || dateObj.getMonth() !== mm || dateObj.getDate() !== dd) {
      setError('Enter a valid calendar date')
      return
    }

    const minDate = new Date('1995-06-16')
    const today = new Date()
    // zero time for comparison
    dateObj.setHours(0,0,0,0); today.setHours(0,0,0,0); minDate.setHours(0,0,0,0)
    if (dateObj < minDate || dateObj > today) {
      setError('Date must be between 1995-06-16 and today')
      return
    }

    setLoading(true); setError(null)
    try {
      const data = await apiGet(`/api/apod?date=${d}`)
      setSelected(data)
      setView('date')
    } catch (e) { setError(e.message); setRetryAfter(e.retryAfter || null) } finally { setLoading(false) }
  }

  const todayStr = new Date().toISOString().slice(0,10)

  function formatRetryAfter(h) {
    if (!h) return null
    const secs = parseInt(h, 10)
    if (!isNaN(secs)) return `${secs} seconds`
    const t = Date.parse(h)
    if (!isNaN(t)) {
      const delta = Math.ceil((t - Date.now()) / 1000)
      return delta > 0 ? `${delta} seconds` : 'retry available'
    }
    return h
  }

  return (
    <div className="app-root">
      <div className="container">
        <header className="header">
          <div>
            <h1 className="title">NASA APOD Explorer</h1>
            <p className="subtitle">Discover Astronomy Picture of the Day — beautiful images and explanations.</p>
          </div>

          <nav className="nav">
            <button className={`nav-btn ${view==='today'?'active':''}`} onClick={() => { setView('today'); setSelected(null) }}>Today</button>
            <button className={`nav-btn ${view==='gallery'?'active':''}`} onClick={() => setView('gallery')}>Gallery</button>
            <button className={`nav-btn ${view==='date'?'active':''}`} onClick={() => setView('date')}>By Date</button>
          </nav>
        </header>

        <main>
          {view === 'today' && (
            <section>
              <h2 className="section-title">Today's APOD</h2>
              {loading && <div className="muted">Loading...</div>}
              {error && (
                <div className="error">
                  <div>{error}</div>
                  {retryAfter && <div className="muted">Retry after: {formatRetryAfter(retryAfter)}</div>}
                  <div style={{ marginTop: 8 }}>
                    <button className="btn" onClick={retryLast}>Retry</button>
                  </div>
                </div>
              )}
                  {apod && <ApodCard apod={apod} onOpen={(a) => { setSelected(a); setShowModal(true) }} />}
            </section>
          )}

          {view === 'gallery' && (
            <section>
              <h2 className="section-title">Recent APODs</h2>
              <div className="grid gallery">
                {gallery.length === 0 && <div className="muted">No items available</div>}
                {gallery.map(item => (
                  <div key={item.date} className="card small" onClick={() => { setSelected(item); setShowModal(true) }}>
                    {item.media_type === 'image' ? (
                      <img src={item.url} alt={item.title} className="card-img" />
                    ) : (
                      <div className="card-img video">Video</div>
                    )}
                    <div className="card-body">
                      <h3 className="card-title">{item.title}</h3>
                      <p className="card-date">{item.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {view === 'date' && (
            <section>
              <h2 className="section-title">Pick a date</h2>
              <div className="date-row">
                <input type="date" min="1995-06-16" max={todayStr} value={date} onChange={(e) => setDate(e.target.value)} />
                <button className="btn primary" onClick={() => fetchByDate(date)}>Fetch</button>
              </div>
              {loading && <div className="muted">Loading...</div>}
              {error && (
                <div className="error">
                    <div>{error}</div>
                    {retryAfter && <div className="muted">Retry after: {formatRetryAfter(retryAfter)}</div>}
                  <div style={{ marginTop: 8 }}>
                    <button className="btn" onClick={retryLast}>Retry</button>
                  </div>
                </div>
              )}
              {selected && <ApodCard apod={selected} onOpen={(a) => { setSelected(a); setShowModal(true) }} />}
            </section>
          )}
        </main>

        <footer className="footer">Data from NASA APOD API</footer>
      </div>

      {selected && showModal && <ApodModal apod={selected} onClose={() => setShowModal(false)} />}
    </div>
  )
}

function ApodCard({ apod, onOpen }) {
  return (
    <article className="card large">
      <div className="media">
        {apod.media_type === 'image' ? (
          <img src={apod.url} alt={apod.title} className="hero" />
        ) : (
          <div className="hero video">Video</div>
        )}
      </div>
      <div className="card-body">
        <h3 className="card-title">{apod.title}</h3>
        <p className="card-date">{apod.date}</p>
        <p className="explanation">{apod.explanation}</p>
        <div className="actions">
          <button onClick={() => onOpen(apod)} className="btn primary">View</button>
          {apod.hdurl && (<a className="btn" href={apod.hdurl} target="_blank" rel="noreferrer">HD</a>)}
        </div>
      </div>
    </article>
  )
}

function ApodModal({ apod, onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2>{apod.title}</h2>
            <p className="card-date">{apod.date}</p>
          </div>
          <button className="btn close" onClick={onClose}>Close</button>
        </div>
        <div className="modal-body">
          {apod.media_type === 'image' ? (
            <img src={apod.hdurl || apod.url} alt={apod.title} className="modal-img" />
          ) : (
            <iframe src={apod.url} title={apod.title} className="modal-iframe" />
          )}
          <div className="modal-explanation">
            <p>{apod.explanation}</p>
            {apod.copyright && <p className="muted">© {apod.copyright}</p>}
          </div>
        </div>
      </div>
    </div>
  )
}
