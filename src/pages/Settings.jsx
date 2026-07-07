import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  ArrowLeft, Sun, Moon, Monitor, Bell, Mic, Video, Shield,
  Save, Check, Palette, Volume2, Globe, Key, Lock, Mail, Cloud, Eye
} from 'lucide-react'

export default function Settings() {
  const navigate = useNavigate()
  const { profile } = useAuth()
  
  const [settings, setSettings] = useState({
    theme: 'system',
    notifications: true,
    microphone: true,
    camera: true,
    showEmail: false,
    autoJoin: true,
    soundAlerts: true,
    lowBandwidth: false
  })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [activeTab, setActiveTab] = useState('appearance')

  useEffect(() => {
    if (profile?.settings) {
      setSettings(prev => ({ ...prev, ...profile.settings }))
    }
    const savedTheme = localStorage.getItem('vite-ui-theme') || 'system'
    setSettings(prev => ({ ...prev, theme: savedTheme }))
  }, [profile])

  const handleThemeChange = (value) => {
    localStorage.setItem('vite-ui-theme', value)
    const root = window.document.documentElement
    root.classList.remove('light', 'dark')
    if (value === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
      root.classList.add(systemTheme)
    } else {
      root.classList.add(value)
    }
    setSettings(prev => ({ ...prev, theme: value }))
  }

  const handleToggle = (key) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const handleSave = async () => {
    setSaving(true)
    setMessage('')
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      if (!token) {
        setSaving(false)
        return
      }
      const response = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ settings })
      })
      if (!response.ok) throw new Error('Failed to save settings')
      setMessage('Settings saved successfully!')
      setTimeout(() => setMessage(''), 3000)
    } catch (err) {
      console.error('Error saving settings:', err)
      setMessage('Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  const tabs = [
    { id: 'appearance', icon: Palette, label: 'Appearance' },
    { id: 'notifications', icon: Bell, label: 'Notifications' },
    { id: 'audio-video', icon: Video, label: 'Audio/Video' },
    { id: 'privacy', icon: Shield, label: 'Privacy' },
    { id: 'account', icon: Key, label: 'Account' }
  ]

  const themeOptions = [
    { value: 'light', icon: Sun, label: 'Light Mode' },
    { value: 'dark', icon: Moon, label: 'Dark Mode' },
    { value: 'system', icon: Monitor, label: 'System Default' }
  ]

  const toggleItems = {
    notifications: [
      { key: 'notifications', icon: Bell, label: 'Meeting Notifications', desc: 'Get notified when meetings start' },
      { key: 'soundAlerts', icon: Volume2, label: 'Sound Alerts', desc: 'Play sound when someone joins' }
    ],
    'audio-video': [
      { key: 'microphone', icon: Mic, label: 'Microphone', desc: 'Turn on mic when joining meetings' },
      { key: 'camera', icon: Video, label: 'Camera', desc: 'Turn on camera when joining meetings' }
    ],
    privacy: [
      { key: 'showEmail', icon: Eye, label: 'Show Email', desc: 'Show email to other participants' },
      { key: 'autoJoin', icon: Globe, label: 'Auto-Join', desc: 'Automatically join meetings when link is opened' }
    ]
  }

  const accountActions = [
    { icon: Lock, label: 'Change Password' },
    { icon: Mail, label: 'Email Preferences' },
    { icon: Cloud, label: 'Data & Storage' },
    { icon: Shield, label: 'Delete Account', danger: true }
  ]

  return (
    <div className="min-h-screen bg-background">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-lime-500/5 via-transparent to-transparent" />
      </div>

      <div className="relative z-10">
        <div className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-white/5">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center space-x-4">
                <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')} className="text-muted-foreground hover:text-lime-400">
                  <ArrowLeft className="w-4 h-4 mr-2" />Back to Dashboard
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {message && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-emerald-400 text-sm flex items-center gap-2">
              <Check className="w-4 h-4" />{message}
            </motion.div>
          )}

          <div className="flex flex-col lg:flex-row gap-8">
            <div className="lg:w-56 flex-shrink-0">
              <Card className="glass-card">
                <CardContent className="p-2">
                  <div className="space-y-1">
                    {tabs.map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-sm transition-all ${
                          activeTab === tab.id
                            ? 'bg-lime-500/10 text-lime-400 font-medium'
                            : 'text-muted-foreground hover:text-foreground hover:bg-white/5'
                        }`}
                      >
                        <tab.icon className="w-4 h-4" />
                        <span>{tab.label}</span>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
              <Button onClick={handleSave} disabled={saving} className="w-full mt-4 bg-gradient-to-r from-lime-400 to-emerald-500 hover:from-lime-500 hover:to-emerald-600 text-black shadow-lg shadow-lime-500/25 lg:hidden">
                <Save className="w-4 h-4 mr-2" />{saving ? 'Saving...' : 'Save Settings'}
              </Button>
            </div>

            <div className="flex-1">
              <Card className="glass-card">
                {activeTab === 'appearance' && (
                  <>
                    <CardHeader>
                      <CardTitle className="text-xl font-display flex items-center gap-2">
                        <Palette className="w-5 h-5 text-lime-400" />Appearance
                      </CardTitle>
                      <CardDescription>Choose how the app looks</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="space-y-2">
                        <Label>Theme Preference</Label>
                        <Select value={settings.theme} onValueChange={handleThemeChange}>
                          <SelectTrigger className="h-11 bg-white/5 border-white/10 rounded-xl">
                            <SelectValue placeholder="Select theme" />
                          </SelectTrigger>
                          <SelectContent>
                            {themeOptions.map(opt => (
                              <SelectItem key={opt.value} value={opt.value}>
                                <div className="flex items-center gap-2"><opt.icon className="w-4 h-4" />{opt.label}</div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        {themeOptions.map(({ value, icon: Icon, label }) => (
                          <button
                            key={value}
                            onClick={() => handleThemeChange(value)}
                            className={`p-4 rounded-xl border-2 transition-all text-center ${
                              settings.theme === value ? 'border-lime-400 bg-lime-500/10' : 'border-white/5 hover:border-white/20 bg-white/5'
                            }`}
                          >
                            <Icon className="w-5 h-5 mx-auto mb-2" />
                            <p className="text-xs font-medium">{label.split(' ')[0]}</p>
                          </button>
                        ))}
                      </div>
                    </CardContent>
                  </>
                )}

                {['notifications', 'audio-video', 'privacy'].includes(activeTab) && (
                  <>
                    <CardHeader>
                      <CardTitle className="text-xl font-display flex items-center gap-2">
                        {activeTab === 'notifications' && <Bell className="w-5 h-5 text-lime-400" />}
                        {activeTab === 'audio-video' && <Video className="w-5 h-5 text-lime-400" />}
                        {activeTab === 'privacy' && <Shield className="w-5 h-5 text-lime-400" />}
                        {activeTab === 'notifications' && 'Notifications'}
                        {activeTab === 'audio-video' && 'Audio & Video'}
                        {activeTab === 'privacy' && 'Privacy'}
                      </CardTitle>
                      <CardDescription>Manage your {activeTab.replace('-', ' ')} settings</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {toggleItems[activeTab]?.map(({ key, icon: Icon, label, desc }) => (
                        <div key={key} className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5">
                          <div className="flex items-center space-x-3">
                            <Icon className="w-5 h-5 text-lime-400" />
                            <div>
                              <p className="font-medium text-sm">{label}</p>
                              <p className="text-xs text-muted-foreground">{desc}</p>
                            </div>
                          </div>
                          <Switch checked={settings[key]} onCheckedChange={() => handleToggle(key)} />
                        </div>
                      ))}
                    </CardContent>
                  </>
                )}

                {activeTab === 'account' && (
                  <>
                    <CardHeader>
                      <CardTitle className="text-xl font-display flex items-center gap-2">
                        <Key className="w-5 h-5 text-lime-400" />Account
                      </CardTitle>
                      <CardDescription>Manage your account</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {accountActions.map(({ icon: Icon, label, danger }, i) => (
                        <Button
                          key={i}
                          variant="outline"
                          className={`w-full justify-start border-white/10 h-11 rounded-xl ${
                            danger ? 'hover:bg-red-500/10 hover:text-red-400' : 'hover:bg-lime-500/10 hover:text-lime-400'
                          }`}
                        >
                          <Icon className="w-4 h-4 mr-3" />{label}
                        </Button>
                      ))}
                    </CardContent>
                  </>
                )}
              </Card>

              <div className="flex justify-end mt-6">
                <Button onClick={handleSave} disabled={saving} size="lg" className="hidden lg:flex bg-gradient-to-r from-lime-400 to-emerald-500 hover:from-lime-500 hover:to-emerald-600 text-black shadow-lg shadow-lime-500/25">
                  <Save className="w-4 h-4 mr-2" />{saving ? 'Saving...' : 'Save All Settings'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}