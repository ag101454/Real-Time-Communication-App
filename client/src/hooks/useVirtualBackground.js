import { useRef, useCallback, useState, useEffect } from 'react'

export function useVirtualBackground(stream) {
  const canvasRef = useRef(null)
  const [backgroundType, setBackgroundType] = useState('none') // 'none', 'blur', 'image'
  const [backgroundImage, setBackgroundImage] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const processedStreamRef = useRef(null)
  const animationFrameRef = useRef(null)

  // Apply blur effect using canvas
  const applyBlurEffect = useCallback((video, canvas) => {
    const ctx = canvas.getContext('2d')
    
    const draw = () => {
      if (!video || !canvas) return
      
      canvas.width = video.videoWidth || 640
      canvas.height = video.videoHeight || 480
      
      // Draw video frame
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      
      // Apply blur
      ctx.filter = 'blur(15px)'
      ctx.drawImage(canvas, 0, 0)
      ctx.filter = 'none'
      
      // Draw video on top (creates background blur effect)
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      
      animationFrameRef.current = requestAnimationFrame(draw)
    }
    
    draw()
  }, [])

  // Apply image background
  const applyImageBackground = useCallback((video, canvas, image) => {
    const ctx = canvas.getContext('2d')
    
    const draw = () => {
      if (!video || !canvas) return
      
      canvas.width = video.videoWidth || 640
      canvas.height = video.videoHeight || 480
      
      // Draw background image
      if (image) {
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      }
      
      // Draw video on top
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      
      animationFrameRef.current = requestAnimationFrame(draw)
    }
    
    draw()
  }, [])

  // Start virtual background processing
  const startProcessing = useCallback(async () => {
    if (!stream || !canvasRef.current) return null
    
    setIsProcessing(true)
    
    const video = document.createElement('video')
    video.srcObject = stream
    video.autoplay = true
    video.playsInline = true
    
    await video.play()
    
    const canvas = canvasRef.current
    
    if (backgroundType === 'blur') {
      applyBlurEffect(video, canvas)
    } else if (backgroundType === 'image' && backgroundImage) {
      const img = new Image()
      img.src = backgroundImage
      img.onload = () => applyImageBackground(video, canvas, img)
    } else {
      // No effect - just pass through
      const ctx = canvas.getContext('2d')
      const draw = () => {
        if (!video || !canvas) return
        canvas.width = video.videoWidth || 640
        canvas.height = video.videoHeight || 480
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        animationFrameRef.current = requestAnimationFrame(draw)
      }
      draw()
    }
    
    const processedStream = canvas.captureStream(30)
    processedStreamRef.current = processedStream
    
    return processedStream
  }, [stream, backgroundType, backgroundImage, applyBlurEffect, applyImageBackground])

  // Stop processing
  const stopProcessing = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }
    if (processedStreamRef.current) {
      processedStreamRef.current.getTracks().forEach(track => track.stop())
      processedStreamRef.current = null
    }
    setIsProcessing(false)
  }, [])

  // Set background type
  const changeBackground = useCallback((type, imageUrl = null) => {
    stopProcessing()
    setBackgroundType(type)
    if (imageUrl) setBackgroundImage(imageUrl)
  }, [stopProcessing])

  // Cleanup on unmount
  useEffect(() => {
    return () => stopProcessing()
  }, [stopProcessing])

  return {
    canvasRef,
    backgroundType,
    backgroundImage,
    isProcessing,
    processedStreamRef,
    startProcessing,
    stopProcessing,
    changeBackground,
    setBackgroundType,
    setBackgroundImage
  }
}