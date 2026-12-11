import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useLocation, useNavigate } from 'react-router-dom'
import api from './services/api'
import { pageByRoute, routeByPage } from './data/navigation'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import Navbar from './components/Navbar'
import Topbar from './components/Topbar'
import Toast from './components/Toast'
import ConfirmToast from './components/ConfirmToast'
import ProfileModal from './components/ProfileModal'
import { Dashboard } from './components/DashboardWidgets'
import PeriodPage from './pages/PeriodPage'
import MoodPage from './pages/MoodPage'
import YogaPage from './pages/YogaPage'
import LearnPage from './pages/LearnPage'
import HealthyMealsPage from './pages/HealthyMealsPage'
import AboutPage from './pages/AboutPage'

// Keeps session data, page navigation, and shared dialogs in one place.
function App() {
  const routerNavigate = useNavigate()
  const location = useLocation()
  const [token, setToken] = useState(localStorage.getItem('hw_token') || sessionStorage.getItem('hw_token'))
  const page = pageByRoute[location.pathname] || (token ? 'dashboard' : 'login')
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('hw_user') || sessionStorage.getItem('hw_user') || 'null') } catch { return null } })
  const [toast, setToast] = useState('')
  const [confirmation, setConfirmation] = useState(null)
  const [collapsed, setCollapsed] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [dashboard, setDashboard] = useState(null)

  // Sends signed-out visitors to sign-in.
  useEffect(() => { if (!token && !['/login', '/register'].includes(location.pathname)) routerNavigate('/login', { replace: true }) }, [token, location.pathname, routerNavigate])
  // Sends signed-in visitors away from the public authentication pages.
  useEffect(() => { if (token && ['/login', '/register', '/'].includes(location.pathname)) routerNavigate('/dashboard', { replace: true }) }, [token, location.pathname, routerNavigate])
  // Clears the app session when a protected API rejects the saved token.
  useEffect(() => {
    const handleUnauthorized = () => {
      setToken(null)
      setUser(null)
      setDashboard(null)
      setProfileOpen(false)
      routerNavigate('/login', { replace: true })
    }
    window.addEventListener('herwellness:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('herwellness:unauthorized', handleUnauthorized)
  }, [routerNavigate])
  // Loads dashboard data when the active page changes.
  useEffect(() => { if (!token) return; api.get('/api/dashboard').then(({ data }) => setDashboard(data)).catch(() => setDashboard(null)) }, [token, page])
  // Refreshes the account profile and caches non-sensitive profile fields.
  useEffect(() => {
    if (!token) return
    api.get('/api/profile').then(({ data }) => {
      setUser(data)
      const storage = localStorage.getItem('hw_token') ? localStorage : sessionStorage
      const savedProfile = { ...data }
      delete savedProfile.avatarData
      storage.setItem('hw_user', JSON.stringify(savedProfile))
    }).catch(() => {})
  }, [token])
  // Automatically closes each notification after a few seconds.
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 3600); return () => clearTimeout(timer) }, [toast])

  // Shows a shared message at the bottom of the page.
  const announce = (message) => setToast(message)
  // Opens the confirmation dialog and saves the action for later.
  const requestConfirm = (details, onConfirm) => setConfirmation({ ...details, onConfirm })
  // Runs the saved action after the user confirms it.
  const confirmRequestedAction = () => {
    const action = confirmation?.onConfirm
    setConfirmation(null)
    if (action) action()
  }
  // Converts an app page name into its URL.
  const navigate = (id) => { routerNavigate(routeByPage[id] || '/dashboard') }
  // Clears saved session data and returns to sign-in.
  const signOut = () => { localStorage.removeItem('hw_token'); sessionStorage.removeItem('hw_token'); localStorage.removeItem('hw_user'); sessionStorage.removeItem('hw_user'); setToken(null); setUser(null); setDashboard(null); setProfileOpen(false); routerNavigate('/login') }
  // Saves the new session after a successful login or registration.
  const onAuth = ({ token: nextToken, user: nextUser }, remember = false) => { localStorage.removeItem('hw_token'); sessionStorage.removeItem('hw_token'); localStorage.removeItem('hw_user'); sessionStorage.removeItem('hw_user'); const storage = remember ? localStorage : sessionStorage; storage.setItem('hw_token', nextToken); if (nextUser) storage.setItem('hw_user', JSON.stringify(nextUser)); setToken(nextToken); setUser(nextUser); routerNavigate('/dashboard'); announce('You’re in. Take a breath, this space is yours.') }

  // Updates the visible profile after the backend confirms the changes.
  const onProfileSaved = (profile) => {
    setUser(profile)
    const storage = localStorage.getItem('hw_token') ? localStorage : sessionStorage
    const savedProfile = { ...profile }
    delete savedProfile.avatarData
    storage.setItem('hw_user', JSON.stringify(savedProfile))
    setProfileOpen(false)
    announce('Your profile changes have been saved.')
  }

  // Keeps private pages hidden until the user has a session.
  if (!token) {
    const AuthPage = page === 'register' ? RegisterPage : LoginPage
    return <AuthPage onNavigate={navigate} onAuth={onAuth} />
  }

  // Renders the signed-in layout, page content, notifications, and profile dialog.
  return <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
    <Navbar page={page} user={user} navigate={navigate} signOut={signOut} collapsed={collapsed} setCollapsed={setCollapsed} />
    <main className="main-area"><Topbar user={user} onHome={() => navigate('dashboard')} onAbout={() => navigate('about')} onSignOut={signOut} onOpenProfile={() => setProfileOpen(true)} />
      <AnimatePresence mode="wait"><motion.div key={page} className="page-content" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: .22 }}>{page === 'dashboard' ? <Dashboard user={user} data={dashboard} preview={false} navigate={navigate} /> : page === 'period' ? <PeriodPage preview={false} announce={announce} requestConfirm={requestConfirm} /> : page === 'mood' ? <MoodPage preview={false} announce={announce} requestConfirm={requestConfirm} /> : page === 'yoga' ? <YogaPage /> : page === 'meals' ? <HealthyMealsPage announce={announce} requestConfirm={requestConfirm} /> : page === 'about' ? <AboutPage /> : <LearnPage />}</motion.div></AnimatePresence>
    </main><Toast message={toast} /><ConfirmToast confirmation={confirmation} onCancel={() => setConfirmation(null)} onConfirm={confirmRequestedAction} />
    {profileOpen && <ProfileModal profile={user} onClose={() => setProfileOpen(false)} onSaved={onProfileSaved} requestConfirm={requestConfirm} />}
  </div>
}

export default App
