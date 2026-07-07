import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  Clock, Users, Check, X, Video, Leaf, Shield, Eye, EyeOff
} from 'lucide-react'

export default function WaitingRoom({ 
  socket, 
  roomId, 
  user, 
  isHost, 
  onJoin, 
  onClose 
}) {
  const [waitingParticipants, setWaitingParticipants] = useState([])
  const [approvedParticipants, setApprovedParticipants] = useState([])
  const [rejectedParticipants, setRejectedParticipants] = useState([])
  const [customMessage, setCustomMessage] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [password, setPassword] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [isAdmitted, setIsAdmitted] = useState(false)
  const [waitingMessage, setWaitingMessage] = useState(
    'Please wait while the host lets you in...'
  )

  useEffect(() => {
    if (!socket) return

    // Listen for waiting room events
    socket.on('waiting-participant', ({ participant }) => {
      setWaitingParticipants(prev => {
        if (prev.find(p => p.id === participant.id)) return prev
        return [...prev, participant]
      })
    })

    socket.on('participant-approved', ({ participantId }) => {
      const participant = waitingParticipants.find(p => p.id === participantId)
      if (participant) {
        setApprovedParticipants(prev => [...prev, participant])
        setWaitingParticipants(prev => prev.filter(p => p.id !== participantId))
      }
    })

    socket.on('participant-rejected', ({ participantId }) => {
      const participant = waitingParticipants.find(p => p.id === participantId)
      if (participant) {
        setRejectedParticipants(prev => [...prev, participant])
        setWaitingParticipants(prev => prev.filter(p => p.id !== participantId))
      }
    })

    socket.on('you-are-approved', () => {
      setIsAdmitted(true)
      setTimeout(() => {
        onJoin()
      }, 1000)
    })

    socket.on('you-are-rejected', () => {
      setWaitingMessage('Your request to join was declined by the host.')
    })

    socket.on('waiting-message-updated', ({ message }) => {
      setWaitingMessage(message)
    })

    // If this user is joining, notify the host
    if (!isHost) {
      socket.emit('request-to-join', {
        roomId,
        participant: {
          id: socket.id,
          name: user?.user_metadata?.name || user?.email || 'Guest',
          email: user?.email || '',
          avatar: ''
        }
      })
    }

    return () => {
      socket.off('waiting-participant')
      socket.off('participant-approved')
      socket.off('participant-rejected')
      socket.off('you-are-approved')
      socket.off('you-are-rejected')
      socket.off('waiting-message-updated')
    }
  }, [socket, roomId, user, isHost, onJoin])

  const approveParticipant = (participantId) => {
    if (!socket) return
    socket.emit('approve-participant', { roomId, participantId })
  }

  const rejectParticipant = (participantId) => {
    if (!socket) return
    socket.emit('reject-participant', { roomId, participantId })
  }

  const approveAll = () => {
    waitingParticipants.forEach(p => approveParticipant(p.id))
  }

  const updateWaitingMessage = () => {
    if (!socket) return
    socket.emit('update-waiting-message', { roomId, message: customMessage })
  }

  const handleSubmitPassword = (e) => {
    e.preventDefault()
    // Here you would verify the password with the server
    if (password.length < 3) {
      setPasswordError('Please enter a valid password')
      return
    }
    // For now, just join
    onJoin()
  }

  const getInitials = (name) => {
    return name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?'
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-card border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-lime-500/10 to-emerald-500/10 p-6 border-b border-white/5">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-lime-400 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-lime-500/25">
              {isHost ? <Shield className="w-6 h-6 text-black" /> : <Clock className="w-6 h-6 text-black" />}
            </div>
            <div>
              <h2 className="text-xl font-bold font-display">
                {isHost ? 'Waiting Room' : 'Joining Meeting'}
              </h2>
              <p className="text-sm text-muted-foreground">
                {isHost 
                  ? `${waitingParticipants.length} participant(s) waiting`
                  : 'Please wait to be admitted'
                }
              </p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {isHost ? (
            /* ---- Host View ---- */
            <div className="space-y-4">
              {/* Custom Message */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Waiting Room Message</label>
                <div className="flex gap-2">
                  <Input
                    value={customMessage}
                    onChange={(e) => setCustomMessage(e.target.value)}
                    placeholder="Welcome! The host will let you in soon..."
                    className="flex-1 h-10 bg-white/5 border-white/10 rounded-xl text-sm"
                  />
                  <Button
                    onClick={updateWaitingMessage}
                    size="sm"
                    className="bg-gradient-to-r from-lime-400 to-emerald-500 text-black"
                  >
                    Update
                  </Button>
                </div>
              </div>

              {/* Waiting List */}
              {waitingParticipants.length > 0 ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-medium">Waiting to Join</h3>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={approveAll}
                      className="text-lime-400 hover:text-lime-300 text-xs"
                    >
                      Admit All
                    </Button>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {waitingParticipants.map((participant) => (
                      <motion.div
                        key={participant.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5"
                      >
                        <div className="flex items-center space-x-3">
                          <Avatar className="w-8 h-8">
                            <AvatarFallback className="text-xs bg-gradient-to-br from-lime-400 to-emerald-500 text-black font-bold">
                              {getInitials(participant.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium">{participant.name}</p>
                            <p className="text-xs text-muted-foreground">{participant.email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => approveParticipant(participant.id)}
                            className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 transition-colors"
                            title="Admit"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => rejectParticipant(participant.id)}
                            className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors"
                            title="Reject"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No one is waiting right now</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Participants will appear here when they try to join
                  </p>
                </div>
              )}

              {/* Approved List */}
              {approvedParticipants.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-medium text-emerald-400">Admitted</h3>
                  <div className="space-y-1">
                    {approvedParticipants.map((p) => (
                      <div key={p.id} className="flex items-center space-x-2 text-sm text-muted-foreground">
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span>{p.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-white/5">
                <Button variant="outline" onClick={onClose} className="border-white/10">
                  Close
                </Button>
                <Button 
                  onClick={onJoin} 
                  className="bg-gradient-to-r from-lime-400 to-emerald-500 text-black"
                >
                  <Video className="w-4 h-4 mr-2" />Join Meeting
                </Button>
              </div>
            </div>
          ) : (
            /* ---- Participant View ---- */
            <div className="text-center space-y-6">
              {isAdmitted ? (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="space-y-4"
                >
                  <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto">
                    <Check className="w-10 h-10 text-emerald-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-emerald-400">You're in!</h3>
                  <p className="text-sm text-muted-foreground">Joining the meeting now...</p>
                </motion.div>
              ) : (
                <>
                  <motion.div
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="w-20 h-20 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto"
                  >
                    <Clock className="w-10 h-10 text-yellow-400" />
                  </motion.div>
                  <div>
                    <h3 className="text-lg font-semibold">Waiting for Host</h3>
                    <p className="text-sm text-muted-foreground mt-2">{waitingMessage}</p>
                  </div>
                  <div className="flex justify-center gap-2">
                    <div className="w-2 h-2 bg-lime-400 rounded-full animate-bounce" style={{ animationDelay: '0s' }} />
                    <div className="w-2 h-2 bg-lime-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                    <div className="w-2 h-2 bg-lime-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />
                  </div>

                  {/* Password Entry */}
                  <form onSubmit={handleSubmitPassword} className="space-y-3 pt-4">
                    <div className="relative">
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value)
                          setPasswordError('')
                        }}
                        placeholder="Enter meeting password (if required)"
                        className="h-11 bg-white/5 border-white/10 rounded-xl pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {passwordError && (
                      <p className="text-xs text-red-400">{passwordError}</p>
                    )}
                    <Button type="submit" className="w-full bg-gradient-to-r from-lime-400 to-emerald-500 text-black">
                      Join Meeting
                    </Button>
                  </form>

                  <button
                    onClick={onClose}
                    className="text-sm text-muted-foreground hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}