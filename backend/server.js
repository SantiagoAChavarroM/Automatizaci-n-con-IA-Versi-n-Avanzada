const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const chatRoutes = require('./routes/chat');
const ttsRoutes = require('./routes/tts');

// Initialize environmental variables configurations at the absolute top
dotenv.config();

const app = express();
const PORT = 3000;

// Core Middlewares configurations for cross-origin access and payload parsing
app.use(cors());
app.use(express.json());
app.use(express.static('../frontend'));

// API Routes mappings linked directly with operational controllers
app.use('/chat', chatRoutes);
app.use('/tts', ttsRoutes);

// System health check endpoint required for monitoring uptime metrics
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'VoiceAgent backend running smoothly' });
});

// Boot up server instance on target local network port
app.listen(PORT, () => {
  console.log(`✅ Server successfully listening on network interface http://localhost:${PORT}`);
});