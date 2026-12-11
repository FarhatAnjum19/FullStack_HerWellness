import { ArrowRight, BookOpen, Clock3, Flower2, Sun, Wind } from 'lucide-react'

// Matches article illustration names to their Lucide icons.
const icons = { flower: Flower2, sun: Sun, wind: Wind }

// Shows an article preview and opens it when clicked.
function ArticleCard({ item, onClick }) { const Icon = icons[item.icon] || BookOpen; return <button className="article-card" onClick={onClick}><div className={`article-cover ${item.color}`}><div className="cover-sun" /><Icon size={36} strokeWidth={1.4} /><span>{item.category}</span></div><div className="article-card-copy"><div className="read-time"><Clock3 size={13} />{item.read}</div><h3>{item.title}</h3><p>{item.text}</p><span className="text-link">Read more <ArrowRight size={14} /></span></div></button> }

export default ArticleCard
