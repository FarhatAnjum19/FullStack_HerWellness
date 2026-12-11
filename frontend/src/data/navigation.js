import { BookOpen, CalendarDays, Heart, Home, Sparkles, Utensils } from 'lucide-react'

// Lists the pages and icons displayed in the sidebar.
const navItems = [
  { id: 'dashboard', label: 'My space', icon: Home },
  { id: 'period', label: 'Cycle journal', icon: CalendarDays },
  { id: 'mood', label: 'Mood & symptoms', icon: Heart },
  { id: 'yoga', label: 'Yoga & meditation', icon: Sparkles },
  { id: 'meals', label: 'Healthy meals', icon: Utensils },
  { id: 'learn', label: 'The learning nook', icon: BookOpen },
]
// Connects page names to URLs and creates the reverse URL lookup.
const routeByPage = { login: '/login', register: '/register', dashboard: '/dashboard', period: '/period', mood: '/mood', yoga: '/yoga', meals: '/meals', learn: '/learn', about: '/about' }
const pageByRoute = Object.fromEntries(Object.entries(routeByPage).map(([page, route]) => [route, page]))

export { navItems, routeByPage, pageByRoute }
