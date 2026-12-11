import { AnimatePresence, motion } from 'framer-motion'
import { Check } from 'lucide-react'

// Animates a short success or status notification into view.
function Toast({ message }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div className="toast" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
          <Check size={17} />{message}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default Toast
