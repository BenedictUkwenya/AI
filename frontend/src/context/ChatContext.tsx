import React, { useEffect, useState, createContext, useContext } from 'react';
import { useLocation } from 'react-router-dom';

 
const API_BASE_URL = 'https://ai-backend-27q0.onrender.com';

interface Message {
  sender: 'user' | 'ai';
  text: string;
}

interface Provider {
  id: string;
  name: string;
}

interface ChatContextType {
  messages: Message[];
  addMessage: (message: Message) => void;
  sendMessage: (text: string) => Promise<void>;
  loading: boolean;
  providers: Provider[];
  selectedProvider: string;
  setSelectedProvider: (provider: string) => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const purpose = location.state?.purpose || 'general'; // Landing page context

  // Initial greeting stays as your original message
  const [messages, setMessages] = useState<Message[]>([{
    sender: 'ai',
    text: 'Hello! I am your AI business assistant. I can help you capture leads and boost your sales. How can I help you today?'
  }]);

  const [loading, setLoading] = useState(false);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [selectedProvider, setSelectedProvider] = useState('ollama'); // Default to 'ollama' or another suitable one

  // SYSTEM PROMPT for all AI responses
  const SYSTEM_PROMPT = `
You are a professional AI business assistant. Your goal is to chat with users
to help them boost sales, capture leads, and provide business advice.
Always respond politely, persuasively, and in a friendly tone.
The user came here for: ${purpose}.
`;

  // Fetch available providers from backend
  useEffect(() => {
    const fetchProviders = async () => {
      try {
        // Use the hardcoded deployed backend URL
        const response = await fetch(`${API_BASE_URL}/api/providers`);
        const data = await response.json();
        setProviders(data.providers);
        // Set 'ollama' as default only if it's available, otherwise pick the first
        if (data.providers.length > 0) {
            const ollamaProvider = data.providers.find((p: Provider) => p.id === 'ollama');
            if (ollamaProvider) {
                setSelectedProvider('ollama');
            } else {
                setSelectedProvider(data.providers[0].id);
            }
        }
      } catch (error) {
        console.error('Failed to fetch providers:', error);
        // Fallback providers in case the backend is unreachable
        setProviders([
          { id: 'openai', name: 'OpenAI' }, // Prioritize working ones if backend fails
          { id: 'gemini', name: 'Google Gemini' },
          { id: 'huggingface', name: 'HuggingFace' }
        ]);
        setSelectedProvider('gemini'); // Default to OpenAI if backend is down
      }
    };
    fetchProviders();
  }, []);

  const addMessage = (message: Message) => {
    setMessages(prev => [...prev, message]);
  };

  const sendMessage = async (text: string) => {
    try {
      setLoading(true);

      // Add user message
      addMessage({ sender: 'user', text });

      // Show AI thinking
      const thinkingMessage: Message = { sender: 'ai', text: 'AI is thinking...' };
      setMessages(prev => [...prev, thinkingMessage]);

      // Send message to backend with SYSTEM_PROMPT
      // Use the hardcoded deployed backend URL
      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: SYSTEM_PROMPT + "\nUser: " + text,
          provider: selectedProvider
        })
      });

      const data = await response.json();
      const responseText = response.ok ? data.response : `Error: ${data.error || 'Failed to get response from AI service'}`;

      // Replace thinking message with AI response
      setMessages(prev => prev.filter(msg => msg !== thinkingMessage).concat({
        sender: 'ai',
        text: responseText
      }));

    } catch (error) {
      console.error('Error sending message:', error);
      setMessages(prev => prev.filter(msg => msg.text !== 'AI is thinking...').concat({
        sender: 'ai',
        text: `Error: ${error instanceof Error ? error.message : "Failed to connect to backend server. Check your network or server status."}`
      }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ChatContext.Provider value={{
      messages,
      addMessage,
      sendMessage,
      loading,
      providers,
      selectedProvider,
      setSelectedProvider
    }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) throw new Error('useChat must be used within a ChatProvider');
  return context;
}