import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

export function useSocket(roomId, user) {
  const socketRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [messages, setMessages] = useState([]);
  const [connectionError, setConnectionError] = useState(null);

  useEffect(() => {
    if (!roomId || !user) return;

    // Connect to Socket.io server
    const socket = io('http://localhost:5000', {
        transports: ['polling', 'websocket'],
        withCredentials: true,
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000
      });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('Socket connected:', socket.id);
      setIsConnected(true);
      setConnectionError(null);

      // Join the meeting room
      socket.emit('join-room', {
        roomId,
        user: {
          id: user.id,
          name: user.user_metadata?.name || user.email,
          email: user.email
        }
      });
    });

    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      setConnectionError('Failed to connect to meeting server');
      setIsConnected(false);
    });

    socket.on('disconnect', () => {
      console.log('Socket disconnected');
      setIsConnected(false);
    });

    // Handle room participants
    socket.on('room-participants', (participantsList) => {
      console.log('Room participants:', participantsList);
      setParticipants(participantsList);
    });

    // Handle new user joining
    socket.on('user-connected', ({ user, participants }) => {
      console.log('User connected:', user);
      setParticipants(participants);
      
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        user: 'System',
        text: `${user.name} joined the meeting`,
        time: new Date().toLocaleTimeString(),
        type: 'system'
      }]);
    });

    // Handle user disconnecting
    socket.on('user-disconnected', ({ userId, name }) => {
      setParticipants(prev => prev.filter(p => p.id !== userId));
      
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        user: 'System',
        text: `${name} left the meeting`,
        time: new Date().toLocaleTimeString(),
        type: 'system'
      }]);
    });

    // Handle chat messages
    socket.on('chat-message', (message) => {
      setMessages(prev => [...prev, message]);
    });

    // Handle mic changes
    socket.on('user-mic-change', ({ userId, micOn }) => {
      setParticipants(prev => 
        prev.map(p => p.id === userId ? { ...p, micOn } : p)
      );
    });

    // Handle video changes
    socket.on('user-video-change', ({ userId, videoOn }) => {
      setParticipants(prev => 
        prev.map(p => p.id === userId ? { ...p, videoOn } : p)
      );
    });

    // Handle screen sharing
    socket.on('user-screen-share', ({ userId, sharing }) => {
      setParticipants(prev => 
        prev.map(p => p.id === userId ? { ...p, screenSharing: sharing } : p)
      );
    });

    // Cleanup on unmount
    return () => {
      if (socket) {
        socket.emit('leave-room', { roomId });
        socket.disconnect();
      }
    };
  }, [roomId, user]);

  const sendMessage = (message) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('chat-message', {
        roomId,
        message: {
          id: Date.now().toString(),
          user: 'You',
          text: message,
          time: new Date().toLocaleTimeString(),
          type: 'user'
        }
      });
    }
  };

  const toggleMic = (micOn) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('toggle-mic', { roomId, micOn });
    }
  };

  const toggleVideo = (videoOn) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('toggle-video', { roomId, videoOn });
    }
  };

  const shareScreen = (sharing) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('screen-share', { roomId, sharing });
    }
  };

  return {
    socket: socketRef.current,
    isConnected,
    connectionError,
    participants,
    messages,
    sendMessage,
    toggleMic,
    toggleVideo,
    shareScreen
  };
}