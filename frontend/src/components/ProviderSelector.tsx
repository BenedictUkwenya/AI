import React from 'react';
import { useChat } from '../context/ChatContext';
import '../styles/ProviderSelector.css';
export function ProviderSelector() {
  const {
    providers,
    selectedProvider,
    setSelectedProvider
  } = useChat();
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedProvider(e.target.value);
  };
  return <div className="provider-selector">
      <select value={selectedProvider} onChange={handleChange} className="provider-select">
        {providers.map(provider => <option key={provider.id} value={provider.id}>
            {provider.name}
          </option>)}
      </select>
    </div>;
}