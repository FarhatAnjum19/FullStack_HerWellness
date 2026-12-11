import { useEffect, useMemo, useState } from 'react'
import { Apple, ArrowLeft, ArrowRight, Clock3, CookingPot, Heart, Leaf, Search, Sparkles, Utensils, X } from 'lucide-react'
import api from '../services/api'
import SectionTitle from '../components/PageHeading'
import builtInRecipes from '../data/mealRecipes.json'

const mealCategories = ['All ideas', 'Breakfast', 'Lunch', 'Dinner', 'Snack']

// Chooses a soft card color to match the recipe category.
const pictureClass = (category = '') => category === 'Breakfast' ? 'meal-lavender' : category === 'Lunch' ? 'meal-peach' : category === 'Dinner' ? 'meal-sage' : 'meal-blush'

// Chooses a simple icon to match the kind of recipe.
function MealIcon({ category }) {
  if (category === 'Snack') return <Apple size={38} strokeWidth={1.25} />
  if (category === 'Lunch') return <Leaf size={38} strokeWidth={1.25} />
  return <CookingPot size={38} strokeWidth={1.25} />
}

// Formats quantities without adding unnecessary decimal places.
const formatAmount = (value) => Number.isInteger(value) ? String(value) : Number(value.toFixed(2)).toString()

// Loads recipes and provides search, category filters, favourites, and recipe details.
function HealthyMealsPage({ announce }) {
  const [category, setCategory] = useState('All ideas')
  const [search, setSearch] = useState('')
  const [recipes, setRecipes] = useState([])
  const [favouriteIds, setFavouriteIds] = useState([])
  const [selectedMeal, setSelectedMeal] = useState(null)
  const [servings, setServings] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [catalogNotice, setCatalogNotice] = useState('')

  // Loads recipes allowed by the user's saved food preferences.
  useEffect(() => {
    let active = true
    api.get('/api/meals/recipes')
      .then(({ data }) => {
        if (!active) return
        setRecipes(Array.isArray(data.recipes) ? data.recipes : [])
        setFavouriteIds(data.favoriteIds || [])
      })
      .catch(() => {
        if (!active) return
        setRecipes(builtInRecipes.map((recipe, index) => ({ ...recipe, _id: `built-in-${index + 1}` })))
        setCatalogNotice('Showing built-in meal ideas. Food preferences and favourites need the live meal service; check ingredients against your needs.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  // Filters the loaded recipe list by category and entered search text.
  const filteredMeals = useMemo(() => recipes.filter((meal) =>
    (category === 'All ideas' || meal.category === category) &&
    `${meal.name} ${meal.description}`.toLowerCase().includes(search.toLowerCase()),
  ), [recipes, category, search])

  // Saves or removes a favourite while keeping its icon in sync with the API.
  async function toggleFavourite(recipe) {
    if (recipe._id.startsWith('built-in-')) return
    const wasSaved = favouriteIds.includes(recipe._id)
    setError('')
    setFavouriteIds((current) => wasSaved ? current.filter((id) => id !== recipe._id) : [...current, recipe._id])
    try {
      if (wasSaved) {
        await api.delete(`/api/meals/favourites/${recipe._id}`)
        announce?.('Removed from your favourites.')
      } else {
        await api.post('/api/meals/favourites', { recipeId: recipe._id })
        announce?.('Saved to your favourite meals.')
      }
    } catch (requestError) {
      setFavouriteIds((current) => wasSaved ? [...current, recipe._id] : current.filter((id) => id !== recipe._id))
      setError(requestError.response?.data?.message || 'That favourite could not be updated.')
    }
  }

  // Opens a recipe and starts its serving selector at one serving.
  function openRecipe(recipe) {
    setSelectedMeal(recipe)
    setServings(1)
  }

  // Renders a recipe card with its time, category, description, and save button.
  function renderRecipeCards(items) {
    if (!items.length) {
      return <div className="empty-entries meal-empty"><span>✧</span><p>{loading ? 'Gathering your meal ideas…' : 'No meals match that search. Try another ingredient or category.'}</p></div>
    }

    return <div className="meal-grid">{items.map((meal) => {
      const saved = favouriteIds.includes(meal._id)
      return <article className="meal-card meal-card-record" key={meal._id}>
        <div className={`meal-card-art ${pictureClass(meal.category)}`}>
          <span>{meal.category}</span><MealIcon category={meal.category} />
          <button type="button" className={`meal-favorite ${saved ? 'is-favorite' : ''}`} aria-label={saved ? 'Remove from favourites' : 'Save to favourites'} title={meal._id.startsWith('built-in-') ? 'Favourites need the meal service' : undefined} disabled={meal._id.startsWith('built-in-')} onClick={() => toggleFavourite(meal)}>
            <Heart size={17} fill={saved ? 'currentColor' : 'none'} />
          </button>
        </div>
        <button type="button" className="meal-card-main" onClick={() => openRecipe(meal)}>
          <div className="meal-card-copy">
            <div className="meal-time"><Clock3 size={12} />{(meal.preparationTime || 0) + (meal.cookingTime || 0)} min</div>
            <h3>{meal.name}</h3><p>{meal.description}</p>
            <span className="text-link">See the recipe <ArrowRight size={14} /></span>
          </div>
        </button>
      </article>
    })}</div>
  }

  // Shows the selected recipe, scaled ingredients, steps, and estimated nutrition.
  if (selectedMeal) {
    const ingredientScale = servings / (selectedMeal.servings || 1)
    return <div>
      <SectionTitle eyebrow="HEALTHY MEALS" title="A little inspiration for your table." text="Simple ideas you can make your own." action={<span className="data-label"><Utensils size={14} />MEAL IDEAS</span>} />
      <article className="meal-detail card">
        <button type="button" className="text-link meal-back" onClick={() => setSelectedMeal(null)}><ArrowLeft size={15} /> Back to meal ideas</button>
        <div className={`meal-detail-art ${pictureClass(selectedMeal.category)}`}><MealIcon category={selectedMeal.category} /><span>{selectedMeal.category}</span></div>
        <div className="meal-detail-copy">
          <div className="meal-time"><Clock3 size={13} /> Prep {selectedMeal.preparationTime || 0} min · cook {selectedMeal.cookingTime || 0} min</div>
          <h2>{selectedMeal.name}</h2><p>{selectedMeal.description}</p>
          {selectedMeal.reason && <div className="meal-swap"><Sparkles size={16} /><span><b>Why this may suit you</b>{selectedMeal.reason}</span></div>}
          <label className="meal-serving">Servings <input type="number" min="1" max="20" step="1" value={servings} onChange={(event) => setServings(Math.max(1, Number(event.target.value) || 1))} /></label>
          <div className="meal-detail-columns">
            <section><h3>What you’ll need</h3><ul>{(selectedMeal.ingredients || []).map((item) => <li key={`${item.name}-${item.unit}`}>{formatAmount(item.quantity * ingredientScale)} {item.unit} {item.name}</li>)}</ul></section>
            <section><h3>A simple way to make it</h3><ol>{(selectedMeal.preparationSteps || []).map((step, index) => <li key={`${index}-${step}`}>{step}</li>)}</ol></section>
          </div>
          <div className="meal-nutrition"><div className="eyebrow"><span />APPROXIMATE NUTRITION · {servings} SELECTED SERVING{servings === 1 ? '' : 'S'}</div>
            <div className="nutrition-chips">{[['Calories', 'calories', 'kcal'], ['Protein', 'protein', 'g'], ['Carbs', 'carbohydrates', 'g'], ['Fat', 'fat', 'g'], ['Fibre', 'fibre', 'g']].map(([label, key, unit]) => <span key={key}><b>{formatAmount(Number(selectedMeal.nutrition?.[key] || 0) * servings)}</b> {unit}<small>{label}</small></span>)}</div>
          </div>
        </div>
      </article>
      <p className="meal-disclaimer">Nutrition values are approximate estimates. These are general meal ideas, not a personal nutrition plan or treatment.</p>
    </div>
  }

  // Shows the meal introduction, search, category filters, and recipe cards.
  return <div>
    <SectionTitle eyebrow="NOURISHMENT, YOUR WAY" title="Healthy meals, made gentle." text="Everyday food inspiration that leaves room for your tastes, time, and traditions." action={<span className="data-label"><Utensils size={14} />MEAL IDEAS</span>} />
    {error && <div className="meal-error" role="alert"><span>{error}</span><button type="button" onClick={() => setError('')} aria-label="Dismiss"><X size={15} /></button></div>}
    {catalogNotice && <div className="info-banner" role="status">{catalogNotice}</div>}
    <section className="meal-hero">
      <div className="meal-hero-copy"><span className="meal-hero-tag"><Sparkles size={13} />A LITTLE INSPIRATION</span><h2>Good food can be<br />simple and satisfying.</h2><p>Explore flexible meal ideas. Keep what works for you and make easy swaps with what you have.</p></div>
      <div className="meal-hero-art" aria-hidden="true"><div className="meal-plate"><div className="plate-leaf">✿</div><span>nourish<br />gently</span></div><span className="meal-art-spark">✧</span><span className="meal-art-flower">✿</span></div>
    </section>
    <div className="meal-library-head"><div><div className="eyebrow"><span />THE MEAL NOOK</div><h2>Find something that sounds good</h2></div><label className="meal-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search meals" /></label></div>
    <div className="meal-filters" role="tablist" aria-label="Meal categories">{mealCategories.map((item) => <button type="button" role="tab" aria-selected={category === item} className={category === item ? 'active' : ''} key={item} onClick={() => setCategory(item)}>{item}</button>)}</div>
    {renderRecipeCards(filteredMeals)}
    <div className="meal-note"><Leaf size={16} /><p>There’s no single right way to eat. These are flexible ideas to adapt to your own needs and preferences.</p></div>
    <p className="meal-disclaimer">Meal ideas and nutrition figures are general estimates, not medical advice or a treatment. For significant allergies or special nutrition needs, consider guidance from a qualified professional.</p>
  </div>
}

export default HealthyMealsPage
