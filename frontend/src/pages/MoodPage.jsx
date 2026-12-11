import { useEffect, useRef, useState } from 'react'
import { Activity, ArrowRight, Check, LockKeyhole, RotateCcw, Sparkles, Trash2, Pencil, X, Heart, ChevronDown } from 'lucide-react'
import moods, { symptomGroups } from '../data/moods'
import api from '../services/api'
import SectionTitle from '../components/PageHeading'

// Returns today's date key using local time instead of UTC.
function localDay(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

// Formats a saved check-in date for the history list.
function displayDate(value) {
  if (!value) return 'Date not recorded'
  const parsed = new Date(`${String(value).slice(0, 10)}T00:00:00`)
  return Number.isNaN(parsed.getTime()) ? 'Date not recorded' : parsed.toLocaleDateString('en', { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' })
}

// Finds the emoji displayed for a selected mood.
function getEmoji(label) {
  return moods.find((item) => item.label === label)?.emoji || '✿'
}

// Creates a symptom selection with its default severity and notes.
function emptySymptom(name) {
  return { name, severity: 5, startedAt: '' }
}

// Manages daily mood check-ins, symptom history, filters, and the recycle bin.
function MoodPage({ preview, announce, requestConfirm }) {
  const [mood, setMood] = useState('')
  const [additionalMoods, setAdditionalMoods] = useState([])
  const [moodIntensity, setMoodIntensity] = useState(5)
  const [symptoms, setSymptoms] = useState([])
  const [entryDate, setEntryDate] = useState(localDay())
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(!preview)
  const [history, setHistory] = useState([])
  const [recycleBin, setRecycleBin] = useState([])
  const [insights, setInsights] = useState(null)
  const [savedGuidance, setSavedGuidance] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [openId, setOpenId] = useState(null)
  const [showRecycleBin, setShowRecycleBin] = useState(false)
  const announceRef = useRef(announce)
  // Keeps the latest notification callback for async actions.
  useEffect(() => { announceRef.current = announce }, [announce])

  // Reloads check-ins, insights, and recycled entries from the backend.
  async function refresh() {
    if (preview) return
    const [entriesResult, recycleResult, insightsResult] = await Promise.all([
      api.get('/api/moods'),
      api.get('/api/moods/recycle-bin'),
      api.get('/api/moods/insights'),
    ])
    setHistory(Array.isArray(entriesResult.data) ? entriesResult.data : [])
    setRecycleBin(Array.isArray(recycleResult.data) ? recycleResult.data : [])
    setInsights(insightsResult.data)
  }

  // Fetches the current check-in history when filters or the page changes.
  useEffect(() => {
    if (preview) return undefined
    let active = true
    Promise.all([api.get('/api/moods'), api.get('/api/moods/recycle-bin'), api.get('/api/moods/insights')])
      .then(([entriesResult, recycleResult, insightsResult]) => {
        if (!active) return
        setHistory(Array.isArray(entriesResult.data) ? entriesResult.data : [])
        setRecycleBin(Array.isArray(recycleResult.data) ? recycleResult.data : [])
        setInsights(insightsResult.data)
      })
      .catch((error) => { if (active) announceRef.current(error.response?.data?.message || 'Your check-in history could not be loaded. Please try again.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [preview])

  // Adds or removes a second mood from the current check-in.
  function toggleAdditional(item) {
    setAdditionalMoods((current) => current.includes(item) ? current.filter((value) => value !== item) : [...current, item])
  }

  // Adds or removes a symptom from the current check-in.
  function toggleSymptom(name) {
    setSymptoms((current) => current.some((item) => item.name === name)
      ? current.filter((item) => item.name !== name)
      : [...current, emptySymptom(name)])
  }

  // Changes a selected symptom's severity or description.
  function updateSymptom(name, property, value) {
    setSymptoms((current) => current.map((item) => item.name === name ? { ...item, [property]: value } : item))
  }

  // Resets the check-in fields after saving or cancelling an edit.
  function clearForm() {
    setMood('')
    setAdditionalMoods([])
    setMoodIntensity(5)
    setSymptoms([])
    setEntryDate(localDay())
    setEditingId(null)
  }

  // Copies a saved check-in into the form for editing.
  function beginEdit(entry) {
    setSavedGuidance(null)
    setEditingId(entry._id)
    setMood(entry.primaryMood || entry.mood || '')
    setAdditionalMoods(entry.additionalMoods || [])
    setMoodIntensity(entry.moodIntensity || 5)
    setSymptoms((entry.symptoms || []).map((item) => typeof item === 'string' ? emptySymptom(item) : { name: item.name, severity: item.severity || 5, startedAt: item.startedAt ? String(item.startedAt).slice(0, 10) : '' }))
    setEntryDate(String(entry.date || '').slice(0, 10) || localDay())
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Creates or updates a mood and symptom record.
  async function save() {
    if (!mood) return announce('Choose the mood that feels closest for you.')
    if (!entryDate) return announce('Choose a date for your check-in.')
    if (preview) return announce('Preview check-ins are not saved. Sign in to keep a check-in.')
    const wasEditing = Boolean(editingId)
    setBusy(true)
    try {
      const payload = { primaryMood: mood, additionalMoods, moodIntensity, symptoms: symptoms.map(({ name, severity, startedAt }) => ({ name, severity, startedAt })), date: entryDate }
      const response = wasEditing
        ? await api.put(`/api/moods/${editingId}`, payload)
        : await api.post('/api/moods', payload)
      setSavedGuidance({ ...response.data.entry, urgent: response.data.urgent })
      await refresh()
      clearForm()
      announce(response.data.urgent ? 'Your check-in is saved. Please review the urgent support message below.' : wasEditing ? 'Your check-in has been updated. Here are a few gentle ideas for you.' : 'Your check-in is saved. Here are a few gentle ideas for you.')
      window.setTimeout(() => document.getElementById('saved-guidance')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80)
    } catch (error) {
      announce(error.response?.data?.message || 'Your check-in could not be saved. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  // Moves a check-in into the user's recycle bin after confirmation.
  function moveToRecycle(entry) {
    requestConfirm({
      title: 'Tuck this check-in away?',
      message: 'It will move to your Recycle Bin, where you can restore it anytime.',
      confirmText: 'Move to bin',
    }, async () => {
      try {
        await api.delete(`/api/moods/${entry._id}`)
        await refresh()
        announce('Your entry was moved to the Recycle Bin.')
      } catch (error) { announce(error.response?.data?.message || 'This entry could not be moved.') }
    })
  }

  // Restores a recycled check-in to the active history.
  async function restoreEntry(entry) {
    try {
      await api.patch(`/api/moods/${entry._id}/restore`)
      await refresh()
      announce('Your check-in has been restored.')
    } catch (error) { announce(error.response?.data?.message || 'This entry could not be restored.') }
  }

  // Permanently removes a recycled check-in after confirmation.
  function permanentlyDelete(entry) {
    requestConfirm({
      title: 'Delete this entry for good?',
      message: 'This recycled check-in will be permanently deleted and cannot be restored.',
      confirmText: 'Delete forever',
    }, async () => {
      try {
        await api.delete(`/api/moods/${entry._id}/permanent`)
        await refresh()
        announce('Entry permanently deleted.')
      } catch (error) { announce(error.response?.data?.message || 'This entry could not be deleted.') }
    })
  }

  // Confirms and permanently clears every item in the recycle bin.
  function emptyRecycleBin() {
    if (!recycleBin.length) return
    requestConfirm({
      title: 'Clear your Recycle Bin?',
      message: `This permanently deletes ${recycleBin.length} recycled entr${recycleBin.length === 1 ? 'y' : 'ies'}. Your active entries will stay safe.`,
      confirmText: 'Empty bin',
    }, async () => {
      try {
        await api.delete('/api/moods/recycle-bin/empty')
        await refresh()
        announce('The Recycle Bin is empty. Active history was kept.')
      } catch (error) { announce(error.response?.data?.message || 'The Recycle Bin could not be emptied.') }
    })
  }

  return (
    <div>
      <SectionTitle eyebrow="MOOD & BODY" title="A moment to check in" text="You deserve to be heard, even by yourself." action={<span className="data-label"><i />{preview ? 'SAMPLE PREVIEW' : 'YOUR CHECK-IN'}</span>} />
      {preview && <div className="info-banner"><Sparkles size={16} /> This is an interactive preview. Your check-in won’t be saved.</div>}
      <div className="mood-layout">
        <div className="card checkin-card">
          <div className="checkin-step"><span>01</span><div><h3>{editingId ? 'Edit this check-in' : 'How are you feeling today?'}</h3><p>Every feeling is welcome here.</p></div></div>
          <div className="mood-options">{moods.map((item) => <button key={item.label} onClick={() => { setMood(item.label); setAdditionalMoods((current) => current.filter((value) => value !== item.label)) }} className={mood === item.label ? 'chosen' : ''}><span>{item.emoji}</span><b>{item.label}</b>{mood === item.label && <i><Check size={12} /></i>}</button>)}</div>
          <div className="extra-moods"><span>Also feeling <small>optional</small></span><div className="symptom-options">{moods.filter((item) => item.label !== mood).map((item) => <button type="button" className={additionalMoods.includes(item.label) ? 'chosen' : ''} key={item.label} onClick={() => toggleAdditional(item.label)}>{additionalMoods.includes(item.label) && <Check size={12} />}{item.label}</button>)}</div></div>
          <div className="severity-block mood-intensity"><div className="severity-label"><b>Mood intensity</b><span>{moodIntensity}/10</span></div><input aria-label="Mood intensity from 1 to 10" type="range" min="1" max="10" value={moodIntensity} onChange={(event) => setMoodIntensity(Number(event.target.value))} /><div className="range-ends"><span>Gentle</span><span>Strong</span></div></div>

          <div className="checkin-step step-two"><span>02</span><div><h3>Anything going on in your body?</h3><p>Symptoms are optional. Choose whatever feels relevant.</p></div></div>
          <div className="symptom-categories">{symptomGroups.map((group) => <section className="symptom-group" key={group.label}><h4>{group.label}</h4><div className="symptom-options">{group.symptoms.map((item) => <button type="button" className={symptoms.some((selected) => selected.name === item) ? 'chosen' : ''} onClick={() => toggleSymptom(item)} key={item}>{symptoms.some((selected) => selected.name === item) && <Check size={13} />}{item}</button>)}</div></section>)}</div>
          {symptoms.length > 0 && <div className="selected-symptoms">{symptoms.map((item) => <div className="symptom-detail" key={item.name}><div className="symptom-detail-head"><b>{item.name}</b><button type="button" className="icon-btn" onClick={() => toggleSymptom(item.name)} aria-label={`Remove ${item.name}`}><X size={15} /></button></div><label>Severity <span>{item.severity}/10</span><input aria-label={`${item.name} severity`} type="range" min="1" max="10" value={item.severity} onChange={(event) => updateSymptom(item.name, 'severity', Number(event.target.value))} /></label></div>)}</div>}
          <label className="entry-date-label">Date of check-in<input type="date" max={localDay()} value={entryDate} onChange={(event) => setEntryDate(event.target.value)} /></label>
          <button className="primary-btn save-checkin" onClick={save} disabled={busy || loading}>{busy ? 'Saving…' : editingId ? 'Update check-in' : 'Save today’s check-in'} <ArrowRight size={16} /></button>
          {editingId && <button type="button" className="text-link cancel-edit" onClick={clearForm}><X size={14} /> Cancel editing</button>}
          <div className="bottom-note"><LockKeyhole size={14} /> This is your personal reflection, not a diagnosis.</div>
        </div>
        <div className="mood-aside">
          <div className="card mood-prompt"><div className="prompt-art"><div className="prompt-sun">☼</div><span>✧</span><span>✿</span><span>·</span></div><div className="eyebrow"><span />A KIND REMINDER</div><h3>You can feel more than one thing at once.</h3><p>Check-ins aren’t a test. They’re simply a small way to listen to what you need today.</p></div>
          <div className="card mood-history"><div className="eyebrow"><span />YOUR PATTERNS</div><h3>Your insights</h3>{loading ? <p className="muted-copy">Gathering your check-ins…</p> : preview ? <div className="history-empty compact"><span className="history-icon"><Activity size={17} /></span><p>Personal insights appear here after you save real check-ins.</p></div> : <><div className="mood-insights"><div><b>{insights?.totalEntries ?? 0}</b><small>Entries</small></div><div><b>{insights?.averageMoodRating ?? '—'}<small>{insights?.averageMoodRating ? '/10' : ''}</small></b><small>Average intensity</small></div><div><b>{insights?.mostFrequentMood || '—'}</b><small>Often recorded</small></div><div><b>{insights?.mostFrequentSymptom || '—'}</b><small>Common symptom</small></div></div>{insights?.entries?.length > 0 && <div className="mood-trend"><b>Recent mood pattern</b><div>{insights.entries.slice(-7).map((entry) => <span title={`${entry.primaryMood} · ${displayDate(entry.date)}`} key={entry._id}><i>{getEmoji(entry.primaryMood)}</i><small>{new Date(`${String(entry.date).slice(0, 10)}T00:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' })}</small></span>)}</div></div>}</>}<p className="insight-disclaimer">Insights use active entries only and are for reflection.</p><button className="text-link" onClick={() => { setShowRecycleBin((current) => !current); document.getElementById('mood-history')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}>{showRecycleBin ? 'Back to mood history' : `Recycle Bin (${recycleBin.length})`} <ArrowRight size={14} /></button></div>
        </div>
      </div>

      {savedGuidance && <section id="saved-guidance" className={`card saved-guidance ${savedGuidance.urgent ? 'urgent-guidance' : ''}`} aria-live="polite"><div className="guidance-heading"><span className="guidance-sparkle"><Sparkles size={19} /></span><div><div className="eyebrow"><span />{savedGuidance.urgent ? 'PLEASE READ THIS FIRST' : 'A LITTLE SUPPORT FOR YOU'}</div><h3>{savedGuidance.urgent ? 'You deserve support right now.' : 'A few gentle ideas to help you feel good.'}</h3></div><button className="icon-btn guidance-close" onClick={() => setSavedGuidance(null)} aria-label="Close suggestions"><X size={17} /></button></div>{savedGuidance.supportiveMessage && <p className="guidance-message">{savedGuidance.supportiveMessage}</p>}<div className="guidance-suggestions">{(savedGuidance.recommendations || []).map((item, index) => <article key={`${item.title}-${index}`}><span>{index + 1}</span><div><b>{item.title}</b><p>{item.description}</p></div></article>)}</div><small className="guidance-footnote">Choose only what feels helpful to you. These are general wellness suggestions, not medical advice.</small></section>}

      <section className="card mood-history-full" id="mood-history">
        <div className="card-head"><div><div className="eyebrow"><span />{showRecycleBin ? 'RESTORE OR REMOVE' : 'LOOKING BACK'}</div><h3>{showRecycleBin ? 'Recycle Bin' : 'Mood & symptom history'}</h3></div>{showRecycleBin && recycleBin.length > 0 && <button className="soft-btn danger-soft" onClick={emptyRecycleBin}><Trash2 size={15} /> Empty Recycle Bin</button>}</div>
        {loading ? <div className="history-empty"><div className="history-icon"><Activity size={17} /></div><p>Loading your private entries…</p></div> : showRecycleBin ? recycleBin.length ? <div className="mood-entry-list">{recycleBin.map((entry) => <article className="mood-entry" key={entry._id}><div className="mood-entry-head"><span className="entry-mood-icon">{getEmoji(entry.primaryMood || entry.mood)}</span><div><b>{entry.primaryMood || entry.mood}</b><small>{displayDate(entry.date)} · moved {entry.deletedAt ? new Date(entry.deletedAt).toLocaleDateString() : 'to Recycle Bin'}</small></div><div className="journal-row-actions"><button className="soft-btn" onClick={() => restoreEntry(entry)}><RotateCcw size={14} /> Restore</button><button className="icon-btn danger-icon" onClick={() => permanentlyDelete(entry)} aria-label="Permanently delete entry"><Trash2 size={15} /></button></div></div><p className="recycle-retained">This entry and its recommendations are retained until you permanently delete it.</p></article>)}</div> : <div className="history-empty"><div className="history-icon"><RotateCcw size={17} /></div><p>Your Recycle Bin is empty.</p></div> : history.length ? <div className="mood-entry-list">{history.map((entry) => {
          const primaryMood = entry.primaryMood || entry.mood
          const entrySymptoms = (entry.symptoms || []).map((item) => typeof item === 'string' ? { name: item, severity: entry.moodIntensity || entry.severity || 5 } : item)
          const isOpen = openId === entry._id
          return <article className="mood-entry" key={entry._id}><div className="mood-entry-head"><span className="entry-mood-icon">{getEmoji(primaryMood)}</span><div><b>{primaryMood} <small className="entry-intensity">{entry.moodIntensity || entry.severity || '—'}/10</small></b><small>{displayDate(entry.date)}</small></div><div className="journal-row-actions"><button className="icon-btn" onClick={() => beginEdit(entry)} aria-label="Edit check-in"><Pencil size={15} /></button><button className="icon-btn danger-icon" onClick={() => moveToRecycle(entry)} aria-label="Move to Recycle Bin"><Trash2 size={15} /></button><button className="icon-btn" onClick={() => setOpenId(isOpen ? null : entry._id)} aria-label={isOpen ? 'Close entry details' : 'Open entry details'}><ChevronDown className={isOpen ? 'chevron-open' : ''} size={16} /></button></div></div>
            {entry.additionalMoods?.length > 0 && <p className="entry-extra-moods">Also felt: {entry.additionalMoods.join(', ')}</p>}
            {entrySymptoms.length > 0 && <div className="entry-symptom-tags">{entrySymptoms.map((item) => <span key={item.name}>{item.name} · {item.severity}/10</span>)}</div>}
            {isOpen && <div className="entry-details"><h4>Personal suggestions</h4>{entry.recommendations?.length ? entry.recommendations.map((item, index) => <div className="recommendation-row" key={`${item.title}-${index}`}><b>{item.title}</b><p>{item.description}</p></div>) : <p className="muted-copy">No recommendations were saved for this older entry.</p>}{entry.supportiveMessage && <div className="supportive-message"><Heart size={14} />{entry.supportiveMessage}</div>}</div>}
          </article>
        })}</div> : <div className="history-empty"><div className="history-icon"><Activity size={17} /></div><p>{preview ? 'Sample mood records are not displayed as saved history.' : 'Your check-ins will gently gather here over time.'}</p></div>}
      </section>
    </div>
  )
}

export default MoodPage
