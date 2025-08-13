import React, { useState, useRef, useEffect } from 'react';
import { Send, MessageCircle, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { socketService } from '../services/socketService';
import { ChatMessage } from '../types';

interface ChatPanelProps {
  isOpen: boolean;
  onToggle: () => void;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({ isOpen, onToggle }) => {
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  const { chatMessages, currentUser } = useAppStore();

  // Auto-scroll para a última mensagem
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  // Focar no input quando o chat abrir
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!message.trim() || !currentUser) return;

    // Enviar mensagem via Socket.io
    socketService.sendMessage(message.trim());
    
    // Limpar input
    setMessage('');
    setIsTyping(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setMessage(e.target.value);
    setIsTyping(e.target.value.length > 0);
  };

  const formatTime = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('pt-BR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const renderMessage = (msg: ChatMessage) => {
    const isOwnMessage = msg.userId === currentUser?.id;
    
    return (
      <div
        key={msg.id}
        className={`mb-3 ${isOwnMessage ? 'text-right' : 'text-left'}`}
      >
        <div
          className={`inline-block max-w-xs lg:max-w-sm px-3 py-2 rounded-lg ${
            isOwnMessage
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-900'
          }`}
        >
          {!isOwnMessage && (
            <div className="text-xs font-medium mb-1 opacity-75">
              {msg.userName}
            </div>
          )}
          <div className="text-sm">{msg.message}</div>
          <div className={`text-xs mt-1 opacity-75`}>
            {formatTime(msg.timestamp)}
          </div>
        </div>
      </div>
    );
  };

  if (!isOpen) {
    return (
      <button
        onClick={onToggle}
        className="fixed bottom-4 right-4 bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-full shadow-lg transition-colors z-50"
        title="Abrir Chat"
      >
        <MessageCircle className="w-6 h-6" />
        {chatMessages.length > 0 && (
          <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
            {chatMessages.length > 99 ? '99+' : chatMessages.length}
          </span>
        )}
      </button>
    );
  }

  return (
    <div className="fixed right-4 bottom-4 w-80 h-96 bg-white rounded-lg shadow-xl border border-gray-200 flex flex-col z-50">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <MessageCircle className="w-5 h-5 text-blue-600" />
          <h3 className="font-medium text-gray-900">Chat Público</h3>
        </div>
        <button
          onClick={onToggle}
          className="text-gray-400 hover:text-gray-600 transition-colors"
          title="Fechar Chat"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Mensagens */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {chatMessages.length === 0 ? (
          <div className="text-center text-gray-500 text-sm mt-8">
            <MessageCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>Nenhuma mensagem ainda.</p>
            <p>Seja o primeiro a conversar!</p>
          </div>
        ) : (
          chatMessages.map(renderMessage)
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-gray-200">
        <div className="flex gap-2">
          <input
            ref={inputRef}
            type="text"
            value={message}
            onChange={handleInputChange}
            placeholder="Digite sua mensagem..."
            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            maxLength={500}
            disabled={!currentUser}
          />
          <button
            type="submit"
            disabled={!message.trim() || !currentUser}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white p-2 rounded-lg transition-colors"
            title="Enviar mensagem"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        
        {/* Contador de caracteres */}
        <div className="flex justify-between items-center mt-2 text-xs text-gray-500">
          <span>
            {isTyping && 'Digitando...'}
          </span>
          <span>
            {message.length}/500
          </span>
        </div>
      </form>
    </div>
  );
};