import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  User, Mail, Camera, Save, ArrowLeft, Video, Clock, Users,
  Calendar, Settings, LogOut, Leaf, Shield, Activity, TrendingUp,
  Check, X, Edit3, MapPin, Phone, Globe, Star, Zap, ChevronRight
} from 'lucide-react'

export default function Profile() {
  const navigate = useNavigate()
  const { user, profile, logout } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [avatar, setAvatar] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [meetings, setMeetings] = useState([])
  const [loadingMeetings, setLoadingMeetings] = useState(true)

  useEffect(() => {
    if (profile) {
      setName(profile.name || '')
      setAvatar(profile.avatar || '')
    }
    if (user) {
      setEmail(user.email || '')
    }
  }, [profile, user])

  useEffect(() => { fetchMeetings() }, [])

  const fetchMeetings = async () => {
    try {
      const { data, error } = await supabase
        .from('meetings')
        .select('*')
        .eq('host_id', user?.id)
        .order('created_at', { ascending: false })
        .limit(20)
      if (error) throw error
      setMeetings(data || [])
    } catch (err) {
      console.error('Error fetching meetings:', err)
    } finally {
      setLoadingMeetings(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      const response = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name, avatar })
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Failed to update profile')
      setMessage('Profile updated successfully!')
      setTimeout(() => setMessage(''), 3000)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${user.id}-${Date.now()}.${fileExt}`
      const { error: uploadError } = await supabase.storage.from('avatars').upload(fileName, file)
      if (uploadError) throw uploadError
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(fileName)
      setAvatar(publicUrl)
    } catch (err) {
      setError('Failed to upload avatar')
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  const getInitials = (name) => name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'U'
  const getStatusBadge = (status) => {
    const config = {
      waiting: { label: 'Waiting', class: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' },
      active: { label: 'Active', class: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
      ended: { label: 'Ended', class: 'bg-slate-500/10 text-slate-400 border-slate-500/20' }
    }
    const c = config[status] || config.waiting
    return <Badge className={`${c.class} border`}>{c.label}</Badge>
  }
  const formatDate = (date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })

  const stats = {
    total: meetings.length,
    active: meetings.filter(m => m.status === 'active').length,
    participants: meetings.reduce((sum, m) => sum + (m.participants_count || 0), 0),
    ended: meetings.filter(m => m.status === 'ended').length
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-lime-500/5 via-transparent to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,_var(--tw-gradient-stops))] from-emerald-500/5 via-transparent to-transparent" />
      </div>

      <div className="relative z-10">
        <motion.header initial={{ y: -100 }} animate={{ y: 0 }} className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-white/5">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center space-x-4">
                <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')} className="text-muted-foreground hover:text-lime-400">
                  <ArrowLeft className="w-4 h-4 mr-2" />Back
                </Button>
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 bg-gradient-to-br from-lime-400 to-emerald-500 rounded-lg flex items-center justify-center">
                    <Leaf className="w-4 h-4 text-black" />
                  </div>
                  <h1 className="text-xl font-bold font-display">Profile</h1>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Button variant="outline" size="sm" onClick={() => navigate('/settings')} className="border-white/10 hover:bg-lime-500/10 hover:text-lime-400">
                  <Settings className="w-4 h-4 mr-2" />Settings
                </Button>
                <Button variant="ghost" size="sm" onClick={handleLogout} className="text-muted-foreground hover:text-red-400">
                  <LogOut className="w-4 h-4 mr-2" />Logout
                </Button>
              </div>
            </div>
          </div>
        </motion.header>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Profile Header */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <Card className="glass-card mb-8 overflow-hidden">
              <div className="h-32 bg-gradient-to-r from-lime-500/20 via-emerald-500/20 to-teal-500/20" />
              <CardContent className="relative px-8 pb-8">
                <div className="flex flex-col sm:flex-row items-start sm:items-end gap-6 -mt-16">
                  <div className="relative">
                    <Avatar className="w-28 h-28 ring-4 ring-background shadow-xl">
                      <AvatarImage src={avatar} />
                      <AvatarFallback className="text-3xl bg-gradient-to-br from-lime-400 to-emerald-500 text-black font-bold">
                        {getInitials(name || email)}
                      </AvatarFallback>
                    </Avatar>
                    <label className="absolute bottom-0 right-0 w-9 h-9 bg-gradient-to-r from-lime-400 to-emerald-500 rounded-xl flex items-center justify-center cursor-pointer hover:from-lime-500 hover:to-emerald-600 transition-all shadow-lg shadow-lime-500/25">
                      <Camera className="w-4 h-4 text-black" />
                      <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                    </label>
                  </div>
                  <div className="flex-1">
                    <h2 className="text-2xl font-bold font-display">{name || 'Your Name'}</h2>
                    <p className="text-muted-foreground flex items-center gap-1.5 mt-1">
                      <Mail className="w-4 h-4" />{email}
                    </p>
                    <div className="flex items-center gap-2 mt-3">
                      <Badge className="bg-lime-500/10 text-lime-400 border-lime-500/20">
                        <Shield className="w-3 h-3 mr-1" />Pro Member
                      </Badge>
                      <Badge className="bg-white/5 text-muted-foreground border-white/10">
                        <Calendar className="w-3 h-3 mr-1" />
                        Joined {new Date(profile?.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                      </Badge>
                    </div>
                  </div>
                  <Button onClick={handleSave} disabled={saving} className="bg-gradient-to-r from-lime-400 to-emerald-500 hover:from-lime-500 hover:to-emerald-600 text-black shadow-lg shadow-lime-500/25">
                    <Save className="w-4 h-4 mr-2" />{saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {message && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-emerald-400 text-sm flex items-center gap-2">
              <Check className="w-4 h-4" />{message}
            </motion.div>
          )}
          {error && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-red-400 text-sm flex items-center gap-2">
              <X className="w-4 h-4" />{error}
            </motion.div>
          )}

          {/* Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[
              { icon: Video, label: 'Total Meetings', value: stats.total, color: 'from-lime-500 to-green-500' },
              { icon: Activity, label: 'Active Now', value: stats.active, color: 'from-green-400 to-emerald-500' },
              { icon: Users, label: 'Participants', value: stats.participants, color: 'from-emerald-500 to-teal-500' },
              { icon: TrendingUp, label: 'Completed', value: stats.ended, color: 'from-teal-400 to-cyan-500' }
            ].map((stat, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                <Card className="glass-card hover-glow group cursor-pointer">
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between mb-3">
                      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.color} p-0.5`}>
                        <div className="w-full h-full rounded-xl bg-background flex items-center justify-center">
                          <stat.icon className="w-4 h-4 group-hover:scale-110 transition-transform" />
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <p className="text-2xl font-bold font-display">{stat.value}</p>
                    <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Tabs */}
          <Tabs defaultValue="edit" className="space-y-6">
            <TabsList className="bg-white/5">
              <TabsTrigger value="edit" className="data-[state=active]:bg-lime-500/20 data-[state=active]:text-lime-400">
                <Edit3 className="w-4 h-4 mr-2" />Edit Profile
              </TabsTrigger>
              <TabsTrigger value="history" className="data-[state=active]:bg-lime-500/20 data-[state=active]:text-lime-400">
                <Video className="w-4 h-4 mr-2" />Meeting History
              </TabsTrigger>
            </TabsList>

            <TabsContent value="edit">
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="font-display">Profile Information</CardTitle>
                  <CardDescription>Update your personal details</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input id="name" value={name} onChange={(e) => setName(e.target.value)} className="pl-10 h-11 bg-white/5 border-white/10 focus:border-lime-500/50 rounded-xl" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input id="email" value={email} disabled className="pl-10 h-11 bg-white/5 border-white/10 rounded-xl opacity-60" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Phone Number</Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input placeholder="+1 (555) 000-0000" className="pl-10 h-11 bg-white/5 border-white/10 rounded-xl" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Location</Label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input placeholder="City, Country" className="pl-10 h-11 bg-white/5 border-white/10 rounded-xl" />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="history">
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle className="font-display">Meeting History</CardTitle>
                  <CardDescription>Your recent meetings</CardDescription>
                </CardHeader>
                <CardContent>
                  {loadingMeetings ? (
                    <div className="space-y-4">
                      {[...Array(3)].map((_, i) => (
                        <div key={i} className="animate-pulse flex items-center gap-4 p-4 rounded-xl bg-white/5">
                          <div className="w-10 h-10 rounded-xl bg-white/10" />
                          <div className="flex-1 space-y-2">
                            <div className="h-4 bg-white/10 rounded w-1/3" />
                            <div className="h-3 bg-white/10 rounded w-1/4" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : meetings.length === 0 ? (
                    <div className="text-center py-16">
                      <Video className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">No meetings yet</p>
                      <Button onClick={() => navigate('/dashboard')} className="mt-4 bg-gradient-to-r from-lime-400 to-emerald-500 text-black">
                        <Video className="w-4 h-4 mr-2" />Create Meeting
                      </Button>
                    </div>
                  ) : (
                    <ScrollArea className="h-[400px]">
                      <div className="space-y-2">
                        {meetings.map((meeting) => (
                          <motion.div key={meeting.id} whileHover={{ scale: 1.01 }} className="flex items-center justify-between p-4 rounded-xl hover:bg-white/5 transition-colors border border-white/5">
                            <div className="flex items-center space-x-4">
                              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-lime-500/20 to-emerald-500/20 flex items-center justify-center">
                                <Video className="w-5 h-5 text-lime-400" />
                              </div>
                              <div>
                                <h4 className="font-medium">{meeting.title}</h4>
                                <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                                  <span className="flex items-center"><Calendar className="w-3 h-3 mr-1" />{formatDate(meeting.created_at)}</span>
                                  <span className="flex items-center"><Users className="w-3 h-3 mr-1" />{meeting.participants_count || 0}</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              {getStatusBadge(meeting.status)}
                              <span className="text-xs text-muted-foreground font-mono">{meeting.meeting_id}</span>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}