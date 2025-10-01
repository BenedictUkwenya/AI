import React from 'react';
import { useNavigate } from 'react-router-dom';
import { SocialIcons } from '../components/SocialIcons';
import '../styles/LandingPage.css';
export function LandingPage() {
  const navigate = useNavigate();
  const handleStartFree = () => {
    navigate('/chat');
  };
  const handleRequestDemo = () => {
    console.log('Request Demo clicked');
  };
  return <div className="landing-page">
      <div className="landing-content">
        <h1 className="headline">
          Boost your business with{' '}
          <span className="highlight">
            an<span className="blue-text">AI Agent</span>
          </span>{' '}
          that chats, captures leads, and drives sales—24/7.
        </h1>
        <p className="subtext">
          Enhance Your Business with AI-Driven Responses that Engage, Qualify,
          and Convert leads
        </p>
        <div className="button-container">
          <button className="primary-button" onClick={handleStartFree}>
            Start Free Today
          </button>
          <button className="secondary-button" onClick={handleRequestDemo}>
            Request Demo
          </button>
        </div>
        <SocialIcons />
        <p className="footer-text">Trusted by many across the world</p>
      </div>
    </div>;
}