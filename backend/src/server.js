  express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const OpenAI = require('openai');
const morgan = require('morgan'); // For request logging

// --- Load Environment Variables ---
// Ensure .env file is in the root of the backend directory
dotenv.config();

// --- Configuration Constants ---
const PORT = process.env.PORT || 3001;
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-3.5-turbo';
const HUGGINGFACE_MODEL = process.env.HUGGINGFACE_MODEL || 'mistralai/Mistral-7B-Instruct-v0.2';
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434/api/generate';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama2';

// --- Initialize Express App ---
const app = express();

// --- Middleware Setup ---
app.use(cors()); // Enables cross-origin requests
app.use(express.json()); // Parses JSON request bodies
app.use(morgan('dev')); // Detailed request logging for development

// --- AI Client Initialization ---
// OpenAI client is initialized once if API key is present
const openaiClient = process.env.OPENAI_API_KEY ? new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
}) : null;

// --- Helper for Consistent Error Handling ---
function createErrorResponse(statusCode, message, originalError = null) {
  console.error(`[ERROR] Status ${statusCode}: ${message}`, originalError ? originalError.message : '');
  if (originalError && originalError.stack) {
    console.error(originalError.stack);
  }
  return { error: message };
}

// --- Provider-Specific AI Handlers ---

/**
 * Handles communication with OpenAI's API.
 * @param {string} message - The user's message.
 * @returns {Promise<string>} The AI's response.
 */
async function handleOpenAI(message) {
  if (!openaiClient) {
    throw new Error('OpenAI client not initialized. API key is missing.');
  }
  try {
    console.log(`[OpenAI] Sending message: "${message}" to model: ${OPENAI_MODEL}`);
    const completion = await openaiClient.chat.completions.create({
      model: OPENAI_MODEL,
      messages: [{ role: 'system', content: 'You are a helpful business assistant.' }, { role: 'user', content: message }],
      temperature: 0.7,
      max_tokens: 500,
    });
    const aiResponse = completion.choices[0]?.message?.content;
    if (!aiResponse) {
        console.warn('[OpenAI] No content in AI response.');
        return 'No specific response from OpenAI.';
    }
    console.log(`[OpenAI] Received response: "${aiResponse.substring(0, 100)}..."`);
    return aiResponse;
  } catch (error) {
    console.error('[OpenAI] Error during API call:', error.message);
    throw new Error(`OpenAI API Error: ${error.message}`);
  }
}

/**
 * Handles communication with Google Gemini's API.
 * @param {string} message - The user's message.
 * @returns {Promise<string>} The AI's response.
 */

// --- Gemini List Models Endpoint ---
app.get('/api/gemini/models', async (req, res) => {
  const geminiApiKey = process.env.GEMINI_API_KEY;
  if (!geminiApiKey) {
    return res.status(400).json(createErrorResponse(400, 'Gemini API key not configured.'));
  }

  const url = `https://generativelanguage.googleapis.com/v1/models?key=${geminiApiKey}`;

  try {
    console.log('[Gemini] Fetching available models from:', url);
    const response = await fetch(url);

    if (!response.ok) {
      const errorResponse = await response.json().catch(() => response.text());
      console.error('[Gemini] API Error fetching models:', errorResponse);
      return res.status(response.status).json(createErrorResponse(response.status, 'Failed to fetch Gemini models.', errorResponse));
    }

    const data = await response.json();
    res.json({ models: data.models || [] });

  } catch (error) {
    console.error('[Gemini] Error fetching models:', error.message);
    res.status(500).json(createErrorResponse(500, 'Error fetching Gemini models.', error));
  }
});


async function handleGemini(message) {
  const geminiApiKey = process.env.GEMINI_API_KEY;
  if (!geminiApiKey) {
    throw new Error('Gemini API key not configured.');
  }

  const model = "gemini-2.5-pro"; // or gemini-1.5-flash for cheaper/faster
  const url = `https://generativelanguage.googleapis.com/v1/models/${model}:generateContent?key=${geminiApiKey}`;
  
  const requestBody = {
    contents: [{
      parts: [{ text: message }]
    }]
  };

  try {
    console.log(`[Gemini] Sending message: "${message}" to URL: ${url}`);
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    // Check for non-OK HTTP statuses (e.g., 400, 401, 403, 500 from Google)
    if (!response.ok) {
      const errorResponse = await response.json().catch(() => response.text()); // Try JSON first, then plain text
      console.error(`[Gemini] API Error Status: ${response.status}`);
      console.error(`[Gemini] API Error Body:`, errorResponse);
      throw new Error(`Gemini API responded with status ${response.status}: ${JSON.stringify(errorResponse)}`);
    }

    const data = await response.json();
    // console.log('[Gemini] Raw API Response:', JSON.stringify(data, null, 2)); // Uncomment for full raw response

    const aiResponse = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!aiResponse) {
      console.warn('[Gemini] No content in AI response or unexpected structure.', data);
      return 'No specific response from Gemini (unexpected structure or content).';
    }
    console.log(`[Gemini] Received response: "${aiResponse.substring(0, 100)}..."`);
    return aiResponse;

  } catch (error) {
    console.error('[Gemini] Error during API call:', error.message);
    throw new Error(`Gemini API Error: ${error.message}`);
  }
}

/**
 * Handles communication with HuggingFace Inference API.
 * @param {string} message - The user's message.
 * @returns {Promise<string>} The AI's response.
 */
async function handleHuggingFace(message) {
  const huggingfaceApiKey = process.env.HUGGINGFACE_API_KEY;
  if (!huggingfaceApiKey) {
    throw new Error('HuggingFace API key not configured.');
  }

  const url = `https://api-inference.huggingface.co/models/${HUGGINGFACE_MODEL}`;
  const requestBody = { inputs: message };

  try {
    console.log(`[HuggingFace] Sending message: "${message}" to model: ${HUGGINGFACE_MODEL}`);
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${huggingfaceApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorResponse = await response.json().catch(() => response.text());
      console.error(`[HuggingFace] API Error Status: ${response.status}`);
      console.error(`[HuggingFace] API Error Body:`, errorResponse);
      throw new Error(`HuggingFace API responded with status ${response.status}: ${JSON.stringify(errorResponse)}`);
    }

    const data = await response.json();
    // console.log('[HuggingFace] Raw API Response:', JSON.stringify(data, null, 2)); // Uncomment for full raw response

    const aiResponse = data[0]?.generated_text;
    if (!aiResponse) {
        console.warn('[HuggingFace] No content in AI response or unexpected structure.', data);
        return 'No specific response from HuggingFace (unexpected structure or content).';
    }
    console.log(`[HuggingFace] Received response: "${aiResponse.substring(0, 100)}..."`);
    return aiResponse;

  } catch (error) {
    console.error('[HuggingFace] Error during API call:', error.message);
    throw new Error(`HuggingFace API Error: ${error.message}`);
  }
}

/**
 * Handles communication with a local Ollama instance.
 * @param {string} message - The user's message.
 * @returns {Promise<string>} The AI's response.
 */
async function handleOllama(message) {
  const requestBody = {
    model: OLLAMA_MODEL,
    prompt: message,
    stream: false,
  };

  try {
    console.log(`[Ollama] Sending message: "${message}" to URL: ${OLLAMA_URL} with model: ${OLLAMA_MODEL}`);
    const response = await fetch(OLLAMA_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorResponse = await response.json().catch(() => response.text());
      console.error(`[Ollama] API Error Status: ${response.status}`);
      console.error(`[Ollama] API Error Body:`, errorResponse);
      throw new Error(`Ollama API responded with status ${response.status}: ${JSON.stringify(errorResponse)}`);
    }

    const data = await response.json();
    // console.log('[Ollama] Raw API Response:', JSON.stringify(data, null, 2)); // Uncomment for full raw response

    const aiResponse = data.response;
    if (!aiResponse) {
        console.warn('[Ollama] No content in AI response or unexpected structure.', data);
        return 'No specific response from Ollama (unexpected structure or content).';
    }
    console.log(`[Ollama] Received response: "${aiResponse.substring(0, 100)}..."`);
    return aiResponse;

  } catch (error) {
    console.error('[Ollama] Error during API call:', error.message);
    throw new Error(`Ollama API Error: ${error.message}`);
  }
}

// --- API Endpoints ---

// Main chat endpoint
app.post('/api/chat', async (req, res) => {
  const { message, provider } = req.body;
  
  if (!message) {
    return res.status(400).json(createErrorResponse(400, 'Message is required.'));
  }
  if (!provider) {
    return res.status(400).json(createErrorResponse(400, 'AI Provider is required.'));
  }

  console.log(`[Chat Endpoint] Received request for provider: "${provider}" with message: "${message.substring(0, 50)}..."`);

  try {
    let aiResponse;
    switch (provider) {
      case 'openai':
        if (!process.env.OPENAI_API_KEY) {
          return res.status(400).json(createErrorResponse(400, 'OpenAI API key not configured.'));
        }
        aiResponse = await handleOpenAI(message);
        break;
      case 'gemini':
        if (!process.env.GEMINI_API_KEY) {
          return res.status(400).json(createErrorResponse(400, 'Gemini API key not configured.'));
        }
        aiResponse = await handleGemini(message);
        break;
      case 'huggingface':
        if (!process.env.HUGGINGFACE_API_KEY) {
          return res.status(400).json(createErrorResponse(400, 'HuggingFace API key not configured.'));
        }
        aiResponse = await handleHuggingFace(message);
        break;
      case 'ollama':
        aiResponse = await handleOllama(message);
        break;
      default:
        return res.status(400).json(createErrorResponse(400, 'Invalid AI provider specified.'));
    }
    console.log(`[Chat Endpoint] Successfully got response for "${provider}".`);
    res.json({ response: aiResponse });

  } catch (error) {
    // This catch block handles errors thrown by the handleXYZ functions
    console.error(`[Chat Endpoint] Error processing request for provider "${provider}":`, error.message);
    res.status(500).json(createErrorResponse(500, `Failed to get response from ${provider}.`, error));
  }
});

// Endpoint to get available providers
app.get('/api/providers', (req, res) => {
  const providers = [];
  if (process.env.OPENAI_API_KEY) {
    providers.push({ id: 'openai', name: 'OpenAI' });
  } else {
    console.log('[Providers] OpenAI API key not found. OpenAI provider excluded.');
  }
  if (process.env.GEMINI_API_KEY) {
    providers.push({ id: 'gemini', name: 'Google Gemini' });
  } else {
    console.log('[Providers] Gemini API key not found. Gemini provider excluded.');
  }
  if (process.env.HUGGINGFACE_API_KEY) {
    providers.push({ id: 'huggingface', name: 'HuggingFace' });
  } else {
    console.log('[Providers] HuggingFace API key not found. HuggingFace provider excluded.');
  }
  // Ollama doesn't require an API key, always included if running locally
  providers.push({ id: 'ollama', name: 'Ollama (Local)' }); 
  
  console.log(`[Providers] Returning available providers: ${providers.map(p => p.name).join(', ')}`);
  res.json({ providers });
});

// --- Server Start ---
app.listen(PORT, () => {
  console.log(`[Server] Server running on http://localhost:${PORT}`);
  console.log('[Server] Initializing with configured API keys...');
  if (process.env.OPENAI_API_KEY) console.log('[Server] OpenAI API Key: Configured');
  if (process.env.GEMINI_API_KEY) console.log('[Server] Gemini API Key: Configured');
  if (process.env.HUGGINGFACE_API_KEY) console.log('[Server] HuggingFace API Key: Configured');
  // Ollama doesn't use an API key check here.
  console.log('[Server] Check your .env file for correct API key configurations.');
});

// --- Global Unhandled Promise Rejection and Exception Handlers ---
process.on('unhandledRejection', (reason, promise) => {
  console.error('[FATAL ERROR] Unhandled Rejection at:', promise, 'reason:', reason);
  // Application might be in an inconsistent state, consider graceful shutdown
  // process.exit(1); 
});

process.on('uncaughtException', (error) => {
  console.error('[FATAL ERROR] Uncaught Exception:', error);
  // Application might be in an inconsistent state, consider graceful shutdown
  // process.exit(1);
});