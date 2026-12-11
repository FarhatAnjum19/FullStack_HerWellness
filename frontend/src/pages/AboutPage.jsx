import { Heart, Leaf, LockKeyhole, Sparkles } from 'lucide-react'
import SectionTitle from '../components/PageHeading'

const values = [
  { icon: Heart, title: 'Make room for how you feel', text: 'Mood and symptom check-ins offer a gentle place to notice what is happening, without judgment.' },
  { icon: Leaf, title: 'Notice your own patterns', text: 'A private cycle journal helps you keep the dates and notes you choose to record in one place.' },
  { icon: Sparkles, title: 'Move and breathe at your pace', text: 'Use yoga, meditation, the learning nook, and meal ideas to build a gentle daily ritual.' },
]

// Explains the purpose and care principles behind HerWellness.
function AboutPage() {
  return (
    <div className="about-page">
      <SectionTitle eyebrow="ABOUT HERWELLNESS" title="Care that starts by 
      listening." text="A calmer space to understand your wellbeing, one 
      small step at a time." action={<span className="data-label">
      <Heart size={14} />OUR STORY</span>} />
      <section className="about-hero">
        <div className="about-hero-copy"><span className="about-kicker">
          <Sparkles size={13} />MADE WITH CARE</span><h2>Wellbeing is personal.
            <br />Your space should be, too.</h2><p>HerWellness was created 
              to bring cycle awareness, emotional reflection, and approachable 
              learning together in one supportive place for people navigating PCOS or 
              PCOD.</p></div>
        <div className="about-hero-art" aria-hidden="true">
          <div className="about-sun" /><div className="about-flower">✿</div>
          <div className="about-orbit" /><span>A LITTLE MORE YOU</span></div>
      </section>
      <section className="about-story card"><div className="eyebrow">
        <span />WHY WE CREATED THIS SPACE</div><h2>You shouldn’t have to 
          figure everything out all at once.</h2><p>Questions about cycles,
              changing moods, and everyday wellbeing can feel like a lot to
              hold. We made HerWellness as a gentle place to record what
              matters to you, find supportive ideas, and explore general 
              information at your own pace.</p><p>There is no perfect way 
              to use this space. Start with one note, one question, or 
              simply take a breath.</p></section>
      <section className="about-values"><div className="about-values-heading">
        <div className="eyebrow"><span />WHAT YOU’LL FIND HERE</div>
        <h2>Small tools for your everyday wellbeing.</h2></div>
        <div className="about-values-grid">
          {values.map(({ icon: Icon, title, text }) => <article 
          className="card about-value-card" key={title}><span><Icon size={20} />
          </span><h3>{title}</h3><p>{text}</p></article>)}</div>
        </section>
        <section className="about-promise"><span><LockKeyhole size={18} />
        </span><div><h3>A gentle, honest promise</h3>
        <p>Your personal entries are for your reflection. HerWellness 
        offers general wellness support and education; it does not diagnose 
        conditions or replace care from a qualified healthcare professional.
        </p></div></section>
    </div>
  )
}

export default AboutPage
