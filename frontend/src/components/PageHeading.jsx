// Reuses the same page title, description, and optional action across sections.
function SectionTitle({ eyebrow, title, text, action }) { return <div className="section-title"><div><div className="eyebrow"><span />{eyebrow}</div><h1>{title}</h1>{text && <p>{text}</p>}</div>{action}</div> }

export default SectionTitle
