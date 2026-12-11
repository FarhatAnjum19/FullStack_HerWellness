import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import api from '../services/api'
import AuthLayout from '../components/AuthLayout'

// Handles account sign-in and stores the returned session.
function LoginPage({ onNavigate, onAuth }) {
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Sends the sign-in form to the backend and stores the returned session.
  async function submit(event) {
    event.preventDefault()
    setError('')
    const form = new FormData(event.currentTarget)
    setBusy(true)
    try {
      const { data } = await api.post('/api/auth/login', {
        email: form.get('email'),
        password: form.get('password'),
      })
      if (!data.token) throw new Error('The server response did not include a sign-in token.')
      onAuth(data, form.get('remember') === 'on')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'We couldn’t connect to your account. Please try again in a moment.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout eyebrow="WELCOME BACK" onNavigate={onNavigate} compact>
      <h1>Hello again,<br /><em>beautiful soul.</em></h1>
      <p className="auth-intro">Your little corner of care is right here.</p>
      <form onSubmit={submit} className="auth-form">
        <label>Email address<div className="input-wrap"><input name="email" type="email" placeholder="you@example.com" required autoComplete="email" /></div></label>
        <label>Password<div className="input-wrap"><input name="password" type={showPassword ? 'text' : 'password'} placeholder="Enter your password" required autoComplete="current-password" /><button type="button" className="input-action" onClick={() => setShowPassword(!showPassword)}>{showPassword ? 'Hide' : 'Show'}</button></div></label>
        <div className="form-options"><label className="check-label"><input type="checkbox" name="remember" /> <span>Remember me</span></label></div>
        {error && <div className="form-error" role="alert">{error}</div>}
        <motion.button whileHover={{ y: -2 }} whileTap={{ scale: .98 }} className="primary-btn auth-submit" disabled={busy}>{busy ? <span className="spinner" /> : 'Sign in'}<ArrowRight size={17} /></motion.button>
      </form>
      <div className="auth-switch">New to HerWellness? <button type="button" onClick={() => onNavigate('register')}>Create an account</button></div>
    </AuthLayout>
  )
}

export default LoginPage
