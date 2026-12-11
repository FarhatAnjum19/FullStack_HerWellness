import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Camera, Check, LoaderCircle, X } from 'lucide-react'
import api from '../services/api'

// Edits account details and uploads a profile photo through the profile API.
function ProfileModal({ profile, onClose, onSaved, requestConfirm }) {
  const [name, setName] = useState(profile?.name || '')
  const [email, setEmail] = useState(profile?.email || '')
  const condition = profile?.condition || 'Not set'
  const [avatarData, setAvatarData] = useState(profile?.avatarData || '')
  const [avatarChanged, setAvatarChanged] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Validates an image file and previews it as a data URL before saving.
  function chooseImage(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Choose a PNG, JPEG, or WebP image.')
      return
    }
    if (file.size > 1.5 * 1024 * 1024) {
      setError('Choose an image that is 1.5 MB or smaller.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      setAvatarData(String(reader.result))
      setAvatarChanged(true)
      setError('')
    }
    reader.onerror = () => setError('We couldn’t read that image. Please try another one.')
    reader.readAsDataURL(file)
  }

  // Asks before clearing the current profile picture.
  function removePhoto() {
    requestConfirm({
      title: 'Remove your profile photo?',
      message: 'Your initials will show in its place. You can upload another photo anytime.',
      confirmText: 'Remove photo',
    }, () => { setAvatarData(''); setAvatarChanged(true) })
  }

  // Sends changed account fields to the backend and shows any API error.
  async function saveProfile(event) {
    event.preventDefault()
    setBusy(true)
    setError('')

    const changes = { name: name.trim(), email: email.trim() }
    if (avatarChanged) changes.avatarData = avatarData || null

    try {
      const { data } = await api.patch('/api/profile', changes)
      onSaved(data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'We couldn’t save your profile. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AnimatePresence>
      <motion.div className="profile-modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
        <motion.section className="profile-modal" role="dialog" aria-modal="true" aria-labelledby="profile-title" initial={{ opacity: 0, y: 14, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10, scale: .98 }}>
          <div className="profile-modal-head">
            <div><span className="eyebrow"><span />YOUR ACCOUNT</span><h2 id="profile-title">Your profile</h2><p>Update the details connected to your HerWellness account.</p></div>
            <button type="button" className="icon-btn profile-close" aria-label="Close profile" onClick={onClose}><X size={19} /></button>
          </div>
          <form className="profile-form" onSubmit={saveProfile}>
            <div className="profile-photo-row">
              <div className="profile-photo">{avatarData ? <img src={avatarData} alt="Your profile" /> : <span>{name?.[0]?.toUpperCase() || 'H'}</span>}</div>
              <div className="photo-actions"><b>Profile photo</b><small>PNG, JPEG or WebP · up to 1.5 MB</small><div><label className="soft-btn upload-photo"><Camera size={14} /> Upload photo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={chooseImage} /></label>{avatarData && <button type="button" className="remove-photo" onClick={removePhoto}>Remove</button>}</div></div>
            </div>
            <label className="profile-field">Full name<input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={80} required /></label>
            <label className="profile-field">Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
            <label className="profile-field">Health focus<input value={condition} readOnly aria-label="Health focus selected during registration" /></label>
            {error && <div className="form-error" role="alert">{error}</div>}
            <div className="profile-modal-actions"><button type="button" className="profile-cancel" onClick={onClose}>Cancel</button><button type="submit" className="primary-btn" disabled={busy}>{busy ? <LoaderCircle className="profile-spinner" size={15} /> : <Check size={15} />}Save changes</button></div>
          </form>
        </motion.section>
      </motion.div>
    </AnimatePresence>
  )
}

export default ProfileModal
