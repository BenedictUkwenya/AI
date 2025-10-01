import React, { useEffect, useState, useRef } from 'react';
import { useChat } from '../context/ChatContext';
import { ProviderSelector } from '../components/ProviderSelector';
import '../styles/ChatPage.css';
export function ChatPage() {
  const {
    messages,
    sendMessage,
    loading
  } = useChat();
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      sendMessage(inputValue);
      setInputValue('');
    }
  };
  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth'
    });
  }, [messages]);
  return <div className="chat-page">
      <header className="chat-header">
        <h1>AI Chatbot</h1>
        <ProviderSelector />
      </header>
      <div className="chat-container">
        <div className="messages-window">
          {messages.map((message, index) => <div key={index} className={`message ${message.sender === 'ai' ? 'ai-message' : 'user-message'}`}>
              <span className="message-sender">
                {message.sender === 'ai' ? 'AI' : 'You'}:
              </span>
              <span className="message-text">{message.text}</span>
            </div>)}
          <div ref={messagesEndRef} />
        </div>
        <form className="input-container" onSubmit={handleSubmit}>
          <input type="text" value={inputValue} onChange={e => setInputValue(e.target.value)} placeholder="Type your message here..." className="message-input" disabled={loading} />
          <button type="submit" className="send-button" disabled={loading}>
            {loading ? 'Sending...' : 'Send'}
          </button>
        </form>
      </div>
    </div>;
}