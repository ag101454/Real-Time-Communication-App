import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Smile, X } from 'lucide-react'

const EMOJI_LIST = [
  { emoji: '👍', label: 'Thumbs Up' },
  { emoji: '❤️', label: 'Heart' },
  { emoji: '😂', label: 'Laugh' },
  { emoji: '🎉', label: 'Celebrate' },
  { emoji: '👏', label: 'Clap' },
  { emoji: '🔥', label: 'Fire' },
  { emoji: '💯', label: '100' },
  { emoji: '🚀', label: 'Rocket' },
  { emoji: '👋', label: 'Wave' },
  { emoji: '🤔', label: 'Think' },
  { emoji: '😮', label: 'Wow' },
  { emoji: '✅', label: 'Check' }
]

function FloatingEmoji({ emoji, x, y, id }) {
  return (
    <motion.div
      initial={{ opacity: 1, scale: 0.5, y: 0 }}
      animate={{ opacity: 0, scale: 1.5, y: -120 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1.5, ease: 'easeOut' }}
      className="absolute pointer-events-none z-50 text-4xl"
      style={{ left: x, top: y }}
    >
      {emoji}
    </motion.div>
  )
}

export default function EmojiReactions({ socket, roomId, isOpen, onClose, userName }) {
  const [floatingEmojis, setFloatingEmojis] = useState([])
  const [recentEmojis, setRecentEmojis] = useState([])

  useEffect(() => {
    if (!socket) return

    socket.on('emoji-reaction', ({ emoji, userName, x, y }) => {
      const id = Date.now() + Math.random()
      setFloatingEmojis(prev => [...prev, { id, emoji, x, y }])
      
      // Add to recent
      setRecentEmojis(prev => [{
        id,
        emoji,
        userName,
        time: new Date().toLocaleTimeString()
      }, ...prev].slice(0, 20))

      // Remove floating emoji after animation
      setTimeout(() => {
        setFloatingEmojis(prev => prev.filter(e => e.id !== id))
      }, 2000)
    })

    return () => {
      socket.off('emoji-reaction')
    }
  }, [socket])

  const sendEmoji = (emoji) => {
    if (!socket) return
    
    // Random position for floating emoji
    const x = Math.random() * 60 + 20 // 20% to 80% of screen width
    const y = Math.random() * 40 + 30 // 30% to 70% of screen height
    
    socket.emit('emoji-reaction', {
      roomId,
      emoji,
      userName: userName || 'You',
      x,
      y
    })

    // Also add locally
    const id = Date.now() + Math.random()
    setFloatingEmojis(prev => [...prev, { id, emoji, x, y }])
    setRecentEmojis(prev => [{
      id,
      emoji,
      userName: 'You',
      time: new Date().toLocaleTimeString()
    }, ...prev].slice(0, 20))
    
    setTimeout(() => {
      setFloatingEmojis(prev => prev.filter(e => e.id !== id))
    }, 2000)

    // Close panel after sending emoji
    onClose()
  }

  if (!isOpen) return null

  return (
    <>
      {/* Floating Emojis */}
      {floatingEmojis.map(({ id, emoji, x, y }) => (
        <FloatingEmoji key={id} emoji={emoji} x={`${x}%`} y={`${y}%`} id={id} />
      ))}

      {/* Emoji Panel */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 bg-card border border-white/10 rounded-2xl shadow-2xl backdrop-blur-xl p-3"
      >
        <div className="flex items-center justify-between mb-3 px-1">
          <h3 className="text-sm font-medium">Reactions</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/5 text-muted-foreground hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Emoji Grid */}
        <div className="grid grid-cols-6 gap-1 mb-3">
          {EMOJI_LIST.map(({ emoji, label }) => (
            <motion.button
              key={emoji}
              whileHover={{ scale: 1.3 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => sendEmoji(emoji)}
              className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-white/5 text-xl transition-colors"
              title={label}
            >
              {emoji}
            </motion.button>
          ))}
        </div>

        {/* Recent Reactions */}
        {recentEmojis.length > 0 && (
          <div className="border-t border-white/5 pt-2">
            <div className="flex items-center gap-2 flex-wrap max-h-20 overflow-y-auto">
              {recentEmojis.slice(0, 15).map(({ id, emoji, userName }) => (
                <motion.div
                  key={id}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="flex items-center gap-1 bg-white/5 rounded-full px-2 py-1 text-xs"
                >
                  <span className="text-sm">{emoji}</span>
                  <span className="text-muted-foreground">{userName}</span>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </>
  )
}