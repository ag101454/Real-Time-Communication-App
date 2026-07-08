import { useState, useRef, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import {
  Pencil,
  Eraser,
  Square,
  Circle,
  Type,
  Undo2,
  Redo2,
  Trash2,
  Palette,
  Minus,
  Plus,
  Download
} from 'lucide-react'

const COLORS = [
  '#ffffff', '#000000', '#ef4444', '#f97316', '#f59e0b',
  '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'
]

const TOOLS = {
  PEN: 'pen',
  ERASER: 'eraser',
  RECTANGLE: 'rectangle',
  CIRCLE: 'circle',
  TEXT: 'text'
}

export default function Whiteboard({ socket, roomId, isOpen, onClose }) {
  const canvasRef = useRef(null)
  const ctxRef = useRef(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [tool, setTool] = useState(TOOLS.PEN)
  const [color, setColor] = useState('#ffffff')
  const [brushSize, setBrushSize] = useState(3)
  const [history, setHistory] = useState([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const [textInput, setTextInput] = useState(null)

  // Initialize canvas
  useEffect(() => {
    if (!canvasRef.current) return
    
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    
    canvas.width = canvas.offsetWidth
    canvas.height = canvas.offsetHeight
    
    ctx.strokeStyle = color
    ctx.lineWidth = brushSize
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    
    ctxRef.current = ctx
    
    // Save initial state
    const initialState = canvas.toDataURL()
    setHistory([initialState])
    setHistoryIndex(0)
  }, [])

  // Update context when color or brush size changes
  useEffect(() => {
    if (!ctxRef.current) return
    ctxRef.current.strokeStyle = tool === TOOLS.ERASER ? '#1e293b' : color
    ctxRef.current.lineWidth = tool === TOOLS.ERASER ? brushSize * 2 : brushSize
  }, [color, brushSize, tool])

  // Handle socket drawing events
  useEffect(() => {
    if (!socket) return

    socket.on('drawing', (drawData) => {
      drawFromData(drawData)
    })

    socket.on('whiteboard-clear', () => {
      clearCanvas(false)
    })

    return () => {
      socket.off('drawing')
      socket.off('whiteboard-clear')
    }
  }, [socket])

  const saveState = useCallback(() => {
    if (!canvasRef.current) return
    const canvas = canvasRef.current
    const dataUrl = canvas.toDataURL()
    
    setHistory(prev => {
      const newHistory = prev.slice(0, historyIndex + 1)
      newHistory.push(dataUrl)
      return newHistory.slice(-50) // Keep last 50 states
    })
    setHistoryIndex(prev => Math.min(prev + 1, 49))
  }, [historyIndex])

  const restoreState = useCallback((index) => {
    if (!canvasRef.current || !ctxRef.current) return
    
    const img = new Image()
    img.src = history[index]
    img.onload = () => {
      const ctx = ctxRef.current
      const canvas = canvasRef.current
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0)
    }
  }, [history])

  const drawFromData = useCallback((drawData) => {
    if (!ctxRef.current) return
    const ctx = ctxRef.current

    if (drawData.type === 'text') {
      ctx.font = `${drawData.brushSize * 5}px Arial`
      ctx.fillStyle = drawData.color
      ctx.fillText(drawData.text, drawData.x, drawData.y)
      return
    }

    ctx.strokeStyle = drawData.eraser ? '#1e293b' : drawData.color
    ctx.lineWidth = drawData.eraser ? drawData.brushSize * 2 : drawData.brushSize
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    if (drawData.type === 'line') {
      ctx.beginPath()
      ctx.moveTo(drawData.startX, drawData.startY)
      ctx.lineTo(drawData.x, drawData.y)
      ctx.stroke()
    } else if (drawData.type === 'rectangle') {
      const width = drawData.x - drawData.startX
      const height = drawData.y - drawData.startY
      ctx.beginPath()
      ctx.rect(drawData.startX, drawData.startY, width, height)
      ctx.stroke()
    } else if (drawData.type === 'circle') {
      const radius = Math.sqrt(
        Math.pow(drawData.x - drawData.startX, 2) + Math.pow(drawData.y - drawData.startY, 2)
      )
      ctx.beginPath()
      ctx.arc(drawData.startX, drawData.startY, radius, 0, Math.PI * 2)
      ctx.stroke()
    }
  }, [])

  const getCoordinates = (e) => {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const clientX = e.touches ? e.touches[0].clientX : e.clientX
    const clientY = e.touches ? e.touches[0].clientY : e.clientY
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    }
  }

  const startDrawing = (e) => {
    const { x, y } = getCoordinates(e)
    
    if (tool === TOOLS.TEXT) {
      setTextInput({ x, y })
      return
    }
    
    setIsDrawing(true)
    ctxRef.current.beginPath()
    ctxRef.current.moveTo(x, y)
    
    // Save start point for shapes
    e.startX = x
    e.startY = y
  }

  const draw = (e) => {
    if (!isDrawing) return
    
    const { x, y } = getCoordinates(e)
    const ctx = ctxRef.current
    
    if (tool === TOOLS.PEN || tool === TOOLS.ERASER) {
      ctx.lineTo(x, y)
      ctx.stroke()
      
      // Emit drawing data
      socket.emit('drawing', {
        roomId,
        drawData: {
          type: 'line',
          startX: e.startX,
          startY: e.startY,
          x,
          y,
          color,
          brushSize,
          eraser: tool === TOOLS.ERASER
        }
      })
    }
  }

  const stopDrawing = (e) => {
    if (!isDrawing) return
    
    const { x, y } = getCoordinates(e)
    const ctx = ctxRef.current
    
    if (tool === TOOLS.RECTANGLE) {
      const width = x - e.startX
      const height = y - e.startY
      ctx.beginPath()
      ctx.rect(e.startX, e.startY, width, height)
      ctx.stroke()
      
      socket.emit('drawing', {
        roomId,
        drawData: {
          type: 'rectangle',
          startX: e.startX,
          startY: e.startY,
          x,
          y,
          color,
          brushSize
        }
      })
    } else if (tool === TOOLS.CIRCLE) {
      const radius = Math.sqrt(
        Math.pow(x - e.startX, 2) + Math.pow(y - e.startY, 2)
      )
      ctx.beginPath()
      ctx.arc(e.startX, e.startY, radius, 0, Math.PI * 2)
      ctx.stroke()
      
      socket.emit('drawing', {
        roomId,
        drawData: {
          type: 'circle',
          startX: e.startX,
          startY: e.startY,
          x,
          y,
          color,
          brushSize
        }
      })
    }
    
    setIsDrawing(false)
    saveState()
  }

  const handleTextSubmit = (e) => {
    if (e.key === 'Enter' && textInput) {
      const ctx = ctxRef.current
      ctx.font = `${brushSize * 5}px Arial`
      ctx.fillStyle = color
      ctx.fillText(e.target.value, textInput.x, textInput.y)
      
      socket.emit('drawing', {
        roomId,
        drawData: {
          type: 'text',
          x: textInput.x,
          y: textInput.y,
          text: e.target.value,
          color,
          brushSize
        }
      })
      
      setTextInput(null)
      saveState()
    }
  }

  const undo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1
      setHistoryIndex(newIndex)
      restoreState(newIndex)
    }
  }

  const redo = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1
      setHistoryIndex(newIndex)
      restoreState(newIndex)
    }
  }

  const clearCanvas = (emit = true) => {
    if (!canvasRef.current || !ctxRef.current) return
    
    const ctx = ctxRef.current
    const canvas = canvasRef.current
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    saveState()
    
    if (emit && socket) {
      socket.emit('drawing', {
        roomId,
        drawData: { type: 'clear' }
      })
    }
  }

  const downloadCanvas = () => {
    if (!canvasRef.current) return
    const link = document.createElement('a')
    link.download = 'whiteboard.png'
    link.href = canvasRef.current.toDataURL()
    link.click()
  }

  if (!isOpen) return null

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
    >
      <div className="bg-slate-900 rounded-xl overflow-hidden w-full max-w-6xl h-[80vh] flex flex-col">
        {/* Toolbar */}
        <div className="bg-slate-800 border-b border-slate-700 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {/* Tools */}
            <div className="flex items-center space-x-1 bg-slate-700 rounded-lg p-1">
              <button
                onClick={() => setTool(TOOLS.PEN)}
                className={`p-2 rounded ${tool === TOOLS.PEN ? 'bg-primary text-white' : 'text-slate-400 hover:text-white'}`}
                title="Pen"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                onClick={() => setTool(TOOLS.ERASER)}
                className={`p-2 rounded ${tool === TOOLS.ERASER ? 'bg-primary text-white' : 'text-slate-400 hover:text-white'}`}
                title="Eraser"
              >
                <Eraser className="w-4 h-4" />
              </button>
              <button
                onClick={() => setTool(TOOLS.RECTANGLE)}
                className={`p-2 rounded ${tool === TOOLS.RECTANGLE ? 'bg-primary text-white' : 'text-slate-400 hover:text-white'}`}
                title="Rectangle"
              >
                <Square className="w-4 h-4" />
              </button>
              <button
                onClick={() => setTool(TOOLS.CIRCLE)}
                className={`p-2 rounded ${tool === TOOLS.CIRCLE ? 'bg-primary text-white' : 'text-slate-400 hover:text-white'}`}
                title="Circle"
              >
                <Circle className="w-4 h-4" />
              </button>
              <button
                onClick={() => setTool(TOOLS.TEXT)}
                className={`p-2 rounded ${tool === TOOLS.TEXT ? 'bg-primary text-white' : 'text-slate-400 hover:text-white'}`}
                title="Text"
              >
                <Type className="w-4 h-4" />
              </button>
            </div>

            {/* Colors */}
            <div className="flex items-center space-x-1 ml-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-6 h-6 rounded-full border-2 transition-all ${
                    color === c ? 'border-white scale-110' : 'border-transparent hover:scale-105'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>

            {/* Brush Size */}
            <div className="flex items-center space-x-2 ml-4 w-32">
              <Minus className="w-3 h-3 text-slate-400" />
              <Slider
                value={[brushSize]}
                onValueChange={(value) => setBrushSize(value[0])}
                min={1}
                max={20}
                step={1}
                className="flex-1"
              />
              <Plus className="w-3 h-3 text-slate-400" />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button onClick={undo} disabled={historyIndex <= 0} className="p-2 rounded text-slate-400 hover:text-white hover:bg-slate-700 disabled:opacity-30" title="Undo">
              <Undo2 className="w-4 h-4" />
            </button>
            <button onClick={redo} disabled={historyIndex >= history.length - 1} className="p-2 rounded text-slate-400 hover:text-white hover:bg-slate-700 disabled:opacity-30" title="Redo">
              <Redo2 className="w-4 h-4" />
            </button>
            <button onClick={clearCanvas} className="p-2 rounded text-slate-400 hover:text-white hover:bg-slate-700" title="Clear">
              <Trash2 className="w-4 h-4" />
            </button>
            <button onClick={downloadCanvas} className="p-2 rounded text-slate-400 hover:text-white hover:bg-slate-700" title="Download">
              <Download className="w-4 h-4" />
            </button>
            <button onClick={onClose} className="ml-4 px-4 py-2 rounded-lg bg-slate-700 text-white hover:bg-slate-600">
              Close
            </button>
          </div>
        </div>

        {/* Canvas */}
        <div className="flex-1 relative bg-slate-950">
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full cursor-crosshair"
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
          />
          
          {textInput && (
            <input
              autoFocus
              className="absolute bg-transparent border-b-2 border-white text-white outline-none"
              style={{ left: textInput.x, top: textInput.y }}
              onKeyDown={handleTextSubmit}
              onBlur={() => setTextInput(null)}
            />
          )}
        </div>
      </div>
    </motion.div>
  )
}