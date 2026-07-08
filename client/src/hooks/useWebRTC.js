import { useRef, useCallback, useState } from 'react';

const configuration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};

export function useWebRTC(socket, roomId) {
  const [peers, setPeers] = useState(new Map());
  const localStreamRef = useRef(null);
  const peerConnectionsRef = useRef(new Map());

  // Initialize local media stream
  const initLocalStream = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
      localStreamRef.current = stream;
      return stream;
    } catch (error) {
      console.error('Error accessing media devices:', error);
      return null;
    }
  }, []);

  // Create peer connection for a specific user
  const createPeerConnection = useCallback((userId) => {
    if (peerConnectionsRef.current.has(userId)) {
      return peerConnectionsRef.current.get(userId);
    }

    const peerConnection = new RTCPeerConnection(configuration);
    peerConnectionsRef.current.set(userId, peerConnection);

    // Add local stream to peer connection
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => {
        peerConnection.addTrack(track, localStreamRef.current);
      });
    }

    // Handle ICE candidates
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('ice-candidate', {
          candidate: event.candidate,
          to: userId
        });
      }
    };

    // Handle remote stream
    peerConnection.ontrack = (event) => {
      setPeers(prev => {
        const newPeers = new Map(prev);
        newPeers.set(userId, {
          stream: event.streams[0],
          connection: peerConnection
        });
        return newPeers;
      });
    };

    // Handle connection state changes
    peerConnection.onconnectionstatechange = () => {
      if (peerConnection.connectionState === 'disconnected' || 
          peerConnection.connectionState === 'failed') {
        closePeerConnection(userId);
      }
    };

    return peerConnection;
  }, [socket]);

  // Create offer for a new peer
  const createOffer = useCallback(async (userId) => {
    const peerConnection = createPeerConnection(userId);
    
    try {
      const offer = await peerConnection.createOffer();
      await peerConnection.setLocalDescription(offer);
      
      socket.emit('offer', {
        offer,
        to: userId
      });
    } catch (error) {
      console.error('Error creating offer:', error);
    }
  }, [socket, createPeerConnection]);

  // Handle incoming offer
  const handleOffer = useCallback(async ({ offer, from }) => {
    const peerConnection = createPeerConnection(from);
    
    try {
      await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);
      
      socket.emit('answer', {
        answer,
        to: from
      });
    } catch (error) {
      console.error('Error handling offer:', error);
    }
  }, [socket, createPeerConnection]);

  // Handle incoming answer
  const handleAnswer = useCallback(async ({ answer, from }) => {
    const peerConnection = peerConnectionsRef.current.get(from);
    
    if (peerConnection) {
      try {
        await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
      } catch (error) {
        console.error('Error handling answer:', error);
      }
    }
  }, []);

  // Handle ICE candidate
  const handleIceCandidate = useCallback(async ({ candidate, from }) => {
    const peerConnection = peerConnectionsRef.current.get(from);
    
    if (peerConnection) {
      try {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (error) {
        console.error('Error adding ICE candidate:', error);
      }
    }
  }, []);

  // Close a specific peer connection
  const closePeerConnection = useCallback((userId) => {
    const peerConnection = peerConnectionsRef.current.get(userId);
    
    if (peerConnection) {
      peerConnection.close();
      peerConnectionsRef.current.delete(userId);
      
      setPeers(prev => {
        const newPeers = new Map(prev);
        newPeers.delete(userId);
        return newPeers;
      });
    }
  }, []);

  // Close all connections
  const closeAllConnections = useCallback(() => {
    peerConnectionsRef.current.forEach((peerConnection) => {
      peerConnection.close();
    });
    peerConnectionsRef.current.clear();
    setPeers(new Map());
  }, []);

  // Toggle local audio
  const toggleAudio = useCallback((enabled) => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach(track => {
        track.enabled = enabled;
      });
    }
  }, []);

  // Toggle local video
  const toggleVideo = useCallback((enabled) => {
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach(track => {
        track.enabled = enabled;
      });
    }
  }, []);

  // Start screen sharing
  const startScreenShare = useCallback(async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true
      });

      // Replace video track in all peer connections
      const videoTrack = screenStream.getVideoTracks()[0];
      
      peerConnectionsRef.current.forEach((peerConnection) => {
        const sender = peerConnection.getSenders().find(s => 
          s.track && s.track.kind === 'video'
        );
        if (sender) {
          sender.replaceTrack(videoTrack);
        }
      });

      // Stop screen share when user clicks "Stop Sharing"
      videoTrack.onended = () => {
        if (localStreamRef.current) {
          const localVideoTrack = localStreamRef.current.getVideoTracks()[0];
          peerConnectionsRef.current.forEach((peerConnection) => {
            const sender = peerConnection.getSenders().find(s => 
              s.track && s.track.kind === 'video'
            );
            if (sender && localVideoTrack) {
              sender.replaceTrack(localVideoTrack);
            }
          });
        }
      };

      return screenStream;
    } catch (error) {
      console.error('Error sharing screen:', error);
      return null;
    }
  }, []);

  return {
    localStream: localStreamRef,
    peers,
    initLocalStream,
    createOffer,
    handleOffer,
    handleAnswer,
    handleIceCandidate,
    closeAllConnections,
    closePeerConnection,
    toggleAudio,
    toggleVideo,
    startScreenShare
  };
}