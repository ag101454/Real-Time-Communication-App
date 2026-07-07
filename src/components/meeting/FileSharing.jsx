import { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Upload,
  X,
  File,
  FileImage,
  FileText,
  FileSpreadsheet,
  Download,
  Trash2,
  Paperclip
} from 'lucide-react'

function getFileIcon(fileType) {
  if (fileType.startsWith('image/')) return FileImage
  if (fileType.includes('pdf')) return FileText
  if (fileType.includes('spreadsheet') || fileType.includes('excel')) return FileSpreadsheet
  return File
}

function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
}

export default function FileSharing({ socket, roomId, isOpen, onClose }) {
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef(null)

  // Listen for incoming files
  useState(() => {
    if (!socket) return

    socket.on('file-shared', (fileData) => {
      setFiles(prev => [...prev, {
        ...fileData,
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        shared: true
      }])
    })

    return () => {
      socket.off('file-shared')
    }
  }, [socket])

  const handleFileSelect = (e) => {
    const selectedFiles = Array.from(e.target.files)
    uploadFiles(selectedFiles)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const droppedFiles = Array.from(e.dataTransfer.files)
    uploadFiles(droppedFiles)
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    setDragOver(true)
  }

  const handleDragLeave = () => {
    setDragOver(false)
  }

  const uploadFiles = async (filesToUpload) => {
    setUploading(true)
    
    for (let i = 0; i < filesToUpload.length; i++) {
      const file = filesToUpload[i]
      
      // Create object URL for preview
      const objectUrl = URL.createObjectURL(file)
      
      const fileData = {
        id: Date.now().toString() + i,
        name: file.name,
        type: file.type,
        size: file.size,
        url: objectUrl,
        timestamp: new Date().toISOString(),
        shared: false
      }

      setFiles(prev => [...prev, fileData])
      
      // Emit file to other participants
      if (socket) {
        socket.emit('file-share', {
          roomId,
          fileData
        })
      }
      
      setUploadProgress(((i + 1) / filesToUpload.length) * 100)
    }
    
    setUploading(false)
    setUploadProgress(0)
  }

  const downloadFile = (file) => {
    const link = document.createElement('a')
    link.href = file.url
    link.download = file.name
    link.click()
  }

  const removeFile = (fileId) => {
    setFiles(prev => prev.filter(f => f.id !== fileId))
  }

  if (!isOpen) return null

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
    >
      <div className="bg-slate-900 rounded-xl overflow-hidden w-full max-w-2xl h-[70vh] flex flex-col">
        {/* Header */}
        <div className="bg-slate-800 border-b border-slate-700 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Paperclip className="w-5 h-5 text-primary" />
            <div>
              <h2 className="text-lg font-semibold text-white">Shared Files</h2>
              <p className="text-sm text-slate-400">{files.length} files</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Upload Area */}
        <div
          className={`m-4 p-8 border-2 border-dashed rounded-xl text-center transition-colors ${
            dragOver 
              ? 'border-primary bg-primary/5' 
              : 'border-slate-700 hover:border-slate-500'
          }`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
        >
          <Upload className="w-12 h-12 text-slate-400 mx-auto mb-4" />
          <p className="text-slate-400 mb-2">
            Drag and drop files here, or{' '}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="text-primary hover:underline"
            >
              browse
            </button>
          </p>
          <p className="text-xs text-slate-500">Supports images, PDFs, documents, and more</p>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>

        {/* Upload Progress */}
        {uploading && (
          <div className="px-4 mb-4">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-400">Uploading files...</span>
              <span className="text-slate-400">{Math.round(uploadProgress)}%</span>
            </div>
            <Progress value={uploadProgress} className="h-2" />
          </div>
        )}

        {/* Files List */}
        <ScrollArea className="flex-1 px-4">
          <div className="space-y-2">
            {files.length === 0 ? (
              <div className="text-center py-12">
                <File className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                <p className="text-slate-500">No files shared yet</p>
              </div>
            ) : (
              files.map((file) => {
                const Icon = getFileIcon(file.type)
                return (
                  <motion.div
                    key={file.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-800 transition-colors group"
                  >
                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                      <div className="w-10 h-10 bg-slate-700 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Icon className="w-5 h-5 text-slate-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{file.name}</p>
                        <div className="flex items-center space-x-2 text-xs text-slate-400">
                          <span>{formatFileSize(file.size)}</span>
                          <span>•</span>
                          <span>{new Date(file.timestamp).toLocaleTimeString()}</span>
                          {file.shared && (
                            <>
                              <span>•</span>
                              <span className="text-blue-400">Shared</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => downloadFile(file)}
                        className="p-2 rounded text-slate-400 hover:text-white hover:bg-slate-700"
                        title="Download"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => removeFile(file.id)}
                        className="p-2 rounded text-slate-400 hover:text-red-400 hover:bg-slate-700"
                        title="Remove"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                )
              })
            )}
          </div>
        </ScrollArea>

        {/* Footer */}
        <div className="border-t border-slate-700 p-4 flex justify-end">
          <Button onClick={onClose} variant="outline">
            Close
          </Button>
        </div>
      </div>
    </motion.div>
  )
}