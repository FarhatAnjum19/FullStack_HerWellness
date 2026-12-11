import { LogOut } from 'lucide-react'

// Shows the signed-in user's avatar and links to About and the home dashboard.
function Topbar({ user, onOpenProfile, onHome, onAbout, onSignOut }) {
  return (
    <header className="topbar">
      <button className="topbar-brand" onClick={onHome} aria-label="Go to the HerWellness home dashboard">HerWellness<span>.</span></button>
      <div className="top-actions">
        <button className="topbar-about" onClick={onAbout}>About Us</button>
        <button className="topbar-signout" onClick={onSignOut}><LogOut size={14} /><span>Sign out</span></button>
        <button className="top-avatar" aria-label="Open your profile" title="Profile settings" onClick={onOpenProfile}>{user?.avatarData ? <img src={user.avatarData} alt="" /> : user?.name?.[0]?.toUpperCase() || 'H'}</button>
      </div>
    </header>
  )
}

export default Topbar
