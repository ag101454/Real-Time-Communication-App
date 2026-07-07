import { useState } from 'react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  X, Copy, Check, Link, Mail, MessageCircle,
  Share2, Users, Send
} from 'lucide-react'

export default function ShareMeeting({ isOpen, onClose, meetingId, meetingUrl }) {
  const [copied, setCopied] = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const [email, setEmail] = useState('')
  const [emails, setEmails] = useState([])

  const shareUrl = meetingUrl || `${window.location.origin}/meeting/${meetingId}`

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleCopyId = () => {
    navigator.clipboard.writeText(meetingId)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleAddEmail = (e) => {
    e.preventDefault()
    if (email && email.includes('@') && !emails.includes(email)) {
      setEmails([...emails, email])
      setEmail('')
    }
  }

  const handleRemoveEmail = (emailToRemove) => {
    setEmails(emails.filter(e => e !== emailToRemove))
  }

  const handleSendInvites = () => {
    setEmailSent(true)
    setTimeout(() => {
      setEmailSent(false)
      setEmails([])
    }, 3000)
  }

  const shareViaWebShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join My Meeting',
          text: `Join my video meeting on FreshConnect!\n\nMeeting ID: ${meetingId}`,
          url: shareUrl,
        })
      } catch (err) {
        console.log('Share cancelled')
      }
    } else {
      handleCopyLink()
    }
  }

  const shareViaEmail = () => {
    const subject = encodeURIComponent('Join My Meeting on FreshConnect')
    const body = encodeURIComponent(
      `Hi,\n\nI'd like to invite you to a video meeting on FreshConnect.\n\n` +
      `Join the meeting: ${shareUrl}\n` +
      `Meeting ID: ${meetingId}\n\n` +
      `See you there!`
    )
    window.open(`mailto:?subject=${subject}&body=${body}`)
  }

  const shareViaWhatsApp = () => {
    const text = encodeURIComponent(
      `Join my video meeting on FreshConnect! 🎥\n\n` +
      `🔗 ${shareUrl}\n` +
      `🆔 Meeting ID: ${meetingId}`
    )
    window.open(`https://wa.me/?text=${text}`)
  }

  if (!isOpen) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-card border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/5">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-lime-400 to-emerald-500 rounded-xl flex items-center justify-center">
              <Share2 className="w-5 h-5 text-black" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-display">Share Meeting</h2>
              <p className="text-sm text-muted-foreground">Invite people to join this meeting</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/5 text-muted-foreground hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Meeting Link */}
          <div className="space-y-3">
            <label className="text-sm font-medium">Meeting Link</label>
            <div className="flex items-center space-x-2">
              <div className="relative flex-1">
                <Link className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-lime-400" />
                <Input
                  value={shareUrl}
                  readOnly
                  className="pl-10 h-11 bg-white/5 border-white/10 rounded-xl text-sm font-mono pr-20"
                />
                <Button
                  size="sm"
                  onClick={handleCopyLink}
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-9 bg-gradient-to-r from-lime-400 to-emerald-500 hover:from-lime-500 hover:to-emerald-600 text-black text-xs"
                >
                  {copied ? <Check className="w-3.5 h-3.5 mr-1" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
                  {copied ? 'Copied!' : 'Copy'}
                </Button>
              </div>
            </div>
          </div>

          {/* Meeting ID */}
          <div className="space-y-3">
            <label className="text-sm font-medium">Meeting ID</label>
            <div className="flex items-center space-x-2">
              <Input
                value={meetingId}
                readOnly
                className="h-11 bg-white/5 border-white/10 rounded-xl font-mono text-lg text-center tracking-wider"
              />
              <Button
                variant="outline"
                size="icon"
                onClick={handleCopyId}
                className="h-11 w-11 border-white/10 hover:bg-lime-500/10 hover:text-lime-400 flex-shrink-0"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          </div>

          <Separator className="bg-white/5" />

          {/* Quick Share Options */}
          <div className="space-y-3">
            <label className="text-sm font-medium">Quick Share</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={shareViaWebShare}
                className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white/5 border border-white/5 hover:bg-lime-500/10 hover:border-lime-500/30 transition-all group"
              >
                <Share2 className="w-5 h-5 text-muted-foreground group-hover:text-lime-400" />
                <span className="text-xs">Copy Link</span>
              </button>
              <button
                onClick={shareViaEmail}
                className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white/5 border border-white/5 hover:bg-lime-500/10 hover:border-lime-500/30 transition-all group"
              >
                <Mail className="w-5 h-5 text-muted-foreground group-hover:text-lime-400" />
                <span className="text-xs">Email</span>
              </button>
              <button
                onClick={shareViaWhatsApp}
                className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white/5 border border-white/5 hover:bg-lime-500/10 hover:border-lime-500/30 transition-all group"
              >
                <MessageCircle className="w-5 h-5 text-muted-foreground group-hover:text-lime-400" />
                <span className="text-xs">WhatsApp</span>
              </button>
            </div>
          </div>

          <Separator className="bg-white/5" />

          {/* Invite by Email */}
          <div className="space-y-3">
            <label className="text-sm font-medium">Invite by Email</label>
            <form onSubmit={handleAddEmail} className="flex items-center space-x-2">
              <div className="relative flex-1">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="colleague@company.com"
                  className="pl-10 h-11 bg-white/5 border-white/10 rounded-xl"
                />
              </div>
              <Button type="submit" size="icon" className="h-11 w-11 bg-gradient-to-r from-lime-400 to-emerald-500 text-black flex-shrink-0">
                <Send className="w-4 h-4" />
              </Button>
            </form>

            {emails.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {emails.map((e) => (
                  <Badge key={e} className="bg-lime-500/10 text-lime-400 border border-lime-500/20 flex items-center gap-1.5 py-1.5">
                    {e}
                    <button onClick={() => handleRemoveEmail(e)} className="hover:text-red-400">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}

            {emails.length > 0 && (
              <Button
                onClick={handleSendInvites}
                className="w-full bg-gradient-to-r from-lime-400 to-emerald-500 hover:from-lime-500 hover:to-emerald-600 text-black shadow-lg shadow-lime-500/25"
              >
                {emailSent ? (
                  <>
                    <Check className="w-4 h-4 mr-2" />Invites Sent!
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />Send {emails.length} Invite{emails.length > 1 ? 's' : ''}
                  </>
                )}
              </Button>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-white/5 bg-white/5 rounded-b-2xl">
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <Users className="w-4 h-4" />
            <span>Anyone with the link can join</span>
          </div>
          <Button variant="outline" onClick={onClose} className="border-white/10">
            Done
          </Button>
        </div>
      </motion.div>
    </motion.div>
  )
}