const express = require('express');
const router = express.Router();
const OpenAI = require('openai');

router.post('/', async (req, res) => {
  try {
    const { texto } = req.body;

    if (!texto) {
      return res.status(400).json({ error: 'El texto es requerido' });
    }

    // Initialize OpenAI instance using environment credentials
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });

    // Generate speech using 'alloy' voice (clear, neutral, and professional for data management)
    // Utilizing high-fidelity 'aac' format to ensure smooth web browser streaming without stuttering
    const audioStream = await openai.audio.speech.create({
      model: 'tts-1',
      voice: 'alloy', 
      input: texto,
      response_format: 'aac' 
    });

    const buffer = Buffer.from(await audioStream.arrayBuffer());

    // Set binary response headers for native HTML5 audio stream processing
    res.set({
      'Content-Type': 'audio/aac',
      'Content-Length': buffer.length
    });

    res.send(buffer);

  } catch (error) {
    console.error('Error en TTS:', error);
    res.status(500).json({ error: 'Error al generar audio' });
  }
});

module.exports = router;