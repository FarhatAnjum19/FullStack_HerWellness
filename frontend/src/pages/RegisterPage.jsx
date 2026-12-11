import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, ChevronDown } from 'lucide-react'
import api from '../services/api'
import AuthLayout from '../components/AuthLayout'

// Collects account details, validates the password, and creates a 
// new account.
function RegisterPage({ onNavigate, onAuth }) {
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [strength, setStrength] = useState(0)

  // Sends valid registration details to the backend and starts the
  //  new session.
  async function submit(event) {
    event.preventDefault()
    setError('')
    const form = new FormData(event.currentTarget)
    const values = Object.fromEntries(form.entries())

    if (values.password !== values.confirmPassword) return setError('Those passwords don’t match just yet.')
    if (values.password.length < 8) return setError('Choose a password with at least 8 characters.')

    setBusy(true)
    try {
      const { data } = await api.post('/api/auth/register', {
        name: values.name,
        email: values.email,
        age: Number(values.age),
        password: values.password,
        condition: values.condition,
      })
      if (!data.token) throw new Error('The server response did not include a sign-in token.')
      onAuth(data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'We couldn’t connect to your account. Please try again in a moment.')
    } finally {
      setBusy(false)
    }
  }

  // Updates the visual password-strength hint as the user types.
  function updateStrength(value) {
    setStrength(Math.min(4,
      Number(value.length >= 8) +
      Number(/[A-Z]/.test(value)) +
      Number(/[0-9]/.test(value)) +
      Number(/[^A-Za-z0-9]/.test(value)),
    ))
  }

  return (
    <AuthLayout eyebrow="A NEW CHAPTER" onNavigate={onNavigate}>
      <h1>Begin with you.</h1>
      <p className="auth-intro">Create your space for gentle tracking, yoga and reflection.</p>
      <form onSubmit={submit} className="auth-form">
        <label>Your name<div className="input-wrap"><input name="name" placeholder="What should we call you?" required autoComplete="name" /></div></label>
        <label>Email address<div className="input-wrap"><input name="email" type="email" placeholder="you@example.com" required autoComplete="email" /></div></label>
        <div className="form-pair">
          <label>Age<div className="input-wrap"><input name="age" type="number" min="13" max="110" placeholder="Age" required /></div></label>
          <label>Health focus<div className="input-wrap select-wrap"><select name="condition" defaultValue=""><option value="" disabled>Select one</option><option>PCOS</option><option>PCOD</option><option>Exploring</option><option>Prefer not to say</option></select><ChevronDown size={16} /></div></label>
        </div>
        <label>Password<div className="input-wrap"><input name="password" type={showPassword ? 'text' : 'password'} placeholder="At least 8 characters" required autoComplete="new-password" onChange={(event) => updateStrength(event.target.value)} /><button type="button" className="input-action" onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Hide' : 'Show'}</button></div>
          <div className="strength"><div className="strength-bars">{[1, 2, 3, 4].map((level) => <i key={level} className={strength >= level ? 'filled' : ''} />)}</div><span>{strength < 2 ? 'A little stronger is safer' : strength < 4 ? 'Looking good' : 'Lovely and strong'}</span></div>
        </label>
        <label>Confirm password<div className="input-wrap"><input name="confirmPassword" type={showPassword ? 'text' : 'password'} placeholder="Type it once more" required autoComplete="new-password" /></div></label>
        {error && <div className="form-error" role="alert">{error}</div>}
        <motion.button whileHover={{ y: -2 }} whileTap={{ scale: .98 }} className="primary-btn auth-submit" disabled={busy}>{busy ? <span className="spinner" /> : 'Create my space'}<ArrowRight size={17} /></motion.button>
      </form>
      <div className="auth-switch">Already have a space? <button onClick={() => onNavigate('login')}>Sign in</button></div>
    </AuthLayout>
  )
}

export default RegisterPage
