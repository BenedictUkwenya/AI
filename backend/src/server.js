const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const morgan = require('morgan'); // For request logging

// --- Load Environment Variables ---
dotenv.config();

// --- Configuration Constants ---
const PORT = process.env.PORT || 3001;

// --- Initialize Express App ---
const app = express();

// --- CORS Configuration ---
// This is the robust CORS setup to allow your local and deployed frontends.
const allowedOrigins = [
  'http://localhost:5173',  
  'http://localhost:3000',
  'https://businessai-nyql.onrender.com'
];

if (process.env.FRONTEND_URL) {
  allowedOrigins.push(process.env.FRONTEND_URL);
  console.log(`[CORS] Added FRONTEND_URL from environment: ${process.env.FRONTEND_URL}`);
}

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.indexOf(origin) !== -1) {
      return callback(null, true);
    }
    const msg = `CORS policy does not allow access from the specified Origin: ${origin}.`;
    return callback(new Error(msg), false);
  }
}));

// --- Other Middleware ---
app.use(express.json()); // Parses JSON request bodies
app.use(morgan('dev'));  // Detailed request logging for development

// --- Helper for Consistent Error Handling ---
function createErrorResponse(statusCode, message, originalError = null) {
  console.error(`[ERROR] Status ${statusCode}: ${message}`, originalError ? `| Details: ${originalError.message}` : '');
  if (originalError && originalError.stack) {
    console.error(originalError.stack);
  }
  return { error: message };
}

// --- Gemini AI Handler ---

/**
 * Handles communication with Google Gemini's API.
 * @param {string} message - The user's message.
 * @returns {Promise<string>} The AI's response.
 */
async function handleGemini(message) {
  const geminiApiKey = process.env.GEMINI_API_KEY;
  if (!geminiApiKey) {
    throw new Error('Gemini API key not configured on the server.');
  }

  // You can change the model here if needed
  const model = "gemini-2.5-pro";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiApiKey}`;

  const requestBody = {
    contents: [{
      parts: [{ text: message }]
    }]
  };

  try {
    console.log(`[Gemini] Sending message to model: ${model}`);
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorResponse = await response.json().catch(() => response.text());
      console.error(`[Gemini] API Error Status: ${response.status}`, errorResponse);
      throw new Error(`Gemini API responded with status ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!aiResponse) {
      console.warn('[Gemini] No content in AI response or unexpected structure.', data);
      return 'No specific response from Gemini.';
    }

    console.log(`[Gemini] Received response successfully.`);
    return aiResponse;

  } catch (error) {
    console.error('[Gemini] Error during API call:', error.message);
    throw new Error(`Gemini API Error: ${error.message}`);
  }
}

// --- API Endpoints ---

// Main chat endpoint, now simplified for Gemini only
app.post('/api/chat', async (req, res) => {
  const { message } = req.body;

  if (!message) {
    return res.status(400).json(createErrorResponse(400, 'Message is required.'));
  }

  console.log(`[Chat Endpoint] Received request for Gemini with message: "${message.substring(0, 50)}..."`);

  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json(createErrorResponse(500, 'Gemini API key not configured on the server.'));
    }
    const aiResponse = await handleGemini(message);
    res.json({ response: aiResponse });

  } catch (error) {
    console.error(`[Chat Endpoint] Error processing request for Gemini:`, error.message);
    res.status(500).json(createErrorResponse(500, 'Failed to get response from Gemini.', error));
  }
});

// Endpoint to get available providers, now simplified for Gemini only
app.get('/api/providers', (req, res) => {
  const providers = [];
  if (process.env.GEMINI_API_KEY) {
    providers.push({ id: 'gemini', name: 'Google Gemini' });
    console.log('[Providers] Returning available provider: Google Gemini');
  } else {
    console.log('[Providers] Gemini API key not found. No providers available.');
  }
  res.json({ providers });
});

// --- Server Start ---
app.listen(PORT, () => {
  console.log(`[Server] Server running on http://localhost:${PORT}`);
  console.log('[Server] Initializing with configured API keys...');
  if (process.env.GEMINI_API_KEY) {
    console.log('[Server] Gemini API Key: Configured');
  } else {
    console.warn('[Server] WARNING: Gemini API Key is NOT configured. The application will not work.');
  }
});

// --- Global Unhandled Promise Rejection and Exception Handlers ---
process.on('unhandledRejection', (reason, promise) => {
  console.error('[FATAL ERROR] Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('[FATAL ERROR] Uncaught Exception:', error);
});

























