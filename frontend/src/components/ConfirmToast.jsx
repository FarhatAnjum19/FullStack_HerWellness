import { AnimatePresence, motion } from 'framer-motion'
import { Heart, Trash2, X } from 'lucide-react'

// Shows an animated confirmation prompt before a user removes saved information.
function ConfirmToast({ confirmation, onCancel, onConfirm }) {
  return (
    <AnimatePresence>
      {confirmation && <motion.div className="confirm-toast-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) onCancel() }}>
        <motion.section className="confirm-toast" role="alertdialog" aria-modal="true" aria-labelledby="confirm-toast-title" aria-describedby="confirm-toast-message" initial={{ opacity: 0, y: 22, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.98 }} transition={{ duration: 0.2 }}>
          <button className="confirm-toast-close" onClick={onCancel} aria-label="Cancel"><X size={17} /></button>
          <div className="confirm-toast-icon"><Heart size={19} fill="currentColor" /></div>
          <h2 id="confirm-toast-title">{confirmation.title || 'A gentle check before we continue'}</h2>
          <p id="confirm-toast-message">{confirmation.message}</p>
          <div className="confirm-toast-actions"><button className="confirm-keep-btn" onClick={onCancel}>{confirmation.cancelText || 'Keep it'}</button><button className="confirm-delete-btn" onClick={onConfirm}><Trash2 size={15} />{confirmation.confirmText || 'Yes, delete'}</button></div>
        </motion.section>
      </motion.div>}
    </AnimatePresence>
  )
}

export default ConfirmToast
