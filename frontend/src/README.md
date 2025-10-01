# AI Chatbot with Multiple Providers
A flexible AI chatbot application that supports multiple AI providers through a secure backend server.
## Features
- 🤖 Multiple AI Provider Support: OpenAI, Google Gemini, HuggingFace, and Ollama
- 🔒 Secure API Key Management: All API keys are stored on the server, not in the client
- 🌐 Easy Provider Switching: Select different AI providers with a simple dropdown
- 💬 Real-time Chat Interface: Smooth, responsive chat experience
## Getting Started
### Prerequisites
- Node.js (v14 or higher)
- NPM or Yarn
- Ollama (optional, for local AI models)
### Installation
1. Clone the repository:
   ```
   git clone https://github.com/yourusername/ai-chatbot.git
   cd ai-chatbot
   ```
2. Install dependencies:
   ```
   npm install
   ```
3. Set up environment variables:
   ```
   cp .env.example .env
   ```
   Edit the `.env` file to add your API keys for the providers you want to use.
### Running the Application
1. Start the backend server:
   ```
   node server.js
   ```
2. In a separate terminal, start the frontend:
   ```
   npm start
   ```
3. Open your browser and navigate to `http://localhost:3000`
## Available AI Providers
- **OpenAI**: Requires an API key from [OpenAI](https://platform.openai.com/)
- **Google Gemini**: Requires an API key from [Google AI Studio](https://makersuite.google.com/)
- **HuggingFace**: Requires an API key from [HuggingFace](https://huggingface.co/)
- **Ollama**: Runs locally, no API key required. [Install Ollama](https://ollama.ai/)
## Environment Variables
- `PORT`: Backend server port (default: 3001)
- `OPENAI_API_KEY`: Your OpenAI API key
- `OPENAI_MODEL`: The OpenAI model to use (default: gpt-3.5-turbo)
- `GEMINI_API_KEY`: Your Google Gemini API key
- `HUGGINGFACE_API_KEY`: Your HuggingFace API key
- `HUGGINGFACE_MODEL`: The HuggingFace model to use (default: mistralai/Mistral-7B-Instruct-v0.2)
- `OLLAMA_URL`: URL for Ollama API (default: http://localhost:11434/api/generate)
- `OLLAMA_MODEL`: The Ollama model to use (default: llama2)
## License
MIT