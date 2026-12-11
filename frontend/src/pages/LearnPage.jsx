import { useEffect, useState } from 'react'
import { ArrowRight, BookOpen, ChevronLeft, CircleHelp, Flower2, Search, ShieldCheck, Sparkles, Sun, Wind } from 'lucide-react'
import api from '../services/api'
import ArticleCard from '../components/ArticleCard'
import SectionTitle from '../components/PageHeading'
import builtInArticles from '../data/articles.json'

const articleIcons = { flower: Flower2, sun: Sun, wind: Wind }

// Loads, searches, filters, and opens educational articles from the API.
function LearnPage() {
  const [category, setCategory] = useState('Everything')
  const [search, setSearch] = useState('')
  const [articles, setArticles] = useState([])
  const [categories, setCategories] = useState(['Everything'])
  const [featured, setFeatured] = useState(null)
  const [article, setArticle] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Loads article text and category names from the backend when the page opens.
  useEffect(() => {
    api.get('/api/articles')
      .then(({ data }) => {
        setArticles(data.articles || [])
        setCategories(data.categories || ['Everything'])
        setFeatured(data.featured || null)
      })
      .catch(() => {
        setArticles(builtInArticles)
        setCategories(['Everything', ...new Set(builtInArticles.map((item) => item.category))])
        setFeatured(builtInArticles.find((item) => item.featured) || null)
        setError('The live library is unavailable, so these built-in articles are shown instead.')
      })
      .finally(() => setLoading(false))
  }, [])

  const filtered = articles.filter((item) =>
    (category === 'Everything' || item.category === category) &&
    `${item.title} ${item.category} ${item.text}`.toLowerCase().includes(search.toLowerCase()),
  )
  const FeaturedIcon = articleIcons[article?.icon] || Flower2

  return (
    <div>
      <SectionTitle eyebrow="THE LEARNING NOOK" title="Curiosity, at your pace." text="Thoughtful reads for your wellbeing journey. Take what feels useful, leave the rest." action={<span className="data-label"><BookOpen size={14} />A GENTLE LIBRARY</span>} />
      {error && <div className="info-banner article-error" role="status">{error}</div>}
      {article ? (
        <div className="article-reader">
          <button className="text-link" onClick={() => setArticle(null)}><ChevronLeft size={16} /> Back to the nook</button>
          <div className={`article-cover ${article.color}`}><FeaturedIcon size={48} strokeWidth={1.3} /><span>{article.category}</span></div>
          <div className="article-body">
            <div className="eyebrow"><span />{article.read?.toUpperCase()}</div>
            <h1>{article.title}</h1>
            <p className="article-lede">{article.text}</p>
            {(article.content || []).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            <div className="article-disclaimer"><CircleHelp size={16} /> This article is for general education and isn’t a substitute for advice from a qualified healthcare professional.</div>
          </div>
        </div>
      ) : (
        <>
          {featured && <div className="feature-article" onClick={() => setArticle(featured)} role="button" tabIndex="0" onKeyDown={(event) => event.key === 'Enter' && setArticle(featured)}>
            <div className="feature-copy"><span className="feature-tag"><Sparkles size={13} /> A GOOD PLACE TO START</span><h2>Understanding your body<br />can start with kindness.</h2><p>Explore gentle, evidence-aware reading at your own pace.</p><button className="feature-button">Read our featured guide <ArrowRight size={15} /></button></div>
            <div className="feature-art"><div className="feature-sun" /><div className="feature-flower">✿</div><div className="feature-leaf">❋</div><span>LEARN · NOTICE · GROW</span></div>
          </div>}
          <div className="library-heading"><div><div className="eyebrow"><span />THE LIBRARY</div><h2>Find what speaks to you</h2></div><div className="search-box"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search the library" /></div></div>
          <div className="filter-row">{categories.map((item) => <button key={item} className={category === item ? 'active' : ''} onClick={() => setCategory(item)}>{item}</button>)}</div>
          {loading ? <div className="empty-entries">Loading articles…</div> : <div className="article-grid">{filtered.map((item) => <ArticleCard key={item.slug} item={item} onClick={() => setArticle(item)} />)}{!filtered.length && !error && <div className="empty-entries">No reads found. Try a different search.</div>}</div>}
          <div className="learn-note"><ShieldCheck size={16} /> Our library shares general information to discuss with your healthcare provider.</div>
        </>
      )}
    </div>
  )
}

export default LearnPage
