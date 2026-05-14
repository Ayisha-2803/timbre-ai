const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Store connected users
const users = {};

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  // User joins a room
  socket.on('join-room', (roomId, userId, userName) => {
    socket.join(roomId);
    users[socket.id] = { userId, userName, roomId, position: { x: 0, y: 0 } };
    
    // Tell everyone else in the room a new user joined
    socket.to(roomId).emit('user-joined', userId, userName);
    
    // Send the new user the list of existing users
    const roomUsers = Object.values(users).filter(u => u.roomId === roomId);
    socket.emit('existing-users', roomUsers);
    
    console.log(`${userName} joined room ${roomId}`);
  });

  // User updates their position in the virtual room
  socket.on('update-position', (roomId, position) => {
    if (users[socket.id]) {
      users[socket.id].position = position;
      socket.to(roomId).emit('user-moved', users[socket.id].userId, position);
    }
  });

  // User disconnects
  socket.on('disconnect', () => {
    const user = users[socket.id];
    if (user) {
      socket.to(user.roomId).emit('user-left', user.userId, user.userName);
      delete users[socket.id];
      console.log(`${user.userName} disconnected`);
    }
  });
});

// Basic test route
app.get('/', (req, res) => {
  res.send('Timbre AI Server is running!');
});

const PORT = 3001;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});