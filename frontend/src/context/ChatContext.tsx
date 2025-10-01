import React, { useEffect, useState, createContext, useContext } from 'react';
import { useLocation } from 'react-router-dom';

// Define the API Base URL using a React environment variable
// Render will inject REACT_APP_API_URL during the build
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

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

  const [messages, setMessages] = useState<Message[]>([{
    sender: 'ai',
    text: 'Hello! I am your AI business assistant. I can help you capture leads and boost your sales. How can I help you today?'
  }]);

  const [loading, setLoading] = useState(false);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [selectedProvider, setSelectedProvider] = useState('ollama');

  const SYSTEM_PROMPT = `
You are a professional AI business assistant. Your goal is to chat with users
to help them boost sales, capture leads, and provide business advice.
Always respond politely, persuasively, and in a friendly tone.
The user came here for: ${purpose}.
`;

  useEffect(() => {
    const fetchProviders = async () => {
      try {
        // Use the environment variable here
        const response = await fetch(`${API_BASE_URL}/api/providers`);
        const data = await response.json();
        setProviders(data.providers);
        if (data.providers.length > 0) setSelectedProvider(data.providers[0].id);
      } catch (error) {
        console.error('Failed to fetch providers:', error);
        setProviders([
          { id: 'ollama', name: 'Ollama (Local)' },
          { id: 'openai', name: 'OpenAI' }
        ]);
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
      addMessage({ sender: 'user', text });
      const thinkingMessage: Message = { sender: 'ai', text: 'AI is thinking...' };
      setMessages(prev => [...prev, thinkingMessage]);

      // Use the environment variable here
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

      setMessages(prev => prev.filter(msg => msg !== thinkingMessage).concat({
        sender: 'ai',
        text: responseText
      }));

    } catch (error) {
      console.error('Error sending message:', error);
      setMessages(prev => prev.filter(msg => msg.text !== 'AI is thinking...').concat({
        sender: 'ai',
        text: `Error: ${error instanceof Error ? error.message : "Failed to connect to backend server. Make sure it's running."}`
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