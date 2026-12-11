// import { useEffect, useState } from 'react'
// import { Leaf, Pause, Play, RotateCcw, Sparkles } from 'lucide-react'
// import SectionTitle from '../components/PageHeading'

// const practices = [
//   { name: 'Morning Ease', detail: 'Gentle mobility', duration: 10, tone: 'peach', focus: 'Wake up slowly with neck rolls, seated twists, and easy breathing.' },
//   { name: 'Root & Restore', detail: 'Grounding flow', duration: 15, tone: 'lilac', focus: 'Settle into supported poses that create steadiness and calm.' },
//   { name: 'Evening Unwind', detail: 'Restful yoga', duration: 20, tone: 'sage', focus: 'Release the day with long stretches and slow, quiet breath.' },
// ]

// function YogaPage() {
//   const [selected, setSelected] = useState(practices[0])
//   const [seconds, setSeconds] = useState(practices[0].duration * 60)
//   const [running, setRunning] = useState(false)

//   useEffect(() => {
//     if (!running) return undefined
//     const timer = window.setInterval(() => {
//       setSeconds((current) => {
//         if (current <= 1) {
//           setRunning(false)
//           return 0
//         }
//         return current - 1
//       })
//     }, 1000)
//     return () => window.clearInterval(timer)
//   }, [running])

//   function choosePractice(practice) {
//     setSelected(practice)
//     setSeconds(practice.duration * 60)
//     setRunning(false)
//   }

//   function resetTimer() {
//     setRunning(false)
//     setSeconds(selected.duration * 60)
//   }

//   const minutes = String(Math.floor(seconds / 60)).padStart(2, '0')
//   const remainder = String(seconds % 60).padStart(2, '0')

//   return (
//     <div className="yoga-page">
//       <SectionTitle eyebrow="YOGA & MEDITATION" title="Move softly. Breathe deeply." text="A calm practice for every pace, mood, and moment." action={<span className="data-label"><i />YOUR DAILY PAUSE</span>} />

//       <section className="yoga-hero card">
//         <div className="yoga-hero-copy">
//           <span className="eyebrow"><span />TODAY’S GENTLE PRACTICE</span>
//           <h2>{selected.name}</h2>
//           <p>{selected.focus}</p>
//           <div className="yoga-meta"><span><Leaf size={14} /> {selected.detail}</span><span>{selected.duration} minutes</span></div>
//         </div>
//         <div className="yoga-illustration" aria-hidden="true">
//           <div className="yoga-sun" />
//           <div className="yoga-figure"><i /><b /><span /></div>
//           <div className="yoga-ground" />
//         </div>
//       </section>

//       <div className="yoga-layout">
//         <section className="yoga-practices">
//           <div className="card-head yoga-section-head"><div><div className="eyebrow"><span />CHOOSE A PRACTICE</div><h3>What do you need today?</h3></div></div>
//           <div className="practice-list">
//             {practices.map((practice) => (
//               <button className={`practice-row ${selected.name === practice.name ? 'active' : ''}`} key={practice.name} onClick={() => choosePractice(practice)}>
//                 <span className={`practice-art ${practice.tone}`}><Leaf size={20} /></span>
//                 <span className="practice-copy"><b>{practice.name}</b><small>{practice.detail}</small></span>
//                 <span className="practice-duration">{practice.duration} min</span>
//               </button>
//             ))}
//           </div>
//         </section>

//         <aside className="meditation-card card">
//           <div className="meditation-top"><div className="eyebrow"><span />MINDFUL TIMER</div><Sparkles size={18} /></div>
//           <div className={`breathing-orb ${running ? 'is-running' : ''}`}><span>{minutes}:{remainder}</span></div>
//           <h3>{running ? 'Stay with the breath' : seconds === 0 ? 'Practice complete' : 'Your quiet minute'}</h3>
//           <p>{running ? 'Inhale gently, and let the breath return naturally.' : 'Settle in. No pace to keep, and nowhere to be.'}</p>
//           <div className="timer-actions">
//             <button className="primary-btn" type="button" onClick={() => seconds === 0 ? resetTimer() : setRunning((value) => !value)}>
//               {running ? <Pause size={16} /> : <Play size={16} />}
//               {running ? 'Pause' : seconds === 0 ? 'Start again' : 'Begin'}
//             </button>
//             <button className="icon-btn timer-reset" type="button" onClick={resetTimer} aria-label="Reset timer" title="Reset timer"><RotateCcw size={17} /></button>
//           </div>
//         </aside>
//       </div>

//       <section className="breathing-guide card">
//         <div><span className="eyebrow"><span />BREATHE WITH US</span><h3>A simple 4–4 breath</h3></div>
//         <div className="breath-steps"><span><b>01</b><p>Inhale</p><small>4 counts</small></span><i /><span><b>02</b><p>Exhale</p><small>4 counts</small></span></div>
//         <p className="breath-caution">Keep your breath comfortable. Stop if you feel dizzy or strained.</p>
//       </section>
//     </div>
//   )
// }

// export default YogaPage





import { useEffect, useState } from 'react'
import {
  Leaf,
  Pause,
  Play,
  RotateCcw,
  ArrowLeft,
  ArrowRight,
  X,
  CheckCircle
} from 'lucide-react'
import SectionTitle from '../components/PageHeading'

// Automatically load images from src/assets/
const yogaImages = import.meta.glob('../assets/*', {
  eager: true,
  query: '?url',
  import: 'default'
})

// Get the image URL using its filename
function getYogaImage(image) {
  if (!image) return ''

  // Already an imported image URL
  if (image.startsWith('/assets/') || image.startsWith('data:')) {
    return image
  }

  return yogaImages[`../assets/${image}`] || ''
}

const practices = [
  {
    name: 'Morning Ease',
    detail: 'Gentle mobility',
    duration: 10,
    tone: 'peach',
    focus: 'Wake up slowly with gentle movements and easy breathing.',
    steps: [
      {
        name: 'Mountain Pose (Tadasana)',
        time: 60,
        image: 'mountain-pose.png',
        instruction: 'Stand tall with feet grounded, arms relaxed and shoulders soft. Breathe naturally.'
      },
      {
        name: 'Neck Rolls',
        time: 60,
        image: 'neck-rolls.png',
        instruction: 'Gently move your head from side to side. Avoid forcing your neck.'
      },
      {
        name: 'Cat-Cow Pose (Marjaryasana-Bitilasana)',
        time: 120,
        image: 'cat-cow-pose.png',
        instruction: 'On your hands and knees, gently arch and round your back with your breath.'
      },
      {
        name: 'Standing Forward Bend (Uttanasana)',
        time: 120,
        image: 'standing-forward-bend.png',
        instruction: 'Bend forward gently from your hips. Keep your knees slightly bent if needed.'
      },
      {
        name: 'Seated Twist',
        time: 120,
        image: 'seated-twist.png',
        instruction: 'Sit comfortably and gently rotate your upper body to each side.'
      },
      {
        name: 'Easy Seated Breathing',
        time: 120,
        image: 'easy-seated-breathing.png',
        instruction: 'Sit comfortably, relax your shoulders and take slow, comfortable breaths.'
      }
    ]
  },
  {
    name: 'Root & Restore',
    detail: 'Grounding flow',
    duration: 15,
    tone: 'lilac',
    focus: 'Settle into supported poses that create steadiness and calm.',
    steps: [
      {
        name: 'Child’s Pose (Balasana)',
        time: 120,
        image: 'childs-pose.png',
        instruction: 'Rest your hips towards your heels and extend your arms forward.'
      },
      {
        name: 'Butterfly Pose (Baddha Konasana)',
        time: 120,
        image: 'butterfly-pose.png',
        instruction: 'Bring the soles of your feet together and relax your knees towards the floor.'
      },
      {
        name: 'Bound Angle Forward Bend',
        time: 120,
        image: 'bound-angle-forward-bend.png',
        instruction: 'From butterfly pose, gently lean forward without forcing your stretch.'
      },
      {
        name: 'Cobra Pose (Bhujangasana)',
        time: 120,
        image: 'cobra-pose.png',
        instruction: 'Lie on your stomach and gently lift your chest without straining your lower back.'
      },
      {
        name: 'Supine Twist',
        time: 120,
        image: 'supine-twist.png',
        instruction: 'Lie on your back and gently lower your knees to one side, then the other.'
      },
      {
        name: 'Relaxation Pose (Savasana)',
        time: 180,
        image: 'savasana.png',
        instruction: 'Lie comfortably, release tension and breathe naturally.'
      }
    ]
  },
  {
    name: 'Evening Unwind',
    detail: 'Restful yoga',
    duration: 20,
    tone: 'sage',
    focus: 'Release the day with gentle stretches and slow, quiet breathing.',
    steps: [
      {
        name: 'Easy Seated Pose (Sukhasana)',
        time: 120,
        image: 'easy-seated-pose.png',
        instruction: 'Sit comfortably and allow your body to settle.'
      },
      {
        name: 'Seated Side Stretch',
        time: 120,
        image: 'seated-side-stretch.png',
        instruction: 'Raise one arm and gently stretch to the opposite side. Repeat on both sides.'
      },
      {
        name: 'Cat-Cow Pose',
        time: 180,
        image: 'cat-cow-pose.png',
        instruction: 'Move slowly between a rounded and gently arched spine.'
      },
      {
        name: 'Legs Up the Wall (Viparita Karani)',
        time: 180,
        image: 'legs-up-wall.png',
        instruction: 'Lie on your back and rest your legs against a wall or raised support.'
      },
      {
        name: 'Reclining Butterfly Pose',
        time: 180,
        image: 'reclining-butterfly.png',
        instruction: 'Lie on your back with the soles of your feet together, using cushions for support if needed.'
      },
      {
        name: 'Corpse Pose (Savasana)',
        time: 240,
        image: 'savasana.png',
        instruction: 'Relax your whole body and allow your breathing to return to its natural rhythm.'
      }
    ]
  },
  {
    name: 'Butterfly Stretch',
    detail: 'Hip opening',
    duration: 8,
    tone: 'peach',
    focus: 'A gentle seated hip-opening practice.',
    steps: [
      {
        name: 'Butterfly Pose',
        time: 120,
        image: 'butterfly-pose.png',
        instruction: 'Sit with the soles of your feet together. Relax your knees without pushing them down.'
      },
      {
        name: 'Butterfly Forward Bend',
        time: 120,
        image: 'bound-angle-forward-bend.png',
        instruction: 'Lean forward gently while keeping your back comfortable.'
      },
      {
        name: 'Seated Wide Leg Stretch',
        time: 120,
        image: 'seated-wide-leg-stretch.png',
        instruction: 'Open your legs comfortably and lean forward only as far as feels easy.'
      },
      {
        name: 'Easy Seated Pose',
        time: 120,
        image: 'easy-seated-pose.png',
        instruction: 'Sit upright, relax and breathe slowly.'
      }
    ]
  },
  {
    name: 'Cat-Cow Flow',
    detail: 'Spinal mobility',
    duration: 5,
    tone: 'lilac',
    focus: 'A gentle movement practice for your back and spine.',
    steps: [
      {
        name: 'Tabletop Position',
        time: 60,
        image: 'tabletop-pose.png',
        instruction: 'Come onto your hands and knees with your wrists under your shoulders.'
      },
      {
        name: 'Cat Pose',
        time: 60,
        image: 'cat-pose.png',
        instruction: 'Round your back gently and allow your head to relax.'
      },
      {
        name: 'Cow Pose',
        time: 60,
        image: 'cow-pose.png',
        instruction: 'Gently arch your back and lift your chest without compressing your neck.'
      },
      {
        name: 'Child’s Pose',
        time: 120,
        image: 'childs-pose.png',
        instruction: 'Finish by resting comfortably in child’s pose.'
      }
    ]
  },
  {
    name: 'Meditation',
    detail: 'Mindful breathing',
    duration: 10,
    tone: 'sage',
    focus: 'Take a quiet moment to relax and focus on your breathing.',
    steps: [
      {
        name: 'Easy Seated Pose',
        time: 180,
        image: 'easy-seated-pose.png',
        instruction: 'Sit comfortably with your back relaxed and hands resting on your knees.'
      },
      {
        name: 'Mindful Breathing',
        time: 240,
        image: 'mindful-breathing.png',
        instruction: 'Notice each breath without trying to control it.'
      },
      {
        name: 'Gratitude Meditation',
        time: 180,
        image: 'gratitude-meditation.png',
        instruction: 'Think of one small thing you appreciate today.'
      }
    ]
  }
]

function formatTime(seconds) {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

function YogaPage() {
  const [selected, setSelected] = useState(null)
  const [stepIndex, setStepIndex] = useState(0)
  const [seconds, setSeconds] = useState(0)
  const [running, setRunning] = useState(false)
  const [completed, setCompleted] = useState(false)

  const currentStep = selected?.steps[stepIndex]

  // Countdown timer
  useEffect(() => {
    if (!running) return

    const timer = window.setInterval(() => {
      setSeconds(current => Math.max(0, current - 1))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [running])

  // Stop timer when it reaches zero
  useEffect(() => {
    if (running && seconds === 0) {
      setRunning(false)
    }
  }, [seconds, running])

  function startPractice(practice) {
    setSelected(practice)
    setStepIndex(0)
    setSeconds(practice.steps[0].time)
    setCompleted(false)
    setRunning(true)
  }

  function nextStep() {
    if (!selected) return

    if (stepIndex < selected.steps.length - 1) {
      const nextIndex = stepIndex + 1

      setStepIndex(nextIndex)
      setSeconds(selected.steps[nextIndex].time)
      setRunning(true)
    } else {
      setRunning(false)
      setSeconds(0)
      setCompleted(true)
    }
  }

  function stopPractice() {
    setRunning(false)
  }

  function resumePractice() {
    if (seconds > 0) {
      setRunning(true)
    }
  }

  function resetStep() {
    if (!currentStep) return

    setRunning(false)
    setSeconds(currentStep.time)
  }

  function exitPractice() {
    setRunning(false)
    setSelected(null)
    setStepIndex(0)
    setSeconds(0)
    setCompleted(false)
  }

  // Guided yoga session
  if (selected) {
    return (
      <div className="yoga-page">

        <div className="yoga-session-top">
          <button
            className="icon-btn"
            type="button"
            onClick={exitPractice}
          >
            <ArrowLeft size={16} /> Exit
          </button>

          <span className="eyebrow">YOUR GUIDED PRACTICE</span>

          <button
            className="icon-btn"
            type="button"
            onClick={exitPractice}
            aria-label="Exit session"
          >
            <X size={16} />
          </button>
        </div>

        {completed ? (
          <section className="yoga-session-card card yoga-completed">
            <CheckCircle size={48} />
            <h2>Beautiful work!</h2>
            <p>You have completed {selected.name}.</p>

            <button
              className="primary-btn"
              type="button"
              onClick={exitPractice}
            >
              Finish practice
            </button>
          </section>
        ) : (
          <section className="yoga-session-card card">

            <div className="yoga-session-heading">
              <span className="eyebrow">
                {selected.name.toUpperCase()}
              </span>

              <span className="yoga-step-count">
                Pose {stepIndex + 1} of {selected.steps.length}
              </span>
            </div>

            <div className="yoga-progress">
              <span
                style={{
                  width: `${((stepIndex + 1) / selected.steps.length) * 100}%`
                }}
              />
            </div>

            {/* IMAGE LEFT / TIMER RIGHT */}
            <div className="yoga-session-layout">

              {/* LEFT SIDE - IMAGE AND INSTRUCTIONS */}
              <div className="yoga-session-visual">

                <div className="yoga-session-image">
                  {getYogaImage(currentStep.image) ? (
                    <img
                      src={getYogaImage(currentStep.image)}
                      alt={currentStep.name}
                      onError={(event) => {
                        event.currentTarget.style.display = 'none'
                      }}
                    />
                  ) : (
                    <div className="yoga-image-fallback">
                      <Leaf size={32} />
                      <span>Image not found: {currentStep.image}</span>
                    </div>
                  )}
                </div>

                <h2>{currentStep.name}</h2>

                <p className="yoga-step-instruction">
                  {currentStep.instruction}
                </p>

              </div>

              {/* RIGHT SIDE - TIMER AND CONTROLS */}
              <div className="yoga-session-timer">

                <span className="eyebrow">TIME REMAINING</span>

                <strong>{formatTime(seconds)}</strong>

                <div className="timer-actions">

                  {running ? (
                    <button
                      className="primary-btn"
                      type="button"
                      onClick={stopPractice}
                    >
                      <Pause size={15} /> Stop
                    </button>
                  ) : (
                    <button
                      className="primary-btn"
                      type="button"
                      onClick={resumePractice}
                      disabled={seconds === 0}
                    >
                      <Play size={15} /> Resume
                    </button>
                  )}

                  <button
                    className="icon-btn timer-reset"
                    type="button"
                    onClick={resetStep}
                    title="Reset pose timer"
                  >
                    <RotateCcw size={16} />
                  </button>

                </div>
              </div>
            </div>

            {/* BOTTOM NAVIGATION */}
            <div className="yoga-session-navigation">

              <button
                className="icon-btn"
                type="button"
                onClick={exitPractice}
              >
                <X size={14} /> Exit practice
              </button>

              <button
                className="primary-btn"
                type="button"
                onClick={nextStep}
              >
                {stepIndex === selected.steps.length - 1 ? 'Complete' : 'Next'}
                <ArrowRight size={15} />
              </button>

            </div>
          </section>
        )}
      </div>
    )
  }

  // Practice selection screen
  return (
    <div className="yoga-page">

      <SectionTitle
        eyebrow="YOGA & MEDITATION"
        title="Move softly. Breathe deeply."
        text="Choose a practice and follow your own gentle pace."
        action={
          <span className="data-label">
            <i /> YOUR DAILY PAUSE
          </span>
        }
      />

      <section className="yoga-hero card">

        <div className="yoga-hero-copy">
          <span className="eyebrow">
            <span /> A MOMENT FOR YOURSELF
          </span>

          <h2>Find your calm</h2>

          <p>
            Choose a guided yoga or meditation practice to begin.
          </p>

          <div className="yoga-meta">
            <span><Leaf size={14} /> Gentle movement</span>
            <span>Move at your own pace</span>
          </div>
        </div>

        <div className="yoga-illustration" aria-hidden="true">
          <div className="yoga-sun" />
          <div className="yoga-figure">
            <i />
            <b />
            <span />
          </div>
          <div className="yoga-ground" />
        </div>

      </section>

      <section className="yoga-practices">

        <div className="card-head yoga-section-head">
          <div>
            <div className="eyebrow">
              <span /> CHOOSE A PRACTICE
            </div>

            <h3>What do you need today?</h3>
          </div>
        </div>

        <div className="practice-list">
          {practices.map((practice) => (
            <button
              className="practice-row"
              key={practice.name}
              type="button"
              onClick={() => startPractice(practice)}
            >
              <span className={`practice-art ${practice.tone}`}>
                <Leaf size={20} />
              </span>

              <span className="practice-copy">
                <b>{practice.name}</b>
                <small>{practice.detail}</small>
              </span>

              <span className="practice-duration">
                {practice.duration} min
              </span>

              <Play size={17} />
            </button>
          ))}
        </div>
      </section>

      <section className="breathing-guide card">

        <div>
          <span className="eyebrow">
            <span /> BREATHE WITH US
          </span>

          <h3>A simple 4–4 breath</h3>
        </div>

        <div className="breath-steps">
          <span>
            <b>01</b>
            <p>Inhale</p>
            <small>4 counts</small>
          </span>

          <i />

          <span>
            <b>02</b>
            <p>Exhale</p>
            <small>4 counts</small>
          </span>
        </div>

        <p className="breath-caution">
          Keep your breath comfortable. Stop if you feel dizzy or strained.
        </p>

      </section>
    </div>
  )
}

export default YogaPage
