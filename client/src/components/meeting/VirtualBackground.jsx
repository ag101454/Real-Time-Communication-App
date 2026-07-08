import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  X, Image, Camera, Upload, Check, Sparkles, Monitor,
  Palette, SlidersHorizontal, Ban, RefreshCw
} from 'lucide-react'

const PRESET_BACKGROUNDS = [
  { id: 'blur', name: 'Blur', icon: '🔮', type: 'blur' },
  { id: 'office', name: 'Office', url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=400', type: 'image' },
  { id: 'nature', name: 'Nature', url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=400', type: 'image' },
  { id: 'cafe', name: 'Café', url: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=400', type: 'image' },
  { id: 'library', name: 'Library', url: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=400', type: 'image' },
  { id: 'space', name: 'Space', url: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=400', type: 'image' },
  { id: 'beach', name: 'Beach', url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400', type: 'image' },
  { id: 'gradient1', name: 'Sunset', url: 'https://images.unsplash.com/photo-1495616811223-4d98c6e9c869?w=400', type: 'image' },
  { id: 'gradient2', name: 'Forest', url: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=400', type: 'image' }
]

export default function VirtualBackground({ isOpen, onClose, currentBackground, onApply, videoRef }) {
  const [selectedBg, setSelectedBg] = useState(currentBackground || { type: 'none' })
  const [previewStream, setPreviewStream] = useState(null)
  const [customImage, setCustomImage] = useState(null)
  const fileInputRef = useRef(null)
  const previewVideoRef = useRef(null)

  useEffect(() => {
    if (isOpen && videoRef?.current?.srcObject) {
      setPreviewStream(videoRef.current.srcObject)
      if (previewVideoRef.current) {
        previewVideoRef.current.srcObject = videoRef.current.srcObject
      }
    }
  }, [isOpen, videoRef])

  const handleSelect = (bg) => {
    setSelectedBg(bg)
  }

  const handleApply = () => {
    onApply(selectedBg)
    onClose()
  }

  const handleRemove = () => {
    onApply({ type: 'none' })
    setSelectedBg({ type: 'none' })
    onClose()
  }

  const handleFileUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        const imageUrl = event.target.result
        setCustomImage(imageUrl)
        setSelectedBg({ type: 'image', url: imageUrl, custom: true })
      }
      reader.readAsDataURL(file)
    }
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
        className="bg-card border border-white/10 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/5">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-lime-400 to-emerald-500 rounded-xl flex items-center justify-center">
              <Palette className="w-5 h-5 text-black" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-display">Virtual Background</h2>
              <p className="text-sm text-muted-foreground">Choose or upload a background</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/5 text-muted-foreground hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Preview */}
        <div className="relative m-6 rounded-xl overflow-hidden border border-white/10 bg-black/40 aspect-video">
          {previewStream ? (
            <video
              ref={previewVideoRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Camera className="w-12 h-12 text-muted-foreground" />
            </div>
          )}
          
          {/* Selected Background Indicator */}
          {selectedBg.type !== 'none' && (
            <div className="absolute bottom-3 left-3">
              <Badge className="bg-lime-500/20 text-lime-400 border border-lime-500/30 backdrop-blur-sm">
                <Check className="w-3 h-3 mr-1" />
                {selectedBg.type === 'blur' ? 'Blur Effect' : selectedBg.custom ? 'Custom Image' : selectedBg.name}
              </Badge>
            </div>
          )}
        </div>

        {/* Background Options */}
        <div className="flex-1 overflow-hidden px-6">
          <Tabs defaultValue="presets" className="h-full flex flex-col">
            <TabsList className="bg-white/5 mb-4">
              <TabsTrigger value="presets" className="data-[state=active]:bg-lime-500/20 data-[state=active]:text-lime-400">
                <Sparkles className="w-4 h-4 mr-2" />Presets
              </TabsTrigger>
              <TabsTrigger value="upload" className="data-[state=active]:bg-lime-500/20 data-[state=active]:text-lime-400">
                <Upload className="w-4 h-4 mr-2" />Upload
              </TabsTrigger>
            </TabsList>

            <TabsContent value="presets" className="flex-1">
              <ScrollArea className="h-[220px]">
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 pb-2">
                  {/* None Option */}
                  <button
                    onClick={() => handleSelect({ type: 'none' })}
                    className={`relative aspect-video rounded-xl overflow-hidden border-2 transition-all group ${
                      selectedBg.type === 'none'
                        ? 'border-lime-400 shadow-lg shadow-lime-500/20'
                        : 'border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div className="w-full h-full bg-gradient-to-br from-slate-700 to-slate-800 flex items-center justify-center">
                      <Ban className="w-8 h-8 text-slate-500" />
                    </div>
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                      <span className="text-xs text-white font-medium">No Background</span>
                    </div>
                  </button>

                  {PRESET_BACKGROUNDS.map((bg) => (
                    <button
                      key={bg.id}
                      onClick={() => handleSelect(bg)}
                      className={`relative aspect-video rounded-xl overflow-hidden border-2 transition-all group ${
                        selectedBg.id === bg.id
                          ? 'border-lime-400 shadow-lg shadow-lime-500/20'
                          : 'border-white/10 hover:border-white/30'
                      }`}
                    >
                      {bg.type === 'blur' ? (
                        <div className="w-full h-full bg-gradient-to-br from-lime-500/20 to-emerald-500/20 flex items-center justify-center">
                          <div className="text-center">
                            <div className="text-3xl mb-1">{bg.icon}</div>
                            <span className="text-xs text-white/80">Blur</span>
                          </div>
                        </div>
                      ) : (
                        <img src={bg.url} alt={bg.name} className="w-full h-full object-cover" />
                      )}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                        <span className="text-xs text-white font-medium">{bg.name}</span>
                      </div>
                      {selectedBg.id === bg.id && (
                        <div className="absolute top-2 right-2 w-6 h-6 bg-lime-400 rounded-full flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 text-black" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="upload" className="flex-1">
              <div className="h-[220px] flex flex-col items-center justify-center">
                {customImage ? (
                  <div className="text-center space-y-4">
                    <img src={customImage} alt="Custom" className="w-48 h-28 object-cover rounded-xl border-2 border-lime-400" />
                    <p className="text-sm text-muted-foreground">Custom image selected</p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setCustomImage(null)
                        setSelectedBg({ type: 'none' })
                        fileInputRef.current.value = ''
                      }}
                      className="border-white/10 hover:bg-red-500/10 hover:text-red-400"
                    >
                      <X className="w-4 h-4 mr-2" />Remove
                    </Button>
                  </div>
                ) : (
                  <>
                    <Upload className="w-16 h-16 text-muted-foreground mb-4" />
                    <p className="text-muted-foreground mb-4 text-center max-w-xs">
                      Upload a custom image to use as your virtual background
                    </p>
                    <Button
                      onClick={() => fileInputRef.current?.click()}
                      className="bg-gradient-to-r from-lime-400 to-emerald-500 hover:from-lime-500 hover:to-emerald-600 text-black"
                    >
                      <Image className="w-4 h-4 mr-2" />Choose Image
                    </Button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <p className="text-xs text-muted-foreground mt-3">
                      Recommended: 16:9 ratio, max 10MB
                    </p>
                  </>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-white/5">
          <Button
            variant="outline"
            onClick={handleRemove}
            className="border-white/10 hover:bg-red-500/10 hover:text-red-400"
          >
            <X className="w-4 h-4 mr-2" />Remove Background
          </Button>
          <div className="flex items-center space-x-3">
            <Button variant="outline" onClick={onClose} className="border-white/10">
              Cancel
            </Button>
            <Button
              onClick={handleApply}
              className="bg-gradient-to-r from-lime-400 to-emerald-500 hover:from-lime-500 hover:to-emerald-600 text-black shadow-lg shadow-lime-500/25"
            >
              <Check className="w-4 h-4 mr-2" />Apply Background
            </Button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}