import { Heart, LockKeyhole, ShieldCheck } from 'lucide-react'
import logo from '../assets/logo.png'
import loginArt from '../assets/loginpage.png'

// Provides the shared illustration, brand header, and responsive card for login and registration.
function AuthLayout({ eyebrow, onNavigate, children, compact = false }) {
  return (
    <div className={`auth-page ${compact ? 'auth-page-compact' : ''}`}>
      <div className="auth-left">
        <button type="button" className="auth-brand" onClick={() => onNavigate('login')} aria-label="Go to the sign-in home page">
          <img src={logo} alt="" /><span>HerWellness<span className="brand-dot">.</span></span>
        </button>
        <div className="auth-art">
          <div className="art-glow" />
          <img className="auth-hero-image" src={loginArt} alt="Women practicing gentle wellness together" />
          <div className="float-card float-note"><Heart size={15} fill="currentColor" /><span>Make space for you</span></div>
          <div className="float-card float-spark">✧</div>
          <div className="art-caption"><span>WELLNESS, AT YOUR PACE</span><h2>A softer place<br />to land.</h2><p>Small steps. Gentle days. A little more you.</p></div>
          <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
        </div>
        <div className="auth-foot"><ShieldCheck size={15} /> A private wellness space made for your wellbeing</div>
      </div>
      <div className="auth-right">
        <button type="button" className="auth-mobile-brand" onClick={() => onNavigate('login')} aria-label="Go to the sign-in home page">
          <img src={logo} alt="" /> HerWellness<span className="brand-dot">.</span>
        </button>
        <div className="auth-card">
          <div className="eyebrow"><span /> {eyebrow}</div>
          {children}
          <div className="auth-privacy"><LockKeyhole size={13} /> Your wellbeing is personal. Your space should be, too.</div>
        </div>
      </div>
    </div>
  )
}

export default AuthLayout
