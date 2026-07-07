import { motion, AnimatePresence } from 'framer-motion'
import { Hand, X } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function RaiseHandNotification({ raisedHands, isHost, onLowerHand, onLowerAllHands }) {
  if (raisedHands.length === 0) return null

  return (
    <div className="fixed top-20 right-4 z-40 space-y-2">
      <AnimatePresence>
        {raisedHands.map((hand) => (
          <motion.div
            key={hand.userId}
            initial={{ x: 300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 300, opacity: 0 }}
            className="bg-card/90 backdrop-blur-xl border border-yellow-500/30 rounded-2xl p-4 shadow-2xl min-w-[260px]"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-3">
                <motion.div
                  animate={{ rotate: [0, 20, 0, -20, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  className="w-10 h-10 bg-yellow-500/20 rounded-xl flex items-center justify-center border border-yellow-500/30"
                >
                  <Hand className="w-5 h-5 text-yellow-400" />
                </motion.div>
                <div>
                  <p className="text-sm font-medium">{hand.name}</p>
                  <p className="text-xs text-yellow-400">Raised hand</p>
                </div>
              </div>
              {isHost && (
                <button
                  onClick={() => onLowerHand(hand.userId)}
                  className="p-1 rounded-lg hover:bg-white/5 text-muted-foreground hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            
            {isHost && (
              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10 rounded-xl"
                onClick={() => onLowerHand(hand.userId)}
              >
                Lower Hand
              </Button>
            )}
          </motion.div>
        ))}

        {isHost && raisedHands.length > 1 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Button
              variant="outline"
              size="sm"
              className="w-full border-white/10 text-muted-foreground hover:bg-white/5 rounded-xl"
              onClick={onLowerAllHands}
            >
              Lower All Hands ({raisedHands.length})
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}