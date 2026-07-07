// ============================================================================
// IMPORTS
// ============================================================================
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { supabase } from '@/lib/supabase'
import { 
  Video, Plus, LogOut, Calendar, Clock, Users, Copy, Check,
  Settings, LogIn, TrendingUp, Zap,
  Bell, Search, Play, Trash2, Sparkles, Activity,
  Share2, Leaf, Sprout
} from 'lucide-react'

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get user initials from their full name
 * "John Doe" -> "JD", "Alice" -> "A"
 */
function getUserInitials(name) {
  if (!name || typeof name !== 'string') return 'U'
  const parts = name.trim().split(' ')
  if (parts.length === 1) return parts[0][0].toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

/**
 * Format a date string into a relative time like "Today", "Yesterday", or "3 days ago"
 */
function formatRelativeDate(dateString) {
  const date = new Date(dateString)
  const now = new Date()
  const diffInMs = now - date
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24))
  
  if (diffInDays === 0) return 'Today'
  if (diffInDays === 1) return 'Yesterday'
  if (diffInDays < 7) return `${diffInDays} days ago`
  
  return date.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
  })
}

/**
 * Get the display label and CSS classes for a meeting status
 */
function getMeetingStatusInfo(status) {
  const statusMap = {
    waiting: { 
      label: 'Waiting', 
      className: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' 
    },
    active: { 
      label: 'Live', 
      className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
    },
    ended: { 
      label: 'Ended', 
      className: 'bg-slate-500/10 text-slate-400 border-slate-500/20' 
    }
  }
  return statusMap[status] || statusMap.waiting
}

// ============================================================================
// STAT CARD COMPONENT
// Displays a single statistic like total meetings, active users, etc.
// ============================================================================
function StatCard({ icon: Icon, title, value, subtitle, trend, gradientColor, animationDelay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: animationDelay, duration: 0.5 }}
    >
      <Card className="glass-card hover-glow group cursor-pointer">
        <CardContent className="p-6">
          <div className="flex items-start justify-between">
            <div className="space-y-3">
              {/* Icon with gradient border */}
              <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${gradientColor} p-0.5`}>
                <div className="w-full h-full rounded-2xl bg-background flex items-center justify-center">
                  <Icon className="w-5 h-5 text-foreground group-hover:scale-110 transition-transform" />
                </div>
              </div>
              {/* Value and label */}
              <div>
                <p className="text-3xl font-bold font-display tracking-tight">{value}</p>
                <p className="text-sm text-muted-foreground font-medium">{title}</p>
              </div>
            </div>
            {/* Trend indicator */}
            {trend && (
              <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                <TrendingUp className="w-3 h-3 mr-1" />{trend}
              </Badge>
            )}
          </div>
          {subtitle && (
            <p className="text-xs text-muted-foreground mt-4">{subtitle}</p>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )
}

// ============================================================================
// MEETING CARD COMPONENT
// Shows a single meeting with actions: copy ID, join, and delete
// ============================================================================
function MeetingCard({ meeting, onJoin, onDelete }) {
  const [justCopied, setJustCopied] = useState(false)
  const [isRemoving, setIsRemoving] = useState(false)

  /**
   * Copy the meeting ID to the user's clipboard
   */
  const copyMeetingId = () => {
    navigator.clipboard.writeText(meeting.meeting_id)
    setJustCopied(true)
    setTimeout(() => setJustCopied(false), 2000)
  }

  /**
   * Handle the delete button click
   * Shows a confirmation dialog before deleting
   */
  const handleDeleteClick = async () => {
    const meetingTitle = meeting.title || 'Untitled Meeting'
    const userConfirmed = window.confirm(
      `Are you sure you want to delete "${meetingTitle}"?\n\nThis action cannot be undone.`
    )
    
    if (!userConfirmed) return
    
    setIsRemoving(true)
    
    try {
      await onDelete(meeting.id)
    } catch (error) {
      console.error('Delete failed:', error)
    } finally {
      setIsRemoving(false)
    }
  }

  // Prepare display data
  const { label: statusLabel, className: statusClassName } = getMeetingStatusInfo(meeting.status)
  const formattedDate = formatRelativeDate(meeting.created_at)
  const startTime = meeting.started_at
    ? new Date(meeting.started_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '--:--'
  const participantCount = meeting.participants_count || 0
  const isJoinable = meeting.status !== 'ended'

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.3 }}
      className="group"
    >
      <Card className="glass-card hover-glow overflow-hidden">
        <CardContent className="p-5">
          {/* Top section: meeting icon, title, and status badge */}
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-lime-500/20 to-emerald-500/20 flex items-center justify-center">
                <Video className="w-5 h-5 text-lime-400" />
              </div>
              <div>
                <h3 className="font-semibold font-display text-sm">
                  {meeting.title || 'Untitled Meeting'}
                </h3>
                <p className="text-xs text-muted-foreground">{formattedDate}</p>
              </div>
            </div>
            <Badge className={`${statusClassName} border`}>{statusLabel}</Badge>
          </div>

          {/* Bottom section: stats and action buttons */}
          <div className="flex items-center justify-between">
            {/* Meeting statistics */}
            <div className="flex items-center space-x-4 text-xs text-muted-foreground">
              <span className="flex items-center">
                <Clock className="w-3 h-3 mr-1" />
                {startTime}
              </span>
              <span className="flex items-center">
                <Users className="w-3 h-3 mr-1" />
                {participantCount}
              </span>
            </div>

            {/* Action buttons - visible on hover */}
            <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              {/* Copy meeting ID */}
              <button
                onClick={copyMeetingId}
                className="p-2 rounded-lg text-muted-foreground hover:text-lime-400 hover:bg-lime-500/10 transition-colors"
                title="Copy meeting ID to clipboard"
              >
                {justCopied ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>

              {/* Join meeting (only if not ended) */}
              {isJoinable && (
                <button
                  onClick={() => onJoin(meeting.meeting_id)}
                  className="p-2 rounded-lg text-lime-400 hover:text-lime-300 hover:bg-lime-500/10 transition-colors"
                  title="Join this meeting"
                >
                  <Play className="w-4 h-4" />
                </button>
              )}

              {/* Delete meeting */}
              <button
                onClick={handleDeleteClick}
                disabled={isRemoving}
                className="p-2 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-50"
                title="Delete this meeting permanently"
              >
                {isRemoving ? (
                  <div className="w-4 h-4 border-2 border-red-400/30 border-t-red-400 rounded-full animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

// ============================================================================
// QUICK ACTION CARD COMPONENT
// Large clickable card for primary actions on the dashboard
// ============================================================================
function QuickActionCard({ icon: Icon, title, description, onClick, gradientColor, animationDelay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: animationDelay, duration: 0.5 }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
    >
      <Card className="glass-card hover-glow cursor-pointer h-full group" onClick={onClick}>
        <CardContent className="p-6 flex flex-col items-center text-center h-full justify-center">
          <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${gradientColor} p-0.5 mb-4 group-hover:scale-110 transition-transform duration-300`}>
            <div className="w-full h-full rounded-2xl bg-background flex items-center justify-center">
              <Icon className="w-7 h-7 text-foreground" />
            </div>
          </div>
          <h3 className="font-semibold font-display mb-2">{title}</h3>
          <p className="text-xs text-muted-foreground">{description}</p>
        </CardContent>
      </Card>
    </motion.div>
  )
}

// ============================================================================
// MAIN DASHBOARD COMPONENT
// The central hub where users manage their meetings
// ============================================================================
export default function Dashboard() {
  // ---- Navigation and Authentication ----
  const navigate = useNavigate()
  const { user, profile, logout } = useAuth()

  // ---- Data State ----
  const [meetings, setMeetings] = useState([])
  const [isLoadingMeetings, setIsLoadingMeetings] = useState(true)

  // ---- Dialog State ----
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showJoinDialog, setShowJoinDialog] = useState(false)

  // ---- Form State ----
  const [newMeetingTitle, setNewMeetingTitle] = useState('')
  const [newMeetingPassword, setNewMeetingPassword] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [joinPasswordInput, setJoinPasswordInput] = useState('')

  // ---- Action State ----
  const [isCreatingMeeting, setIsCreatingMeeting] = useState(false)
  const [isJoiningMeeting, setIsJoiningMeeting] = useState(false)
  const [actionError, setActionError] = useState('')

  // ---- Success State ----
  const [justCreatedMeeting, setJustCreatedMeeting] = useState(null)

  // ---- Filter State ----
  const [searchTerm, setSearchTerm] = useState('')
  const [activeFilterTab, setActiveFilterTab] = useState('all')

  // ==========================================================================
  // Load meetings from the database when the page first opens
  // ==========================================================================
  useEffect(() => {
    loadUserMeetings()
  }, [])

  // ==========================================================================
  // Fetch all meetings created by the current user
  // ==========================================================================
  async function loadUserMeetings() {
    try {
      const { data, error } = await supabase
        .from('meetings')
        .select('*')
        .eq('host_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20)

      if (error) throw error
      setMeetings(data || [])
    } catch (err) {
      console.error('Could not load meetings:', err)
    } finally {
      setIsLoadingMeetings(false)
    }
  }

  // ==========================================================================
  // Create a brand new meeting and get the meeting code
  // ==========================================================================
  async function createNewMeeting() {
    setIsCreatingMeeting(true)
    setActionError('')

    try {
      const { data: { session } } = await supabase.auth.getSession()
      const authToken = session?.access_token

      if (!authToken) {
        throw new Error('You must be logged in to create a meeting')
      }

      const response = await fetch('/api/meetings/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          title: newMeetingTitle || 'Untitled Meeting',
          password: newMeetingPassword
        })
      })

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}))
        throw new Error(errorBody.message || 'Could not create the meeting')
      }

      const result = await response.json()
      
      // Show success card with the meeting details
      setJustCreatedMeeting(result.data)
      
      // Clear the form and close the dialog
      setShowCreateDialog(false)
      setNewMeetingTitle('')
      setNewMeetingPassword('')
      
      // Refresh the meetings list
      await loadUserMeetings()
    } catch (err) {
      setActionError(err.message || 'Something went wrong')
    } finally {
      setIsCreatingMeeting(false)
    }
  }

  // ==========================================================================
  // Join someone else's meeting using their meeting code
  // ==========================================================================
  async function joinExistingMeeting() {
    setIsJoiningMeeting(true)
    setActionError('')

    try {
      const { data: { session } } = await supabase.auth.getSession()
      const authToken = session?.access_token

      if (!authToken) {
        throw new Error('You must be logged in to join a meeting')
      }

      const response = await fetch('/api/meetings/join', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          meetingId: joinCode,
          password: joinPasswordInput
        })
      })

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}))
        throw new Error(errorBody.message || 'Could not join the meeting')
      }

      const result = await response.json()
      
      // Head straight to the meeting room
      setShowJoinDialog(false)
      setJoinCode('')
      setJoinPasswordInput('')
      navigate(`/meeting/${result.data.meeting_id}`)
    } catch (err) {
      setActionError(err.message || 'Something went wrong')
    } finally {
      setIsJoiningMeeting(false)
    }
  }

  // ==========================================================================
  // Permanently delete a meeting
  // ==========================================================================
  async function removeMeeting(meetingId) {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const authToken = session?.access_token

      if (!authToken) {
        alert('You must be logged in to delete meetings')
        throw new Error('Not authenticated')
      }

      const response = await fetch(`/api/meetings/${meetingId}/end`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        }
      })

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}))
        throw new Error(errorBody.message || 'Could not delete the meeting')
      }

      // Refresh the list to reflect the deletion
      await loadUserMeetings()
    } catch (err) {
      console.error('Failed to delete meeting:', err)
      alert('Could not delete the meeting. Please try again.')
      throw err
    }
  }

  // ==========================================================================
  // Sign out of the account
  // ==========================================================================
  async function signOut() {
    await logout()
    navigate('/')
  }

  // ==========================================================================
  // Filter meetings based on the selected tab and search term
  // ==========================================================================
  function getFilteredMeetings() {
    return meetings.filter(meeting => {
      // Apply the status tab filter
      if (activeFilterTab === 'active' && meeting.status !== 'active') return false
      if (activeFilterTab === 'ended' && meeting.status !== 'ended') return false
      if (activeFilterTab === 'waiting' && meeting.status !== 'waiting') return false

      // Apply the search term filter
      if (searchTerm.trim()) {
        const searchLower = searchTerm.toLowerCase()
        const titleMatch = (meeting.title || '').toLowerCase().includes(searchLower)
        const idMatch = (meeting.meeting_id || '').toLowerCase().includes(searchLower)
        if (!titleMatch && !idMatch) return false
      }

      return true
    })
  }

  // ==========================================================================
  // Calculate the stats shown at the top of the dashboard
  // ==========================================================================
  function calculateStats() {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    return {
      totalMeetings: meetings.length,
      activeMeetings: meetings.filter(m => m.status === 'active').length,
      totalParticipants: meetings.reduce((sum, m) => sum + (m.participants_count || 0), 0),
      todayMeetings: meetings.filter(m => {
        const meetingDate = new Date(m.created_at)
        meetingDate.setHours(0, 0, 0, 0)
        return meetingDate.getTime() === today.getTime()
      }).length
    }
  }

  // Prepare data for rendering
  const stats = calculateStats()
  const filteredMeetings = getFilteredMeetings()
  const displayName = profile?.name || 'User'

  // ==========================================================================
  // RENDER THE DASHBOARD
  // ==========================================================================
  return (
    <div className="min-h-screen bg-background">
      {/* Subtle background gradient - decorative only */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-lime-500/5 via-transparent to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,_var(--tw-gradient-stops))] from-emerald-500/5 via-transparent to-transparent" />
      </div>

      <div className="relative z-10">
        {/* ================================================================ */}
        {/* TOP NAVIGATION BAR */}
        {/* ================================================================ */}
        <motion.header
          initial={{ y: -100 }}
          animate={{ y: 0 }}
          className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-white/5"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              {/* Left side: Logo and search bar */}
              <div className="flex items-center space-x-4 flex-1">
                <div className="w-10 h-10 bg-gradient-to-br from-lime-400 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-lime-500/25">
                  <Leaf className="w-5 h-5 text-white" />
                </div>
                <div className="hidden sm:flex items-center flex-1 max-w-md">
                  <div className="relative w-full">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search your meetings..."
                      className="pl-10 h-10 bg-secondary/50 border-white/10 focus:border-lime-500/50 rounded-xl text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Right side: User menu and actions */}
              <div className="flex items-center space-x-3">
                {/* Notification bell */}
                <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-lime-400">
                  <Bell className="w-5 h-5" />
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-lime-400 rounded-full" />
                </Button>
                
                {/* Settings button */}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => navigate('/settings')}
                  className="text-muted-foreground hover:text-lime-400"
                >
                  <Settings className="w-5 h-5" />
                </Button>
                
                <Separator orientation="vertical" className="h-8 bg-white/5" />
                
                {/* User profile button */}
                <button
                  onClick={() => navigate('/profile')}
                  className="flex items-center space-x-3 group"
                >
                  <Avatar className="w-9 h-9 ring-2 ring-lime-500/20 group-hover:ring-lime-500/50 transition-all">
                    <AvatarFallback className="text-sm bg-gradient-to-br from-lime-400 to-emerald-500 text-black">
                      {getUserInitials(displayName)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden sm:block text-left">
                    <p className="text-sm font-medium leading-tight">{displayName}</p>
                    <p className="text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                </button>
                
                {/* Sign out button */}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={signOut}
                  className="text-muted-foreground hover:text-red-400"
                >
                  <LogOut className="w-5 h-5" />
                </Button>
              </div>
            </div>
          </div>
        </motion.header>

        {/* ================================================================ */}
        {/* MAIN CONTENT AREA */}
        {/* ================================================================ */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Welcome greeting */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-8"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold font-display">
                  Hey there, <span className="gradient-text">{displayName.split(' ')[0]}</span>!
                </h1>
                <p className="text-muted-foreground mt-1">
                  Here's a quick overview of your meetings.
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <Badge className="px-3 py-1.5 bg-lime-500/10 text-lime-400 border-lime-500/20">
                  <Sprout className="w-3.5 h-3.5 mr-1.5" />Pro Plan
                </Badge>
              </div>
            </div>
          </motion.div>

          {/* Statistics cards row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard
              icon={Video}
              title="Total Meetings"
              value={stats.totalMeetings}
              subtitle="All time meetings"
              trend="+12%"
              gradientColor="from-lime-500 to-green-500"
              animationDelay={0}
            />
            <StatCard
              icon={Activity}
              title="Active Now"
              value={stats.activeMeetings}
              subtitle="Currently running"
              gradientColor="from-green-400 to-emerald-500"
              animationDelay={0.1}
            />
            <StatCard
              icon={Users}
              title="Participants"
              value={stats.totalParticipants}
              subtitle="Total attendees"
              gradientColor="from-emerald-500 to-teal-500"
              animationDelay={0.2}
            />
            <StatCard
              icon={Zap}
              title="Today"
              value={stats.todayMeetings}
              subtitle="Created today"
              gradientColor="from-lime-400 to-yellow-500"
              animationDelay={0.3}
            />
          </div>

          {/* Quick action cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {/* ---- Create Meeting Dialog ---- */}
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <div onClick={() => setShowCreateDialog(true)}>
                <QuickActionCard
                  icon={Plus}
                  title="New Meeting"
                  description="Start an instant meeting"
                  gradientColor="from-lime-500 to-green-500"
                  animationDelay={0.4}
                />
              </div>
              <DialogContent className="glass-card glow-border sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="font-display">Start a New Meeting</DialogTitle>
                  <DialogDescription>
                    Fill in the details and share the link with your team
                  </DialogDescription>
                </DialogHeader>
                
                {actionError && (
                  <div className="p-3 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl">
                    {actionError}
                  </div>
                )}
                
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="meeting-title">Meeting Name</Label>
                    <Input
                      id="meeting-title"
                      placeholder="e.g., Weekly Standup, Sprint Review"
                      value={newMeetingTitle}
                      onChange={(e) => setNewMeetingTitle(e.target.value)}
                      className="h-11 bg-secondary/50 border-white/10 rounded-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="meeting-password">
                      Password <span className="text-muted-foreground">(optional)</span>
                    </Label>
                    <Input
                      id="meeting-password"
                      type="password"
                      placeholder="Add extra security to your meeting"
                      value={newMeetingPassword}
                      onChange={(e) => setNewMeetingPassword(e.target.value)}
                      className="h-11 bg-secondary/50 border-white/10 rounded-xl"
                    />
                  </div>
                </div>
                
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setShowCreateDialog(false)}
                    className="border-white/10"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={createNewMeeting}
                    disabled={isCreatingMeeting}
                    className="bg-gradient-to-r from-lime-400 to-emerald-500 hover:from-lime-500 hover:to-emerald-600 text-black"
                  >
                    {isCreatingMeeting ? 'Creating...' : 'Create Meeting'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            {/* ---- Join Meeting Dialog ---- */}
            <Dialog open={showJoinDialog} onOpenChange={setShowJoinDialog}>
              <div onClick={() => setShowJoinDialog(true)}>
                <QuickActionCard
                  icon={LogIn}
                  title="Join Meeting"
                  description="Enter a meeting code"
                  gradientColor="from-green-400 to-emerald-500"
                  animationDelay={0.5}
                />
              </div>
              <DialogContent className="glass-card glow-border sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="font-display">Join a Meeting</DialogTitle>
                  <DialogDescription>
                    Enter the meeting ID shared by the host
                  </DialogDescription>
                </DialogHeader>
                
                {actionError && (
                  <div className="p-3 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl">
                    {actionError}
                  </div>
                )}
                
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="join-code">Meeting ID</Label>
                    <Input
                      id="join-code"
                      placeholder="Enter the meeting code"
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value)}
                      className="h-11 bg-secondary/50 border-white/10 rounded-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="join-pass">
                      Password <span className="text-muted-foreground">(if needed)</span>
                    </Label>
                    <Input
                      id="join-pass"
                      type="password"
                      placeholder="Enter meeting password"
                      value={joinPasswordInput}
                      onChange={(e) => setJoinPasswordInput(e.target.value)}
                      className="h-11 bg-secondary/50 border-white/10 rounded-xl"
                    />
                  </div>
                </div>
                
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setShowJoinDialog(false)}
                    className="border-white/10"
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={joinExistingMeeting}
                    disabled={isJoiningMeeting || !joinCode.trim()}
                    className="bg-gradient-to-r from-lime-400 to-emerald-500 hover:from-lime-500 hover:to-emerald-600 text-black"
                  >
                    {isJoiningMeeting ? 'Joining...' : 'Join Meeting'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            {/* Schedule card */}
            <QuickActionCard
              icon={Calendar}
              title="Schedule"
              description="Plan ahead"
              gradientColor="from-emerald-500 to-teal-500"
              animationDelay={0.6}
              onClick={() => setShowCreateDialog(true)}
            />
            
            {/* Share link card */}
            <QuickActionCard
              icon={Share2}
              title="Share Link"
              description="Invite your team"
              gradientColor="from-teal-400 to-cyan-500"
              animationDelay={0.7}
            />
          </div>

          {/* Success notification for newly created meeting */}
          <AnimatePresence>
            {justCreatedMeeting && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="mb-8"
              >
                <Card className="glass-card border-lime-500/30 overflow-hidden">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center">
                          <Check className="w-6 h-6 text-emerald-400" />
                        </div>
                        <div>
                          <h3 className="font-semibold font-display">Ready to go!</h3>
                          <p className="text-sm text-muted-foreground">
                            Share this code:{' '}
                            <span className="font-mono text-lime-400 font-bold">
                              {justCreatedMeeting.meeting_id}
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => navigator.clipboard.writeText(justCreatedMeeting.meeting_id)}
                          className="border-white/10"
                        >
                          <Copy className="w-4 h-4 mr-2" />Copy
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => navigate(`/meeting/${justCreatedMeeting.meeting_id}`)}
                          className="bg-gradient-to-r from-lime-400 to-emerald-500 hover:from-lime-500 hover:to-emerald-600 text-black"
                        >
                          <Play className="w-4 h-4 mr-2" />Join Now
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Meetings list section */}
          <Card className="glass-card">
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-4 sm:space-y-0 pb-2">
              <div>
                <CardTitle className="font-display text-xl">Your Meetings</CardTitle>
                <CardDescription>Manage and join your meetings</CardDescription>
              </div>
              {/* Filter tabs */}
              <Tabs value={activeFilterTab} onValueChange={setActiveFilterTab}>
                <TabsList className="bg-secondary/50">
                  <TabsTrigger value="all" className="text-xs">All</TabsTrigger>
                  <TabsTrigger value="active" className="text-xs">Active</TabsTrigger>
                  <TabsTrigger value="waiting" className="text-xs">Waiting</TabsTrigger>
                  <TabsTrigger value="ended" className="text-xs">Ended</TabsTrigger>
                </TabsList>
              </Tabs>
            </CardHeader>
            
            <CardContent>
              {/* Loading state */}
              {isLoadingMeetings ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[...Array(4)].map((_, i) => (
                    <Card key={i} className="glass-card">
                      <CardContent className="p-6">
                        <div className="animate-pulse space-y-4">
                          <div className="h-4 bg-white/5 rounded w-3/4" />
                          <div className="h-3 bg-white/5 rounded w-1/2" />
                          <div className="h-3 bg-white/5 rounded w-1/3" />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : filteredMeetings.length === 0 ? (
                /* Empty state */
                <div className="text-center py-16">
                  <div className="w-20 h-20 rounded-full bg-secondary/30 flex items-center justify-center mx-auto mb-6">
                    <Video className="w-10 h-10 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold font-display mb-2">
                    {searchTerm ? 'No matches found' : 'No meetings yet'}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-6 max-w-sm mx-auto">
                    {searchTerm
                      ? 'Try a different search term.'
                      : 'Create your first meeting and start collaborating!'}
                  </p>
                  <Button
                    onClick={() => setShowCreateDialog(true)}
                    className="bg-gradient-to-r from-lime-400 to-emerald-500 hover:from-lime-500 hover:to-emerald-600 text-black"
                  >
                    <Plus className="w-4 h-4 mr-2" />Create Meeting
                  </Button>
                </div>
              ) : (
                /* Meeting cards */
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredMeetings.map((meeting) => (
                    <MeetingCard
                      key={meeting.id}
                      meeting={meeting}
                      onJoin={(id) => navigate(`/meeting/${id}`)}
                      onDelete={removeMeeting}
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}