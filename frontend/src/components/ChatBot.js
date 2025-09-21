import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../App';
import { 
  MessageCircle, 
  Send, 
  Bot, 
  User, 
  Loader,
  Trash2,
  Download,
  Copy,
  ThumbsUp,
  ThumbsDown,
  RefreshCw
} from 'lucide-react';
import axios from 'axios';

const ChatBot = () => {
  const { API, user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchChatHistory();
    // Add welcome message
    const welcomeMessage = {
      id: 'welcome',
      type: 'ai',
      content: `Hello ${user?.full_name?.split(' ')[0] || 'there'}! 👋 I'm your AI nursing assistant. I'm here to help you with nursing-related questions, evidence-based practices, patient care guidance, and more. What would you like to know?`,
      timestamp: new Date()
    };
    setMessages([welcomeMessage]);
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchChatHistory = async () => {
    try {
      const response = await axios.get(`${API}/chat/history`);
      setChatHistory(response.data);
    } catch (error) {
      console.error('Error fetching chat history:', error);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || loading) return;

    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: inputMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setLoading(true);

    try {
      const response = await axios.post(`${API}/chat`, {
        message: inputMessage
      });

      const aiMessage = {
        id: Date.now() + 1,
        type: 'ai',
        content: response.data.response,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, aiMessage]);
      fetchChatHistory(); // Refresh chat history
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage = {
        id: Date.now() + 1,
        type: 'ai',
        content: 'I apologize, but I encountered an error processing your request. Please try again or rephrase your question.',
        timestamp: new Date(),
        isError: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    const welcomeMessage = {
      id: 'welcome',
      type: 'ai',
      content: `Hello ${user?.full_name?.split(' ')[0] || 'there'}! 👋 I'm your AI nursing assistant. I'm here to help you with nursing-related questions, evidence-based practices, patient care guidance, and more. What would you like to know?`,
      timestamp: new Date()
    };
    setMessages([welcomeMessage]);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    // You could add a toast notification here
  };

  const quickQuestions = [
    "What are the latest evidence-based practices for pressure ulcer prevention?",
    "How do I calculate medication dosages safely?",
    "What are the signs and symptoms of sepsis?",
    "Best practices for patient fall prevention?",
    "How to manage difficult conversations with families?",
    "What are the current guidelines for infection control?"
  ];

  const formatMessage = (content) => {
    // Simple formatting for better readability
    return content.split('\n').map((line, index) => (
      <p key={index} className={index > 0 ? 'mt-2' : ''}>
        {line}
      </p>
    ));
  };

  return (
    <div className="container py-8 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <MessageCircle className="w-8 h-8 text-amber-600" />
            AI Nursing Assistant
          </h1>
          <p className="page-subtitle">
            Get instant, evidence-based answers to your nursing questions
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={clearChat}
            className="btn-outline flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            Clear Chat
          </button>
        </div>
      </div>

      {/* Quick Questions */}
      {messages.length <= 1 && (
        <div className="card mb-6">
          <h3 className="font-semibold text-gray-900 mb-3">Quick Questions to Get Started</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {quickQuestions.map((question, index) => (
              <button
                key={index}
                onClick={() => setInputMessage(question)}
                className="text-left p-3 text-sm text-gray-600 hover:text-teal-600 hover:bg-teal-50 rounded-lg border border-gray-100 hover:border-teal-200 transition-all"
              >
                {question}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Chat Container */}
      <div className="chat-container">
        <div className="chat-messages">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`chat-message ${message.type === 'user' ? 'user' : 'ai'}`}
            >
              <div className="flex-shrink-0">
                {message.type === 'user' ? (
                  <div className="w-8 h-8 bg-gradient-to-br from-teal-500 to-cyan-500 rounded-full flex items-center justify-center">
                    <User className="w-4 h-4 text-white" />
                  </div>
                ) : (
                  <div className="w-8 h-8 bg-gradient-to-br from-amber-500 to-orange-500 rounded-full flex items-center justify-center">
                    <Bot className="w-4 h-4 text-white" />
                  </div>
                )}
              </div>
              <div className={`message-bubble ${message.type} ${message.isError ? 'error' : ''}`}>
                <div className="text-sm mb-1">
                  {formatMessage(message.content)}
                </div>
                <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
                  <span className="text-xs text-gray-400">
                    {message.timestamp.toLocaleTimeString()}
                  </span>
                  {message.type === 'ai' && !message.isError && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => copyToClipboard(message.content)}
                        className="text-gray-400 hover:text-gray-600 p-1"
                        title="Copy message"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        className="text-gray-400 hover:text-green-600 p-1"
                        title="Helpful"
                      >
                        <ThumbsUp className="w-3 h-3" />
                      </button>
                      <button
                        className="text-gray-400 hover:text-red-600 p-1"
                        title="Not helpful"
                      >
                        <ThumbsDown className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          
          {loading && (
            <div className="chat-message ai">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-gradient-to-br from-amber-500 to-orange-500 rounded-full flex items-center justify-center">
                  <Bot className="w-4 h-4 text-white" />
                </div>
              </div>
              <div className="message-bubble ai">
                <div className="flex items-center gap-2">
                  <Loader className="w-4 h-4 animate-spin" />
                  <span className="text-sm text-gray-600">Thinking...</span>
                </div>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>

        {/* Input Form */}
        <div className="chat-input-container">
          <form onSubmit={handleSendMessage} className="chat-input-group">
            <textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Ask me anything about nursing..."
              className="chat-input"
              rows="1"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(e);
                }
              }}
              disabled={loading}
            />
            <button
              type="submit"
              disabled={!inputMessage.trim() || loading}
              className="chat-send-button disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <Loader className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </form>
          <p className="text-xs text-gray-500 mt-2 text-center">
            AI responses are for informational purposes only. Always consult with supervisors and follow your facility's protocols.
          </p>
        </div>
      </div>

      {/* Chat History Sidebar - for larger screens */}
      {chatHistory.length > 0 && (
        <div className="mt-8">
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">Recent Conversations</h3>
              <button
                onClick={fetchChatHistory}
                className="text-gray-400 hover:text-gray-600"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {chatHistory.slice(0, 5).map((chat) => (
                <div key={chat.id} className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm font-medium text-gray-900 mb-1 line-clamp-2">
                    {chat.message}
                  </p>
                  <p className="text-xs text-gray-500 line-clamp-2">
                    {chat.response.substring(0, 100)}...
                  </p>
                  <span className="text-xs text-gray-400">
                    {new Date(chat.created_at).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatBot;