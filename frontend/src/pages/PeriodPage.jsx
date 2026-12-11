import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, CircleHelp, FolderClosed, FolderOpen, LockKeyhole, MoreHorizontal, Pencil, Sparkles, Trash2, X } from 'lucide-react'
import api from '../services/api'
import SectionTitle from '../components/PageHeading'

// Converts an API date into a local date without shifting its calendar day.
function dateFromApi(value) {
  return value ? new Date(`${value.slice(0, 10)}T00:00:00`) : null
}

// Formats a date as YYYY-MM-DD for calendar and API comparisons.
function dateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// Formats a saved date for display in the journal.
function formatDate(value, options = { month: 'long', day: 'numeric', year: 'numeric' }) {
  return dateFromApi(value)?.toLocaleDateString('en', options) || ''
}

// Calculates the recorded period length when both dates are available.
function periodDuration(entry) {
  if (!entry.endDate) return 'Duration not recorded'
  const startDate = dateFromApi(entry.startDate)
  const endDate = dateFromApi(entry.endDate)
  return `${Math.round((endDate - startDate) / 86400000) + 1} days`
}

// Manages the cycle calendar, saved period dates, and private cycle notes.
function PeriodPage({ preview, announce, requestConfirm }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1))
  const [selected, setSelected] = useState(() => dateKey(new Date()))
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(!preview)
  const [entries, setEntries] = useState([])
  const [stats, setStats] = useState(null)
  const [showAllEntries, setShowAllEntries] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [noteCycleId, setNoteCycleId] = useState('')
  const [noteDate, setNoteDate] = useState(() => dateKey(new Date()))
  const [noteText, setNoteText] = useState('')
  const [editingNote, setEditingNote] = useState(null)
  const [notesOpen, setNotesOpen] = useState(false)
  const announceRef = useRef(announce)
  // Keeps the latest notification callback available to async data loading.
  useEffect(() => { announceRef.current = announce }, [announce])

  const loadEntries = useCallback(async () => {
    if (preview) return
    setLoading(true)
    try {
      const { data } = await api.get('/api/periods')
      setEntries(Array.isArray(data) ? data : data.entries || [])
      setStats(data.stats || null)
    } catch (error) {
      announceRef.current(error.response?.data?.message || 'Your cycle journal could not be loaded. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [preview])

  // Loads the user's saved cycle history when the journal opens.
  useEffect(() => {
    if (preview) return undefined
    let active = true
    api.get('/api/periods').then(({ data }) => {
      if (!active) return
      setEntries(Array.isArray(data) ? data : data.entries || [])
      setStats(data.stats || null)
    }).catch((error) => {
      if (active) announceRef.current(error.response?.data?.message || 'Your cycle journal could not be loaded. Please try again.')
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [preview])

  const firstWeekday = new Date(month.getFullYear(), month.getMonth(), 1).getDay()
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const recordedDays = useMemo(() => new Set(entries.flatMap((entry) => {
    const firstDay = dateFromApi(entry.startDate)
    const lastDay = dateFromApi(entry.endDate || entry.startDate)
    const days = []
    for (const date = new Date(firstDay); date <= lastDay; date.setDate(date.getDate() + 1)) {
      if (date.getMonth() === month.getMonth() && date.getFullYear() === month.getFullYear()) days.push(date.getDate())
    }
    return days
  })), [entries, month])
  const predictedDay = stats?.estimatedNextPeriod ? dateFromApi(stats.estimatedNextPeriod) : null
  const predictionInMonth = predictedDay?.getMonth() === month.getMonth() && predictedDay?.getFullYear() === month.getFullYear()
  const todayKey = dateKey(new Date())

  // Selects a day in the calendar for viewing or entering a period.
  function chooseDate(day) {
    const chosen = new Date(month.getFullYear(), month.getMonth(), day)
    setSelected(dateKey(chosen))
    setNoteDate(dateKey(chosen))
  }

  // Copies a saved period into the form so the user can change its dates.
  function beginEdit(entry) {
    setEditingId(entry._id)
    setStart(entry.startDate)
    setEnd(entry.endDate || '')
  }

  // Clears the period form and exits edit mode.
  function resetPeriodForm() {
    setEditingId(null)
    setStart('')
    setEnd('')
  }

  // Creates or updates period dates in MongoDB through the API.
  async function save() {
    if (!start) return announce('Choose a period start date first.')
    if (end && end < start) return announce('The end date cannot be before the start date.')
    if (preview) return announce('Preview dates are not saved. Sign in to keep a period entry.')
    setBusy(true)
    try {
      if (editingId) await api.patch(`/api/periods/${editingId}`, { startDate: start, endDate: end || null })
      else await api.post('/api/periods', { startDate: start, endDate: end || null })
      await loadEntries()
      announce(editingId ? 'Your period dates have been updated.' : 'Your period dates have been saved.')
      resetPeriodForm()
    } catch (error) {
      announce(error.response?.data?.message || 'Your period dates could not be saved. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  // Confirms before removing a saved period entry.
  function removeEntry(entry) {
    requestConfirm({
      title: 'Remove this period entry?',
      message: `The entry starting ${formatDate(entry.startDate)} will be permanently deleted.`,
      confirmText: 'Delete entry',
    }, async () => {
      try {
        await api.delete(`/api/periods/${entry._id}`)
        if (editingId === entry._id) resetPeriodForm()
        if (noteCycleId === entry._id) setNoteCycleId('')
        if (editingNote?.cycleId === entry._id) { setEditingNote(null); setNoteText('') }
        await loadEntries()
        announce('Period entry deleted.')
      } catch (error) {
        announce(error.response?.data?.message || 'This period entry could not be deleted.')
      }
    })
  }

  // Saves a new private note or updates the note being edited.
  async function saveNote(event) {
    event.preventDefault()
    const cycleId = noteCycleId || entries[0]?._id
    if (!cycleId) return announce('Record a period first to attach a note to that cycle.')
    if (!noteDate || !noteText.trim()) return announce('Choose a date and write a note first.')
    if (preview) return announce('Preview notes are not saved. Sign in to keep a private note.')
    setBusy(true)
    const path = editingNote
      ? `/api/periods/${editingNote.cycleId}/notes/${editingNote.note._id}`
      : `/api/periods/${cycleId}/notes`
    try {
      await (editingNote
        ? api.patch(path, { date: noteDate, text: noteText.trim() })
        : api.post(path, { date: noteDate, text: noteText.trim() }))
      await loadEntries()
      setNoteText('')
      setEditingNote(null)
      announce(editingNote ? 'Your cycle note has been updated.' : 'Your private cycle note has been saved.')
    } catch (error) {
      announce(error.response?.data?.message || 'Your note could not be saved. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  // Loads an existing cycle note into the editor.
  function beginEditNote(entry, note) {
    setEditingNote({ cycleId: entry._id, note })
    setNoteCycleId(entry._id)
    setNoteDate(note.date)
    setNoteText(note.text)
  }

  // Confirms before deleting a private cycle note.
  function removeNote(entry, note) {
    requestConfirm({
      title: 'Let this note go?',
      message: 'This private cycle note will be permanently deleted from your journal.',
      confirmText: 'Delete note',
    }, async () => {
      try {
        await api.delete(`/api/periods/${entry._id}/notes/${note._id}`)
        await loadEntries()
        if (editingNote?.note._id === note._id) { setEditingNote(null); setNoteText('') }
        announce('Cycle note deleted.')
      } catch (error) {
        announce(error.response?.data?.message || 'This note could not be deleted.')
      }
    })
  }

  const allNotes = entries.flatMap((entry) => (entry.notes || []).map((note) => ({ entry, note })))

  return (
    <div>
      <SectionTitle eyebrow="CYCLE JOURNAL" title="Your cycle, your way" text="A gentle place to record dates and notice your own patterns." action={<span className="data-label"><i />PRIVATE JOURNAL</span>} />
      {preview && <div className="info-banner"><Sparkles size={16} /> You’re exploring a sample calendar. Dates you select here are not saved.</div>}
      <div className="period-layout">
        <div className="card calendar-card">
          <div className="calendar-head"><div><span className="eyebrow"><span />YOUR CALENDAR</span><h2>{month.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</h2></div><div className="calendar-arrows"><button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Previous month"><ChevronLeft /></button><button onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} aria-label="Next month"><ChevronRight /></button></div></div>
          {loading ? <div className="journal-loading" role="status">Loading your private journal…</div> : <div className="calendar-grid">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => <div className="weekday" key={`${day}${index}`}>{day}</div>)}
            {Array.from({ length: firstWeekday }, (_, index) => <div key={`blank-${index}`} />)}
            {Array.from({ length: daysInMonth }, (_, index) => {
              const day = index + 1
              const key = dateKey(new Date(month.getFullYear(), month.getMonth(), day))
              const isPredicted = predictionInMonth && day === predictedDay.getDate() && !recordedDays.has(day)
              return <button key={day} className={`calendar-day ${selected === key ? 'selected' : ''} ${recordedDays.has(day) ? 'recorded' : ''} ${isPredicted ? 'predicted' : ''} ${key === todayKey ? 'today' : ''}`} onClick={() => chooseDate(day)} aria-label={`${key}${recordedDays.has(day) ? ', period recorded' : ''}${isPredicted ? ', estimated next period' : ''}`} title={isPredicted ? 'Estimated next period (uncertain)' : undefined}>{day}</button>
            })}
          </div>}
          <div className="calendar-legend"><span><i className="dot pink-dot" />Period recorded</span><span><i className="dot gray-dot" />Selected date</span><span><i className="dot predicted-dot" />Estimated date</span></div>
        </div>
        <div className="period-right">
          <div className="card log-card"><div className="eyebrow"><span />{editingId ? 'EDIT ENTRY' : 'ADD AN ENTRY'}</div><h3>{editingId ? 'Update period dates' : 'Log period dates'}</h3><p>Only record what you know. You can update it later.</p><label>First day<input type="date" value={start} max={todayKey} onChange={(event) => setStart(event.target.value)} /></label><label>Last day <span className="optional">optional</span><input type="date" value={end} min={start || undefined} max={todayKey} onChange={(event) => setEnd(event.target.value)} /></label><button className="primary-btn" onClick={save} disabled={busy || loading}>{busy ? 'Saving…' : editingId ? 'Update dates' : 'Save dates'} <ArrowRight size={16} /></button>{editingId && <button className="text-link journal-cancel" onClick={resetPeriodForm}><X size={14} /> Cancel edit</button>}<small className="privacy-hint"><LockKeyhole size={13} /> Your entries belong to you.</small></div>
          <div className="card cycle-length"><div className="cycle-lotus">✿</div><div className="eyebrow"><span />CYCLE NOTES</div><h3>{stats?.averageCycleLength ? `${stats.averageCycleLength} day average` : 'Patterns take time.'}</h3><p>{stats?.averageCycleLength ? `Based on ${stats.cycleLengths?.length || 0} recorded cycle interval${stats.cycleLengths?.length === 1 ? '' : 's'}.` : 'An average cycle length is not available until at least two period starts are recorded.'}</p>
            {stats?.estimatedNextPeriod ? <div className="prediction-copy"><b>Estimated next period</b><span>{formatDate(stats.estimatedNextPeriod)}</span><small>{stats.estimatedDaysRemaining >= 0 ? `${stats.estimatedDaysRemaining} day${stats.estimatedDaysRemaining === 1 ? '' : 's'} away` : `${Math.abs(stats.estimatedDaysRemaining)} days past this estimate`}</small><small>{stats.estimateMessage}</small></div> : <div className="prediction-copy"><small>Record a period to see a clearly labelled general estimate.</small></div>}
            <span className="soft-tag"><CircleHelp size={13} /> Estimates are uncertain, not medical guidance</span></div>
        </div>
      </div>
      <div className="card history-card"><div className="card-head"><div><div className="eyebrow"><span />LOOKING BACK</div><h3>Cycle history</h3></div>{entries.length > 5 && <button className="soft-btn" onClick={() => setShowAllEntries((current) => !current)}><MoreHorizontal size={17} /> {showAllEntries ? 'Show less' : 'View all entries'}</button>}</div>
        {loading ? <div className="journal-loading">Loading your cycle history…</div> : entries.length ? entries.slice(0, showAllEntries ? entries.length : 5).map((entry) => <div className="history-empty journal-history-row" key={entry._id}><div className="history-icon"><CalendarDays size={19} /></div><div className="journal-history-copy"><b>{formatDate(entry.startDate)}</b><p>{entry.endDate ? `Through ${formatDate(entry.endDate, { month: 'long', day: 'numeric' })} · ${periodDuration(entry)}` : 'Duration not recorded'}</p></div><div className="journal-row-actions"><button className="icon-btn" onClick={() => beginEdit(entry)} aria-label="Edit period entry"><Pencil size={15} /></button><button className="icon-btn" onClick={() => removeEntry(entry)} aria-label="Delete period entry"><Trash2 size={15} /></button></div></div>) : <div className="history-empty"><div className="history-icon"><CalendarDays size={19} /></div><div><b>{preview ? 'Sample dates are not displayed as saved history.' : 'Your journal is ready when you are.'}</b><p>Once you record period dates, they’ll be gathered here for you.</p></div></div>}
      </div>
      <div className="card history-card notes-card">
        <div className="card-head"><div><div className="eyebrow"><span />PRIVATE REFLECTION</div><h3>Private notes</h3></div>{notesOpen && <button className="soft-btn" onClick={() => setNotesOpen(false)}><FolderOpen size={15} /> Close folder</button>}</div>
        {!notesOpen ? <button className="private-folder" onClick={() => setNotesOpen(true)} aria-label={`Open private notes folder with ${allNotes.length} notes`}>
          <span className="private-folder-icon"><FolderClosed size={25} /><LockKeyhole size={12} /></span>
          <span className="private-folder-copy"><b>Your private notes</b><small>{allNotes.length} saved {allNotes.length === 1 ? 'note' : 'notes'} · Only visible to you</small></span>
          <span className="private-folder-open">Open folder <ArrowRight size={15} /></span>
        </button> : <div className="private-folder-content">
          {entries.length > 0 && <form className="cycle-note-form" onSubmit={saveNote}><label>Cycle<select value={noteCycleId || entries[0]._id} onChange={(event) => setNoteCycleId(event.target.value)}>{entries.map((entry) => <option value={entry._id} key={entry._id}>{formatDate(entry.startDate)}</option>)}</select></label><label>Date<input type="date" value={noteDate} max={todayKey} onChange={(event) => setNoteDate(event.target.value)} /></label><label className="cycle-note-text">Your note<textarea value={noteText} maxLength={1000} placeholder="Write anything you’d like to remember…" onChange={(event) => setNoteText(event.target.value)} /></label><button className="primary-btn" type="submit" disabled={busy}>{busy ? 'Saving…' : editingNote ? 'Update note' : 'Save private note'} <ArrowRight size={16} /></button>{editingNote && <button className="text-link journal-cancel" type="button" onClick={() => { setEditingNote(null); setNoteText('') }}><X size={14} /> Cancel edit</button>}</form>}
          {allNotes.length ? <div className="cycle-notes-list">{allNotes.map(({ entry, note }) => <div className="cycle-note-row" key={note._id}><div><b>{formatDate(note.date)}</b><small>Cycle starting {formatDate(entry.startDate, { month: 'short', day: 'numeric', year: 'numeric' })}</small><p>{note.text}</p></div><div className="journal-row-actions"><button className="icon-btn" onClick={() => beginEditNote(entry, note)} aria-label="Edit cycle note"><Pencil size={15} /></button><button className="icon-btn" onClick={() => removeNote(entry, note)} aria-label="Delete cycle note"><Trash2 size={15} /></button></div></div>)}</div> : <div className="history-empty"><div className="history-icon"><LockKeyhole size={17} /></div><div><b>{entries.length ? 'Your notes stay private.' : 'Record a period to start a cycle note.'}</b><p>Notes are attached to one of your recorded cycles and visible only to you.</p></div></div>}
          <small className="privacy-hint"><LockKeyhole size={13} /> Private to your account.</small>
        </div>}
      </div>
    </div>
  )
}

export default PeriodPage
