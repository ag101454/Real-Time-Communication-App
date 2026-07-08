// ============================================================================
// IMPORTS
// ============================================================================
import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import authRoutes from './routes/authRoutes.js';
import meetingRoutes from './routes/meetingRoutes.js';
import { errorHandler, notFound } from './middleware/errorMiddleware.js';

// ============================================================================
// CONFIGURATION
// ============================================================================
dotenv.config();

const app = express();
const server = http.createServer(app);

// Initialize Socket.io with CORS settings for development
const io = new Server(server, {
  cors: {
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST'],
    credentials: true
  },
  transports: ['polling', 'websocket'],
  allowEIO3: true,
  pingTimeout: 60000,
  pingInterval: 25000
});

// ============================================================================
// MIDDLEWARE SETUP
// ============================================================================

// Security headers
app.use(helmet());

// Cross-Origin Resource Sharing
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Make Socket.io instance available to route handlers
app.set('io', io);

// ============================================================================
// API ROUTES
// ============================================================================
app.use('/api/auth', authRoutes);
app.use('/api/meetings', meetingRoutes);

// Health check endpoint for monitoring
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    socketIO: 'active'
  });
});

// Error handling (must be after routes)
app.use(notFound);
app.use(errorHandler);

// ============================================================================
// SOCKET.IO - REAL-TIME COMMUNICATION
// ============================================================================

// Store all active rooms and their participants
// Structure: Map<roomId, Map<socketId, participantData>>
const activeRooms = new Map();

// ============================================================================
// Handle new socket connections
// ============================================================================
io.on('connection', (socket) => {
  console.log('✅ User connected:', socket.id);

  // ==========================================================================
  // ROOM MANAGEMENT
  // ==========================================================================

  /**
   * Handle a user joining a meeting room
   * Creates the room if it doesn't exist and notifies other participants
   */
  socket.on('join-room', ({ roomId, user }) => {
    console.log(`🚪 ${user.name} is joining room: ${roomId}`);
    
    // Add the user to the socket room
    socket.join(roomId);
    
    // Initialize the room if it doesn't exist
    if (!activeRooms.has(roomId)) {
      activeRooms.set(roomId, new Map());
    }
    
    // Store participant data
    const participantData = {
      id: socket.id,
      userId: user.id,
      name: user.name,
      email: user.email,
      micOn: true,
      videoOn: true,
      screenSharing: false,
      handRaised: false,
      isHost: false
    };
    
    activeRooms.get(roomId).set(socket.id, participantData);
    
    // Get all participants in the room
    const allParticipants = Array.from(activeRooms.get(roomId).values());
    
    // Tell existing participants about the new user
    socket.to(roomId).emit('user-connected', {
      user: {
        id: socket.id,
        userId: user.id,
        name: user.name,
        email: user.email,
        micOn: true,
        videoOn: true,
        handRaised: false
      },
      participants: allParticipants
    });
    
    // Send the full participant list to the new user
    socket.emit('room-participants', allParticipants);
    
    // Send a system message about the new user
    io.to(roomId).emit('chat-message', {
      id: Date.now().toString(),
      user: 'System',
      text: `${user.name} joined the meeting`,
      time: new Date().toLocaleTimeString(),
      type: 'system'
    });
    
    console.log(`👥 Room ${roomId} now has ${allParticipants.length} participant(s)`);
  });

  // ==========================================================================
  // WebRTC SIGNALING
  // These events enable peer-to-peer connections between participants
  // ==========================================================================

  /**
   * Relay a WebRTC offer from one peer to another
   */
  socket.on('offer', ({ offer, to }) => {
    console.log(`📞 Forwarding offer: ${socket.id} → ${to}`);
    io.to(to).emit('offer', { offer, from: socket.id });
  });

  /**
   * Relay a WebRTC answer back to the offerer
   */
  socket.on('answer', ({ answer, to }) => {
    console.log(`📞 Forwarding answer: ${socket.id} → ${to}`);
    io.to(to).emit('answer', { answer, from: socket.id });
  });

  /**
   * Exchange ICE candidates for NAT traversal
   */
  socket.on('ice-candidate', ({ candidate, to }) => {
    io.to(to).emit('ice-candidate', { candidate, from: socket.id });
  });

  // ==========================================================================
  // CHAT MESSAGING
  // ==========================================================================

  /**
   * Broadcast a chat message to everyone in the room
   */
  socket.on('chat-message', ({ roomId, message }) => {
    io.to(roomId).emit('chat-message', message);
  });

  // ==========================================================================
  // DEVICE CONTROLS (Mic, Camera, Screen)
  // ==========================================================================

  /**
   * Notify room when a user toggles their microphone
   */
  socket.on('toggle-mic', ({ roomId, micOn }) => {
    updateParticipantState(roomId, socket.id, { micOn });
    socket.to(roomId).emit('user-mic-change', { 
      userId: socket.id, 
      micOn 
    });
  });

  /**
   * Notify room when a user toggles their camera
   */
  socket.on('toggle-video', ({ roomId, videoOn }) => {
    updateParticipantState(roomId, socket.id, { videoOn });
    socket.to(roomId).emit('user-video-change', { 
      userId: socket.id, 
      videoOn 
    });
  });

  /**
   * Notify room when a user starts or stops screen sharing
   */
  socket.on('screen-share', ({ roomId, sharing }) => {
    updateParticipantState(roomId, socket.id, { screenSharing: sharing });
    socket.to(roomId).emit('user-screen-share', { 
      userId: socket.id, 
      sharing 
    });
  });

  // ==========================================================================
  // RAISE HAND FEATURE
  // ==========================================================================

  /**
   * A participant raises their hand to get the host's attention
   * Hand automatically lowers after 10 seconds
   */
  socket.on('raise-hand', ({ roomId }) => {
    const room = activeRooms.get(roomId);
    const participant = room?.get(socket.id);
    
    if (participant) {
      participant.handRaised = true;
      
      // Notify everyone in the room
      io.to(roomId).emit('hand-raised', {
        userId: socket.id,
        name: participant.name,
        raised: true
      });

      // Auto-lower hand after 10 seconds
      setTimeout(() => {
        const currentRoom = activeRooms.get(roomId);
        const currentParticipant = currentRoom?.get(socket.id);
        
        if (currentParticipant?.handRaised) {
          currentParticipant.handRaised = false;
          io.to(roomId).emit('hand-lowered', {
            userId: socket.id,
            name: currentParticipant.name
          });
        }
      }, 10000);
    }
  });

  /**
   * Lower a specific participant's hand (or your own)
   */
  socket.on('lower-hand', ({ roomId, userId }) => {
    const targetId = userId || socket.id;
    const room = activeRooms.get(roomId);
    const participant = room?.get(targetId);
    
    if (participant) {
      participant.handRaised = false;
      io.to(roomId).emit('hand-lowered', {
        userId: targetId,
        name: participant.name
      });
    }
  });

  /**
   * Host lowers all raised hands at once
   */
  socket.on('lower-all-hands', ({ roomId }) => {
    const room = activeRooms.get(roomId);
    
    if (room) {
      room.forEach((participant) => {
        participant.handRaised = false;
      });
      
      io.to(roomId).emit('all-hands-lowered');
    }
  });

  // ==========================================================================
  // EMOJI REACTIONS
  // ==========================================================================

  /**
   * Broadcast an emoji reaction to all participants
   */
  socket.on('emoji-reaction', ({ roomId, emoji, userName, x, y }) => {
    socket.to(roomId).emit('emoji-reaction', { 
      emoji, 
      userName, 
      x, 
      y 
    });
  });

  // ==========================================================================
  // WHITEBOARD COLLABORATION
  // ==========================================================================

  /**
   * Sync drawing data between all participants
   */
  socket.on('drawing', ({ roomId, drawData }) => {
    socket.to(roomId).emit('drawing', drawData);
  });

  /**
   * Notify all participants when the whiteboard is cleared
   */
  socket.on('whiteboard-clear', ({ roomId }) => {
    socket.to(roomId).emit('whiteboard-clear');
  });

  // ==========================================================================
  // FILE SHARING
  // ==========================================================================

  /**
   * Notify participants when a file is shared
   */
  socket.on('file-share', ({ roomId, fileData }) => {
    socket.to(roomId).emit('file-shared', fileData);
  });

  // ==========================================================================
  // WAITING ROOM
  // ==========================================================================

  /**
   * A participant requests to join the meeting
   * The host must approve them before they can enter
   */
  socket.on('request-to-join', ({ roomId, participant }) => {
    // Find the host in the room
    const room = activeRooms.get(roomId);
    let hostSocketId = null;
    
    if (room) {
      room.forEach((p, id) => {
        if (p.isHost) hostSocketId = id;
      });
    }
    
    // Notify the host about the waiting participant
    if (hostSocketId) {
      io.to(hostSocketId).emit('waiting-participant', { participant });
    }
  });

  /**
   * Host approves a participant to join the meeting
   */
  socket.on('approve-participant', ({ roomId, participantId }) => {
    // Tell the participant they've been approved
    io.to(participantId).emit('you-are-approved');
    
    // Update the host's UI
    socket.emit('participant-approved', { participantId });
  });

  /**
   * Host rejects a participant from joining
   */
  socket.on('reject-participant', ({ roomId, participantId }) => {
    // Tell the participant they've been rejected
    io.to(participantId).emit('you-are-rejected');
    
    // Update the host's UI
    socket.emit('participant-rejected', { participantId });
  });

  /**
   * Host updates the waiting room message
   */
  socket.on('update-waiting-message', ({ roomId, message }) => {
    socket.to(roomId).emit('waiting-message-updated', { message });
  });

  // DISCONNECTION HANDLING

  /**
   * Clean up when a user disconnects
   * Remove them from their room and notify others
   */
  socket.on('disconnect', () => {
    console.log('❌ User disconnected:', socket.id);
    
    // Find which room this user was in
    for (const [roomId, participants] of activeRooms.entries()) {
      const disconnectedUser = participants.get(socket.id);
      
      if (disconnectedUser) {
        // Remove from the room
        participants.delete(socket.id);
        
        // Notify remaining participants
        io.to(roomId).emit('user-disconnected', {
          userId: socket.id,
          name: disconnectedUser.name
        });

        // Send a system message
        io.to(roomId).emit('chat-message', {
          id: Date.now().toString(),
          user: 'System',
          text: `${disconnectedUser.name} left the meeting`,
          time: new Date().toLocaleTimeString(),
          type: 'system'
        });

        // Clean up empty rooms
        if (participants.size === 0) {
          activeRooms.delete(roomId);
          console.log(`🗑️ Room ${roomId} deleted (empty)`);
        }
        
        break; // User can only be in one room
      }
    }
  });

  /**
   * Handle manual room departure
   */
  socket.on('leave-room', ({ roomId }) => {
    const room = activeRooms.get(roomId);
    
    if (room) {
      const leavingUser = room.get(socket.id);
      
      if (leavingUser) {
        room.delete(socket.id);
        socket.leave(roomId);
        
        // Notify remaining participants
        io.to(roomId).emit('user-disconnected', {
          userId: socket.id,
          name: leavingUser.name
        });

        // Send a system message
        io.to(roomId).emit('chat-message', {
          id: Date.now().toString(),
          user: 'System',
          text: `${leavingUser.name} left the meeting`,
          time: new Date().toLocaleTimeString(),
          type: 'system'
        });
      }
    }
  });
});


// HELPER FUNCTIONS

/**
 * Update a participant's state in the active rooms map
 * @param {string} roomId - The room identifier
 * @param {string} socketId - The participant's socket ID
 * @param {Object} updates - The state properties to update
 */
function updateParticipantState(roomId, socketId, updates) {
  const room = activeRooms.get(roomId);
  const participant = room?.get(socketId);
  
  if (participant) {
    Object.assign(participant, updates);
  }
}

// START THE SERVER
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log('=====================================');
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`📡 Socket.io is ready for connections`);
  console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log('=====================================');
});