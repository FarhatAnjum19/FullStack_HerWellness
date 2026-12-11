import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, LogOut } from 'lucide-react'
import { navItems } from '../data/navigation'
import logo from '../assets/logo.png'

// Renders desktop and mobile navigation, including collapse and sign-out actions.
function Navbar({ page, user, preview, navigate, signOut, collapsed, setCollapsed }) {
  const nav = <>
    <div className="brand"><button className="brand-home" onClick={() => navigate('dashboard')} aria-label="Go to the home dashboard"><img src={logo} alt="" /><span className="brand-word">HerWellness<span className="brand-dot">.</span></span></button><button className="icon-btn collapse-btn" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}</button></div>
    <div className="nav-caption">YOUR SPACE</div>
    <nav className="side-nav">{navItems.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => navigate(id)} className={`nav-link ${page === id ? 'active' : ''}`} title={collapsed ? label : undefined}><Icon size={19} strokeWidth={1.8} /><span>{label}</span>{page === id && <motion.i layoutId="active-nav" />}</button>)}</nav>
    <div className="sidebar-bottom"><div className="sidebar-note"><div className="note-flower">✿</div><p>A gentle reminder</p><span>You don’t have to have it all figured out today.</span></div><button className="nav-link" onClick={signOut}><LogOut size={19} /><span>Sign out</span></button></div>
  </>
  return <>
    <aside className="sidebar">{nav}</aside>
    <nav className="mobile-bottom-nav" aria-label="Main navigation">
      {navItems.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => navigate(id)} className={`nav-link ${page === id ? 'active' : ''}`} aria-current={page === id ? 'page' : undefined}><Icon size={18} /><span>{label}</span>{page === id && <motion.i layoutId="mobile-active-nav" />}</button>)}
      <button className="nav-link" onClick={signOut}><LogOut size={18} /><span>Sign out</span></button>
    </nav>
  </>
}

export default Navbar
