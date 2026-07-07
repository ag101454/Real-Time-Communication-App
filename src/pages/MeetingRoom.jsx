// ============================================================================
// IMPORTS
// ============================================================================
import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import { useSocket } from '@/hooks/useSocket'
import { useWebRTC } from '@/hooks/useWebRTC'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

// Feature Components
import Whiteboard from '@/components/whiteboard/Whiteboard'
import FileSharing from '@/components/meeting/FileSharing'
import RaiseHandNotification from '@/components/meeting/RaiseHandNotification'
import VirtualBackground from '@/components/meeting/VirtualBackground'
import ShareMeeting from '@/components/meeting/ShareMeeting'
import EmojiReactions from '@/components/meeting/EmojiReactions'
import WaitingRoom from '@/components/meeting/WaitingRoom'

// Icons
import {
  Mic, MicOff, Video, VideoOff, Phone, Monitor,
  MessageSquare, Users, Hand, Send, Copy, Check,
  Settings, Layout, ScreenShare, Smile, Wifi, WifiOff,
  AlertCircle, PenTool, Paperclip, Leaf, Sparkles,
  Crown, Share2, DoorOpen, Clock, LogOut
} from 'lucide-react'

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Extract initials from a full name
 * Example: "John Doe" → "JD", "Alice" → "A"
 */
function getInitials(name) {
  if (!name) return 'U'
  return name.split(' ').map(part => part[0]).join('').toUpperCase()
}

/**
 * Format seconds into a human-readable time string
 * Example: 65 → "01:05", 3661 → "1:01:01"
 */
function formatElapsedTime(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  
  const pad = (num) => String(num).padStart(2, '0')
  
  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`
  }
  return `${pad(minutes)}:${pad(seconds)}`
}

// ============================================================================
// PARTICIPANT VIDEO TILE COMPONENT
// Renders a single participant's video feed or avatar placeholder
// Shows status indicators for mic, camera, hand raise, and screen sharing
// ============================================================================
function ParticipantVideo({ participant, isLocal, stream }) {
  const videoElement = useRef(null)

  // Connect the media stream to the video element whenever it changes
  useEffect(() => {
    if (videoElement.current && stream) {
      videoElement.current.srcObject = stream
    }
  }, [stream])

  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="relative bg-card rounded-xl overflow-hidden min-h-[200px] border border-white/5 group"
    >
      {/* Show live video when camera is active, otherwise show avatar */}
      {participant.videoOn && stream ? (
        <video
          ref={videoElement}
          autoPlay
          playsInline
          muted={isLocal}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-lime-500/5 to-emerald-500/5 min-h-[200px]">
          <Avatar className="w-20 h-20 ring-2 ring-lime-500/20">
            <AvatarFallback className="text-2xl bg-gradient-to-br from-lime-400 to-emerald-500 text-black font-bold">
              {getInitials(participant.name)}
            </AvatarFallback>
          </Avatar>
        </div>
      )}

      {/* Screen sharing indicator - top right */}
      {participant.screenSharing && (
        <div className="absolute top-3 right-3">
          <Badge className="bg-lime-500/20 text-lime-400 border border-lime-500/30 backdrop-blur-sm">
            <Monitor className="w-3 h-3 mr-1" />Sharing
          </Badge>
        </div>
      )}

      {/* Raised hand indicator - top left, with pulse animation */}
      {participant.handRaised && (
        <div className="absolute top-3 left-3">
          <motion.div
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 1, repeat: Infinity }}
            className="bg-yellow-500/20 border border-yellow-500/50 rounded-full p-2 backdrop-blur-sm"
          >
            <Hand className="w-4 h-4 text-yellow-400" />
          </motion.div>
        </div>
      )}

      {/* Host crown - top left (hidden if hand is raised to avoid overlap) */}
      {participant.isHost && !participant.handRaised && (
        <div className="absolute top-3 left-3">
          <Badge className="bg-lime-500/20 text-lime-400 border border-lime-500/30 backdrop-blur-sm">
            <Crown className="w-3 h-3 mr-1" />Host
          </Badge>
        </div>
      )}

      {/* Bottom info bar - name and device status */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
        <Badge className="bg-black/60 text-white backdrop-blur-sm border-0">
          {participant.name}
        </Badge>
        
        {/* Device status indicators */}
        <div className="flex items-center space-x-1">
          {!participant.micOn && (
            <div className="w-6 h-6 rounded-full bg-red-500/80 flex items-center justify-center">
              <MicOff className="w-3 h-3 text-white" />
            </div>
          )}
          {!participant.videoOn && (
            <div className="w-6 h-6 rounded-full bg-red-500/80 flex items-center justify-center">
              <VideoOff className="w-3 h-3 text-white" />
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}

// ============================================================================
// CHAT MESSAGE COMPONENT
// Renders individual messages with different styles for system vs user messages
// ============================================================================
function ChatMessage({ message }) {
  // System messages (join/leave notifications) get centered styling
  if (message.type === 'system') {
    return (
      <div className="flex justify-center my-2">
        <span className="text-xs text-muted-foreground bg-white/5 px-3 py-1.5 rounded-full">
          {message.text}
        </span>
      </div>
    )
  }

  // User messages get bubble styling - own messages on right, others on left
  const isMyMessage = message.user === 'You'

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex flex-col ${isMyMessage ? 'items-end' : 'items-start'} mb-3`}
    >
      {/* Sender name and timestamp */}
      <div className="flex items-center space-x-2 mb-1 px-1">
        <span className="text-xs font-medium text-lime-400">{message.user}</span>
        <span className="text-[10px] text-muted-foreground">{message.time}</span>
      </div>
      
      {/* Message bubble */}
      <div className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm ${
        isMyMessage
          ? 'bg-gradient-to-r from-lime-500 to-emerald-500 text-black rounded-br-md'
          : 'bg-white/5 text-foreground rounded-bl-md'
      }`}>
        {message.text}
      </div>
    </motion.div>
  )
}

// ============================================================================
// CONTROL BUTTON COMPONENT
// Reusable button for the bottom meeting controls bar
// ============================================================================
function ControlButton({ icon: Icon, title, isActive, isDanger, onClick, className = "" }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-200 ${
        isDanger
          ? 'bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white border border-red-500/30'
          : isActive
            ? 'bg-gradient-to-r from-lime-400 to-emerald-500 text-black shadow-lg shadow-lime-500/25'
            : 'bg-white/5 text-muted-foreground hover:text-foreground hover:bg-white/10 border border-white/5'
      } ${className}`}
    >
      <Icon className="w-5 h-5" />
    </button>
  )
}

// ============================================================================
// TOP BAR BUTTON COMPONENT
// Reusable button for the meeting top bar actions
// ============================================================================
function TopBarButton({ children, onClick, variant = 'default' }) {
  const styles = {
    default: 'bg-white/5 text-muted-foreground hover:text-lime-400 hover:bg-lime-500/10 border border-white/5',
    primary: 'bg-gradient-to-r from-lime-400 to-emerald-500 text-black hover:from-lime-500 hover:to-emerald-600 font-medium shadow-lg shadow-lime-500/25'
  }

  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg transition-all text-sm flex items-center gap-1.5 ${styles[variant]}`}
    >
      {children}
    </button>
  )
}

// ============================================================================
// SCREEN SHARE BANNER COMPONENT
// Shows a full-width banner when a participant is sharing their screen
// ============================================================================
function ScreenShareBanner({ sharerName }) {
  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="col-span-full relative bg-card rounded-xl overflow-hidden min-h-[300px] border-2 border-lime-500/30"
    >
      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-lime-500/5 to-emerald-500/5">
        <div className="text-center">
          <Monitor className="w-16 h-16 text-lime-400/50 mx-auto mb-4" />
          <p className="text-lg font-medium text-lime-400">
            {sharerName} is sharing their screen
          </p>
        </div>
      </div>
    </motion.div>
  )
}

// ============================================================================
// END MEETING DIALOG COMPONENT
// Confirmation dialog shown when host clicks "End Meeting"
// ============================================================================
function EndMeetingDialog({ isOpen, onClose, onEndForAll, onLeaveForSelf, isHost }) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="glass-card glow-border sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">
            {isHost ? 'End Meeting' : 'Leave Meeting'}
          </DialogTitle>
          <DialogDescription>
            {isHost
              ? 'You are the host. Choose how you want to leave.'
              : 'Are you sure you want to leave this meeting?'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-4">
          {isHost && (
            <Button
              onClick={onEndForAll}
              variant="destructive"
              className="w-full h-12 rounded-xl text-base"
            >
              <DoorOpen className="w-5 h-5 mr-2" />
              End Meeting for Everyone
              <span className="text-xs ml-2 opacity-70">(All participants will be removed)</span>
            </Button>
          )}
          
          <Button
            onClick={isHost ? onLeaveForSelf : onLeaveForSelf}
            variant="outline"
            className="w-full h-12 rounded-xl text-base border-white/10 hover:bg-white/5"
          >
            <LogOut className="w-5 h-5 mr-2" />
            {isHost ? 'Leave Meeting Only' : 'Leave Meeting'}
            <span className="text-xs ml-2 opacity-70">
              {isHost ? '(Meeting continues without you)' : '(You can rejoin later)'}
            </span>
          </Button>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onClose} className="border-white/10">
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ============================================================================
// MEETING ENDED SCREEN COMPONENT
// Shown after the meeting has ended
// ============================================================================
function MeetingEndedScreen({ onReturnToDashboard, meetingDuration }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="bg-card border border-white/10 rounded-2xl p-8 text-center max-w-md mx-4 shadow-2xl"
      >
        {/* Checkmark icon */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.4, type: "spring" }}
          className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6"
        >
          <Check className="w-10 h-10 text-emerald-400" />
        </motion.div>

        <h2 className="text-2xl font-bold font-display mb-2">Meeting Ended</h2>
        <p className="text-muted-foreground mb-6">
          The meeting has ended. Thank you for participating!
        </p>

        {/* Meeting stats */}
        <div className="bg-white/5 rounded-xl p-4 mb-6">
          <div className="flex items-center justify-center space-x-2 text-sm text-muted-foreground">
            <Clock className="w-4 h-4" />
            <span>Duration: <strong className="text-foreground">{meetingDuration}</strong></span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="space-y-3">
          <Button
            onClick={onReturnToDashboard}
            className="w-full bg-gradient-to-r from-lime-400 to-emerald-500 hover:from-lime-500 hover:to-emerald-600 text-black h-11 rounded-xl"
          >
            Return to Dashboard
          </Button>
          <Button
            variant="outline"
            onClick={onReturnToDashboard}
            className="w-full border-white/10 h-11 rounded-xl"
          >
            <Share2 className="w-4 h-4 mr-2" />
            Share Feedback
          </Button>
        </div>
      </motion.div>
    </motion.div>
  )
}

// ============================================================================
// MAIN MEETING ROOM COMPONENT
// The core video conferencing experience
// ============================================================================
export default function MeetingRoom() {
  // --------------------------------------------------------------------------
  // Router and Authentication
  // --------------------------------------------------------------------------
  const { roomId } = useParams()
  const navigate = useNavigate()
  const { user, profile } = useAuth()

  // --------------------------------------------------------------------------
  // Real-time Communication Hooks
  // --------------------------------------------------------------------------
  const {
    socket,
    isConnected,
    connectionError,
    participants,
    messages,
    sendMessage,
    toggleMic: syncMicState,
    toggleVideo: syncVideoState,
    shareScreen: syncScreenShareState
  } = useSocket(roomId, user)

  const {
    localStream,
    peers,
    initLocalStream,
    createOffer,
    handleOffer,
    handleAnswer,
    handleIceCandidate,
    closeAllConnections,
    toggleAudio,
    toggleVideoTrack,
    startScreenShare
  } = useWebRTC(socket, roomId)

  // --------------------------------------------------------------------------
  // Device State
  // --------------------------------------------------------------------------
  const [isMicOn, setIsMicOn] = useState(true)
  const [isVideoOn, setIsVideoOn] = useState(true)
  const [isScreenSharing, setIsScreenSharing] = useState(false)
  const [localVideoStream, setLocalVideoStream] = useState(null)
  const [mediaError, setMediaError] = useState(null)

  // --------------------------------------------------------------------------
  // UI Panel Visibility State
  // --------------------------------------------------------------------------
  const [showChatPanel, setShowChatPanel] = useState(true)
  const [showParticipantsPanel, setShowParticipantsPanel] = useState(true)
  const [showWhiteboard, setShowWhiteboard] = useState(false)
  const [showFileSharing, setShowFileSharing] = useState(false)
  const [showVirtualBackground, setShowVirtualBackground] = useState(false)
  const [showShareModal, setShowShareModal] = useState(false)
  const [showEmojiPanel, setShowEmojiPanel] = useState(false)
  const [showWaitingRoom, setShowWaitingRoom] = useState(false)
  const [showEndMeetingDialog, setShowEndMeetingDialog] = useState(false)
  const [meetingHasEnded, setMeetingHasEnded] = useState(false)
  const [waitingRoomEnabled, setWaitingRoomEnabled] = useState(true)

  // --------------------------------------------------------------------------
  // Meeting State
  // --------------------------------------------------------------------------
  const [virtualBackground, setVirtualBackground] = useState({ type: 'none' })
  const [chatInput, setChatInput] = useState('')
  const [meetingIdCopied, setMeetingIdCopied] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  // --------------------------------------------------------------------------
  // Raise Hand State
  // --------------------------------------------------------------------------
  const [isHandRaised, setIsHandRaised] = useState(false)
  const [raisedHandsList, setRaisedHandsList] = useState([])

  // ==========================================================================
  // INITIALIZATION EFFECT
  // Sets up camera/microphone access and starts the meeting timer
  // ==========================================================================
  useEffect(() => {
    const initializeMediaDevices = async () => {
      try {
        const stream = await initLocalStream()
        setLocalVideoStream(stream)
      } catch (error) {
        setMediaError('Unable to access camera or microphone. Please check your device permissions.')
        console.error('Media initialization failed:', error)
      }
    }

    initializeMediaDevices()

    // Start tracking how long the meeting has been running
    const timerInterval = setInterval(() => {
      setElapsedSeconds(prev => prev + 1)
    }, 1000)

    // Cleanup when leaving the meeting
    return () => {
      closeAllConnections()
      clearInterval(timerInterval)
    }
  }, [])

  // ==========================================================================
  // WebRTC SIGNALING EFFECT
  // Handles peer-to-peer connection setup with other participants
  // ==========================================================================
  useEffect(() => {
    if (!socket) return

    // Listen for incoming connection offers
    socket.on('offer', handleOffer)
    
    // Listen for answers to our connection offers
    socket.on('answer', handleAnswer)
    
    // Listen for ICE candidates (network path discovery)
    socket.on('ice-candidate', handleIceCandidate)
    
    // When a new participant joins, establish a peer connection
    socket.on('user-connected', ({ user: newUser }) => {
      createOffer(newUser.id)
    })

    // Listen for meeting ended by host
    socket.on('meeting-ended', () => {
      setMeetingHasEnded(true)
    })

    return () => {
      socket.off('offer', handleOffer)
      socket.off('answer', handleAnswer)
      socket.off('ice-candidate', handleIceCandidate)
      socket.off('meeting-ended')
    }
  }, [socket, handleOffer, handleAnswer, handleIceCandidate, createOffer])

  // ==========================================================================
  // RAISE HAND EFFECT
  // Tracks hand raise events from all participants
  // ==========================================================================
  useEffect(() => {
    if (!socket) return

    const handleParticipantRaisedHand = ({ userId, name, raised }) => {
      setRaisedHandsList(prevList => {
        const alreadyInList = prevList.find(hand => hand.userId === userId)
        if (alreadyInList) {
          return prevList.map(hand => hand.userId === userId ? { ...hand, raised } : hand)
        }
        return [...prevList, { userId, name, raised }]
      })
    }

    const handleParticipantLoweredHand = ({ userId }) => {
      setRaisedHandsList(prevList => prevList.filter(hand => hand.userId !== userId))
    }

    const handleAllHandsLowered = () => {
      setRaisedHandsList([])
      setIsHandRaised(false)
    }

    socket.on('hand-raised', handleParticipantRaisedHand)
    socket.on('hand-lowered', handleParticipantLoweredHand)
    socket.on('all-hands-lowered', handleAllHandsLowered)

    return () => {
      socket.off('hand-raised', handleParticipantRaisedHand)
      socket.off('hand-lowered', handleParticipantLoweredHand)
      socket.off('all-hands-lowered', handleAllHandsLowered)
    }
  }, [socket])

  // ==========================================================================
  // MEETING ACTIONS
  // All user interactions with the meeting controls
  // ==========================================================================

  /** Copy the meeting ID to the clipboard for sharing */
  const copyMeetingIdToClipboard = () => {
    navigator.clipboard.writeText(roomId)
    setMeetingIdCopied(true)
    setTimeout(() => setMeetingIdCopied(false), 2000)
  }

  /** Send a chat message to everyone in the meeting */
  const sendChatMessage = (event) => {
    event.preventDefault()
    if (!chatInput.trim()) return
    sendMessage(chatInput)
    setChatInput('')
  }

  /** Toggle microphone on/off */
  const toggleMicrophone = () => {
    const newMicState = !isMicOn
    setIsMicOn(newMicState)
    toggleAudio(newMicState)
    syncMicState(newMicState)
  }

  /** Toggle camera on/off */
  const toggleCamera = () => {
    const newVideoState = !isVideoOn
    setIsVideoOn(newVideoState)
    toggleVideoTrack(newVideoState)
    syncVideoState(newVideoState)
  }

  /** Start or stop sharing the screen */
  const toggleScreenSharing = async () => {
    if (!isScreenSharing) {
      const screenStream = await startScreenShare()
      if (screenStream) {
        setIsScreenSharing(true)
        syncScreenShareState(true)
      }
    } else {
      setIsScreenSharing(false)
      syncScreenShareState(false)
      toggleVideoTrack(true)
    }
  }

  /** Raise or lower hand to get host's attention */
  const toggleRaiseHand = () => {
    if (!socket || !isConnected) return

    if (isHandRaised) {
      socket.emit('lower-hand', { roomId })
      setIsHandRaised(false)
    } else {
      socket.emit('raise-hand', { roomId })
      setIsHandRaised(true)
    }
  }

  /** Host: lower a specific participant's hand */
  const lowerSpecificHand = (userId) => {
    if (!socket || !isConnected) return
    socket.emit('lower-hand', { roomId, userId })
    setRaisedHandsList(prev => prev.filter(hand => hand.userId !== userId))
  }

  /** Host: lower all raised hands at once */
  const lowerAllRaisedHands = () => {
    if (!socket || !isConnected) return
    socket.emit('lower-all-hands', { roomId })
    setRaisedHandsList([])
    setIsHandRaised(false)
  }

  /** Apply a virtual background effect to the camera */
  const applyVirtualBackground = (background) => {
    setVirtualBackground(background)
  }

  /**
   * Show the leave/end meeting confirmation dialog
   * Host sees "End for All" option, others see simple "Leave" option
   */
  const initiateLeaveMeeting = () => {
    setShowEndMeetingDialog(true)
  }

  /**
   * Host action: End the meeting for all participants
   * Sends a signal to the server and shows the ended screen
   */
  const endMeetingForEveryone = () => {
    if (socket) {
      socket.emit('end-meeting', { roomId })
    }
    closeAllConnections()
    setShowEndMeetingDialog(false)
    setMeetingHasEnded(true)
  }

  /**
   * Leave the meeting individually (meeting continues without you)
   */
  const leaveMeetingIndividually = () => {
    closeAllConnections()
    setShowEndMeetingDialog(false)
    navigate('/dashboard')
  }

  /** Return to dashboard from the meeting ended screen */
  const returnToDashboard = () => {
    navigate('/dashboard')
  }

  // ==========================================================================
  // DATA PREPARATION
  // ==========================================================================

  /** Build the complete list of participants with local user first */
  const allParticipants = [
    {
      id: 'local',
      name: profile?.name || 'You',
      isHost: true,
      micOn: isMicOn,
      videoOn: isVideoOn,
      screenSharing: isScreenSharing,
      handRaised: isHandRaised,
      isLocal: true
    },
    // Add remote participants, excluding any local duplicates
    ...participants.filter(p => p.id !== 'local')
  ]

  /** Calculate grid columns based on number of participants */
  const getGridColumns = () => {
    const participantCount = allParticipants.length
    if (participantCount === 1) return 'grid-cols-1'
    if (participantCount === 2) return 'grid-cols-2'
    if (participantCount <= 4) return 'grid-cols-2'
    if (participantCount <= 9) return 'grid-cols-3'
    return 'grid-cols-4'
  }

  const hasError = connectionError || mediaError
  const isHostUser = allParticipants[0]?.isHost

  // If the meeting has ended, show the ended screen
  if (meetingHasEnded) {
    return (
      <MeetingEndedScreen
        onReturnToDashboard={returnToDashboard}
        meetingDuration={formatElapsedTime(elapsedSeconds)}
      />
    )
  }

  // If waiting room is enabled and user hasn't been admitted yet
  if (waitingRoomEnabled && !isHostUser && !isConnected) {
    return (
      <WaitingRoom
        socket={socket}
        roomId={roomId}
        user={user}
        isHost={false}
        onJoin={() => setWaitingRoomEnabled(false)}
        onClose={() => navigate('/dashboard')}
      />
    )
  }

  // ==========================================================================
  // RENDER: Main Meeting Interface
  // ==========================================================================
  return (
    <div className="h-screen bg-background flex flex-col">
      {/* ---- Error Banner ---- */}
      {hasError && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`${connectionError ? 'bg-red-500/10 border-red-500/20' : 'bg-yellow-500/10 border-yellow-500/20'} border-b px-4 py-2`}
        >
          <div className={`flex items-center space-x-2 ${connectionError ? 'text-red-400' : 'text-yellow-400'}`}>
            <AlertCircle className="w-4 h-4" />
            <span className="text-sm">{connectionError || mediaError}</span>
          </div>
        </motion.div>
      )}

      {/* ---- Meeting Top Bar ---- */}
      <MeetingTopBar
        isConnected={isConnected}
        participantCount={allParticipants.length}
        elapsedTime={formatElapsedTime(elapsedSeconds)}
        roomId={roomId}
        meetingIdCopied={meetingIdCopied}
        onCopyMeetingId={copyMeetingIdToClipboard}
        onShareMeeting={() => setShowShareModal(true)}
        onShowWaitingRoom={() => setShowWaitingRoom(true)}
        isHost={isHostUser}
      />

      {/* ---- Main Content Area ---- */}
      <div className="flex-1 flex overflow-hidden">
        {/* Video Grid Section */}
        <motion.div
          className="flex-1 p-3"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <div className={`grid gap-3 h-full ${getGridColumns()}`}>
            {/* Local participant (you) */}
            <ParticipantVideo
              participant={allParticipants[0]}
              isLocal={true}
              stream={localVideoStream}
            />

            {/* Remote participants */}
            {allParticipants.slice(1).map((participant) => (
              <ParticipantVideo
                key={participant.id}
                participant={participant}
                isLocal={false}
                stream={peers.get(participant.id)?.stream}
              />
            ))}

            {/* Screen share overlay when someone is sharing */}
            {allParticipants.some(p => p.screenSharing) && (
              <ScreenShareBanner
                sharerName={allParticipants.find(p => p.screenSharing)?.name}
              />
            )}
          </div>
        </motion.div>

        {/* Sidebar Section (Chat + Participants) */}
        <MeetingSidebar
          showChat={showChatPanel}
          showParticipants={showParticipantsPanel}
          messages={messages}
          participants={allParticipants}
          chatInput={chatInput}
          onChatInputChange={setChatInput}
          onSendMessage={sendChatMessage}
          isConnected={isConnected}
        />
      </div>

      {/* ---- Bottom Controls Bar ---- */}
      <MeetingControls
        isMicOn={isMicOn}
        isVideoOn={isVideoOn}
        isScreenSharing={isScreenSharing}
        isHandRaised={isHandRaised}
        hasVirtualBackground={virtualBackground.type !== 'none'}
        showChat={showChatPanel}
        showParticipants={showParticipantsPanel}
        showWhiteboard={showWhiteboard}
        showFileSharing={showFileSharing}
        showEmojis={showEmojiPanel}
        onToggleMic={toggleMicrophone}
        onToggleVideo={toggleCamera}
        onToggleScreenShare={toggleScreenSharing}
        onToggleWhiteboard={() => setShowWhiteboard(!showWhiteboard)}
        onToggleFileSharing={() => setShowFileSharing(!showFileSharing)}
        onToggleVirtualBackground={() => setShowVirtualBackground(true)}
        onToggleEmojis={() => setShowEmojiPanel(!showEmojiPanel)}
        onToggleRaiseHand={toggleRaiseHand}
        onToggleChat={() => setShowChatPanel(!showChatPanel)}
        onToggleParticipants={() => setShowParticipantsPanel(!showParticipantsPanel)}
        onLeaveMeeting={initiateLeaveMeeting}
        isHost={isHostUser}
      />

      {/* ---- End Meeting Dialog ---- */}
      <EndMeetingDialog
        isOpen={showEndMeetingDialog}
        onClose={() => setShowEndMeetingDialog(false)}
        onEndForAll={endMeetingForEveryone}
        onLeaveForSelf={leaveMeetingIndividually}
        isHost={isHostUser}
      />

      {/* ---- Waiting Room Modal (Host View) ---- */}
      <AnimatePresence>
        {showWaitingRoom && isHostUser && (
          <WaitingRoom
            socket={socket}
            roomId={roomId}
            user={user}
            isHost={true}
            onJoin={() => setShowWaitingRoom(false)}
            onClose={() => setShowWaitingRoom(false)}
          />
        )}
      </AnimatePresence>

      {/* ---- Modal Overlays ---- */}
      <ModalOverlays
        showShare={showShareModal}
        showVirtualBackground={showVirtualBackground}
        showWhiteboard={showWhiteboard}
        showFileSharing={showFileSharing}
        showEmojis={showEmojiPanel}
        socket={socket}
        roomId={roomId}
        virtualBackground={virtualBackground}
        raisedHands={raisedHandsList}
        isHost={isHostUser}
        userName={profile?.name || 'You'}
        onCloseShare={() => setShowShareModal(false)}
        onCloseVirtualBackground={() => setShowVirtualBackground(false)}
        onCloseWhiteboard={() => setShowWhiteboard(false)}
        onCloseFileSharing={() => setShowFileSharing(false)}
        onCloseEmojis={() => setShowEmojiPanel(false)}
        onApplyVirtualBackground={applyVirtualBackground}
        onLowerHand={lowerSpecificHand}
        onLowerAllHands={lowerAllRaisedHands}
      />
    </div>
  )
}

// ============================================================================
// MEETING TOP BAR COMPONENT
// Displays meeting info, connection status, and action buttons
// ============================================================================
function MeetingTopBar({
  isConnected, participantCount, elapsedTime, roomId,
  meetingIdCopied, onCopyMeetingId, onShareMeeting, onShowWaitingRoom, isHost
}) {
  return (
    <motion.div
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="bg-card/80 backdrop-blur-xl border-b border-white/5 px-4 py-3"
    >
      <div className="flex items-center justify-between">
        {/* Left side: Logo and meeting information */}
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-3">
            {/* App logo */}
            <div className="w-8 h-8 bg-gradient-to-br from-lime-400 to-emerald-500 rounded-lg flex items-center justify-center">
              <Leaf className="w-4 h-4 text-black" />
            </div>
            
            {/* Meeting details */}
            <div>
              <div className="flex items-center space-x-3">
                <h1 className="text-white font-semibold font-display">Meeting Room</h1>
                
                {/* Connection status */}
                {isConnected ? (
                  <Badge className="bg-lime-500/10 text-lime-400 border-lime-500/20">
                    <div className="w-1.5 h-1.5 bg-lime-400 rounded-full mr-1.5 animate-pulse" />
                    LIVE
                  </Badge>
                ) : (
                  <Badge className="bg-yellow-500/10 text-yellow-400 border-yellow-500/20">
                    <WifiOff className="w-3 h-3 mr-1" />Connecting...
                  </Badge>
                )}
              </div>
              
              {/* Meeting stats */}
              <div className="flex items-center space-x-3 text-xs text-muted-foreground mt-0.5">
                <span>{participantCount} participants</span>
                <span className="text-white/20">•</span>
                <span className="font-mono text-lime-400">{elapsedTime}</span>
                <span className="text-white/20">•</span>
                <span className="font-mono">{roomId}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right side: Action buttons */}
        <div className="flex items-center space-x-2">
          <TopBarButton onClick={onShareMeeting} variant="primary">
            <Share2 className="w-3.5 h-3.5" />Share
          </TopBarButton>

          {isHost && (
            <TopBarButton onClick={onShowWaitingRoom}>
              <Users className="w-3.5 h-3.5" />Waiting Room
            </TopBarButton>
          )}

          <TopBarButton onClick={onCopyMeetingId}>
            {meetingIdCopied ? (
              <><Check className="w-3.5 h-3.5" />Copied!</>
            ) : (
              <><Copy className="w-3.5 h-3.5" />Copy ID</>
            )}
          </TopBarButton>

          <button title="Change layout" className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-lime-400 hover:bg-lime-500/10 transition-all">
            <Layout className="w-4 h-4" />
          </button>
          <button title="Settings" className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-lime-400 hover:bg-lime-500/10 transition-all">
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.div>
  )
}

// ============================================================================
// MEETING SIDEBAR COMPONENT
// Contains chat messages panel and participant list panel
// ============================================================================
function MeetingSidebar({
  showChat, showParticipants, messages, participants,
  chatInput, onChatInputChange, onSendMessage, isConnected
}) {
  return (
    <AnimatePresence>
      {(showChat || showParticipants) && (
        <motion.div
          initial={{ x: 300, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 300, opacity: 0 }}
          className="w-80 border-l border-white/5 bg-card/50 backdrop-blur-xl flex flex-col"
        >
          <Tabs defaultValue="chat" className="flex-1 flex flex-col">
            <TabsList className="mx-4 mt-3 bg-white/5">
              <TabsTrigger value="chat" className="flex-1 data-[state=active]:bg-lime-500/20 data-[state=active]:text-lime-400">
                <MessageSquare className="w-4 h-4 mr-2" />Chat
              </TabsTrigger>
              <TabsTrigger value="participants" className="flex-1 data-[state=active]:bg-lime-500/20 data-[state=active]:text-lime-400">
                <Users className="w-4 h-4 mr-2" />People ({participants.length})
              </TabsTrigger>
            </TabsList>

            {/* Chat Panel */}
            <TabsContent value="chat" className="flex-1 flex flex-col">
              <ScrollArea className="flex-1 p-4">
                <div className="space-y-1">
                  {messages.map((msg) => (
                    <ChatMessage key={msg.id} message={msg} />
                  ))}
                </div>
              </ScrollArea>
              <form onSubmit={onSendMessage} className="p-3 border-t border-white/5">
                <div className="flex items-center space-x-2">
                  <button type="button" className="text-muted-foreground hover:text-lime-400 p-1.5 transition-colors" title="Emoji">
                    <Smile className="w-4 h-4" />
                  </button>
                  <Input
                    value={chatInput}
                    onChange={(e) => onChatInputChange(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 h-9 bg-white/5 border-white/5 text-sm placeholder:text-muted-foreground focus:border-lime-500/50 rounded-xl"
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim() || !isConnected}
                    className="p-1.5 rounded-lg bg-gradient-to-r from-lime-400 to-emerald-500 text-black hover:from-lime-500 hover:to-emerald-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </TabsContent>

            {/* Participants Panel */}
            <TabsContent value="participants">
              <ScrollArea className="flex-1 p-4">
                <div className="space-y-1">
                  {participants.map((participant) => (
                    <div
                      key={participant.id}
                      className="flex items-center justify-between p-2.5 rounded-xl hover:bg-white/5 transition-colors group"
                    >
                      <div className="flex items-center space-x-3">
                        <Avatar className="w-8 h-8 ring-1 ring-lime-500/20">
                          <AvatarFallback className="text-xs bg-gradient-to-br from-lime-400 to-emerald-500 text-black font-bold">
                            {getInitials(participant.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium flex items-center gap-1.5">
                            {participant.name}
                            {participant.isHost && <Crown className="w-3 h-3 text-lime-400" />}
                            {participant.handRaised && (
                              <motion.span
                                animate={{ rotate: [0, 20, 0, -20, 0] }}
                                transition={{ duration: 1.5, repeat: Infinity }}
                              >
                                <Hand className="w-3 h-3 text-yellow-400" />
                              </motion.span>
                            )}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-1">
                        {participant.micOn ? <Mic className="w-3.5 h-3.5 text-lime-400" /> : <MicOff className="w-3.5 h-3.5 text-red-400" />}
                        {participant.videoOn ? <Video className="w-3.5 h-3.5 text-lime-400" /> : <VideoOff className="w-3.5 h-3.5 text-red-400" />}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ============================================================================
// MEETING CONTROLS COMPONENT
// Bottom bar with all meeting control buttons
// ============================================================================
function MeetingControls({
  isMicOn, isVideoOn, isScreenSharing, isHandRaised, hasVirtualBackground,
  showChat, showParticipants, showWhiteboard, showFileSharing, showEmojis,
  onToggleMic, onToggleVideo, onToggleScreenShare, onToggleWhiteboard,
  onToggleFileSharing, onToggleVirtualBackground, onToggleEmojis,
  onToggleRaiseHand, onToggleChat, onToggleParticipants, onLeaveMeeting,
  isHost
}) {
  return (
    <motion.div
      initial={{ y: 50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.4 }}
      className="bg-card/80 backdrop-blur-xl border-t border-white/5 px-4 py-3"
    >
      <div className="flex items-center justify-center space-x-3">
        {/* Audio/Video Controls */}
        <ControlButton icon={isMicOn ? Mic : MicOff} title={isMicOn ? 'Mute Mic' : 'Unmute Mic'} onClick={onToggleMic} isDanger={!isMicOn} />
        <ControlButton icon={isVideoOn ? Video : VideoOff} title={isVideoOn ? 'Stop Video' : 'Start Video'} onClick={onToggleVideo} isDanger={!isVideoOn} />
        <ControlButton icon={ScreenShare} title={isScreenSharing ? 'Stop Sharing' : 'Share Screen'} onClick={onToggleScreenShare} isActive={isScreenSharing} />

        {/* Feature Controls */}
        <ControlButton icon={Sparkles} title="Virtual Background" onClick={onToggleVirtualBackground} isActive={hasVirtualBackground} />
        <ControlButton icon={PenTool} title="Whiteboard" onClick={onToggleWhiteboard} isActive={showWhiteboard} />
        <ControlButton icon={Paperclip} title="Shared Files" onClick={onToggleFileSharing} isActive={showFileSharing} />
        <ControlButton icon={Smile} title="Reactions" onClick={onToggleEmojis} isActive={showEmojis} />
        <ControlButton icon={Hand} title={isHandRaised ? 'Lower Hand' : 'Raise Hand'} onClick={onToggleRaiseHand} isActive={isHandRaised} className={isHandRaised ? 'animate-bounce' : ''} />

        {/* Panel Toggles */}
        <ControlButton icon={MessageSquare} title="Toggle Chat" onClick={onToggleChat} isActive={showChat} />
        <ControlButton icon={Users} title="Toggle Participants" onClick={onToggleParticipants} isActive={showParticipants} />

        {/* Divider */}
        <div className="w-px h-8 bg-white/5 mx-1" />

        {/* Leave/End Meeting Button */}
        <button
          onClick={onLeaveMeeting}
          title={isHost ? 'End Meeting' : 'Leave Meeting'}
          className="w-11 h-11 rounded-xl flex items-center justify-center bg-red-500/20 text-red-400 hover:bg-red-500 hover:text-white border border-red-500/30 transition-all duration-200"
        >
          <Phone className="w-5 h-5 rotate-[135deg]" />
        </button>
      </div>
    </motion.div>
  )
}

// ============================================================================
// MODAL OVERLAYS COMPONENT
// Container for all meeting modals and popups
// ============================================================================
function ModalOverlays({
  showShare, showVirtualBackground, showWhiteboard, showFileSharing, showEmojis,
  socket, roomId, virtualBackground, raisedHands, isHost, userName,
  onCloseShare, onCloseVirtualBackground, onCloseWhiteboard,
  onCloseFileSharing, onCloseEmojis,
  onApplyVirtualBackground, onLowerHand, onLowerAllHands
}) {
  return (
    <>
      {/* Raise hand notifications - always visible when hands are raised */}
      <RaiseHandNotification
        raisedHands={raisedHands}
        isHost={isHost}
        onLowerHand={onLowerHand}
        onLowerAllHands={onLowerAllHands}
      />

      {/* Share meeting modal */}
      <AnimatePresence>
        {showShare && (
          <ShareMeeting
            isOpen={showShare}
            onClose={onCloseShare}
            meetingId={roomId}
            meetingUrl={`${window.location.origin}/meeting/${roomId}`}
          />
        )}
      </AnimatePresence>

      {/* Virtual background modal */}
      <AnimatePresence>
        {showVirtualBackground && (
          <VirtualBackground
            isOpen={showVirtualBackground}
            onClose={onCloseVirtualBackground}
            currentBackground={virtualBackground}
            onApply={onApplyVirtualBackground}
          />
        )}
      </AnimatePresence>

      {/* Whiteboard modal */}
      <AnimatePresence>
        {showWhiteboard && (
          <Whiteboard
            socket={socket}
            roomId={roomId}
            isOpen={showWhiteboard}
            onClose={onCloseWhiteboard}
          />
        )}
      </AnimatePresence>

      {/* File sharing modal */}
      <AnimatePresence>
        {showFileSharing && (
          <FileSharing
            socket={socket}
            roomId={roomId}
            isOpen={showFileSharing}
            onClose={onCloseFileSharing}
          />
        )}
      </AnimatePresence>

      {/* Emoji reactions panel */}
      <AnimatePresence>
        {showEmojis && (
          <EmojiReactions
            socket={socket}
            roomId={roomId}
            isOpen={showEmojis}
            onClose={onCloseEmojis}
            userName={userName}
          />
        )}
      </AnimatePresence>
    </>
  )
}