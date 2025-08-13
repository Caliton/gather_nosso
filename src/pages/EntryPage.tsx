import React, { useState } from 'react';
import { Users, Gamepad2 } from 'lucide-react';
import { useAppStore, createUser } from '../store/useAppStore';
import { socketService } from '../services/socketService';
import { webrtcService, WebRTCService } from '../services/webrtcService';

interface EntryPageProps {
  onEnterRoom: () => void;
}

export const EntryPage: React.FC<EntryPageProps> = ({ onEnterRoom }) => {
  const [userName, setUserName] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState('');
  
  const { setCurrentUser, joinRoom } = useAppStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!userName.trim()) {
      setError('Por favor, digite seu nome');
      return;
    }

    if (userName.trim().length < 2) {
      setError('O nome deve ter pelo menos 2 caracteres');
      return;
    }

    if (userName.trim().length > 20) {
      setError('O nome deve ter no máximo 20 caracteres');
      return;
    }

    setIsConnecting(true);
    setError('');

    try {
      // Verificar suporte do navegador
      if (!WebRTCService.checkBrowserSupport()) {
        throw new Error('Seu navegador não suporta todas as funcionalidades necessárias');
      }

      // Conectar ao servidor Socket.io
      await socketService.connect();
      
      // Inicializar áudio (opcional, usuário pode negar)
      try {
        await webrtcService.initializeAudio();
      } catch (audioError) {
        console.warn('Áudio não pôde ser inicializado:', audioError);
        // Continuar mesmo sem áudio
      }

      // Criar usuário
      const user = createUser(userName.trim());
      setCurrentUser(user);
      
      // Entrar na sala
      socketService.joinRoom(userName.trim());
      joinRoom();
      
      // Navegar para a sala
      onEnterRoom();
      
    } catch (err) {
      console.error('Erro ao entrar na sala:', err);
      setError(err instanceof Error ? err.message : 'Erro ao conectar. Tente novamente.');
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
            <Users className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Sala Virtual Gather
          </h1>
          <p className="text-gray-600">
            Entre na sala virtual e interaja com outros usuários em tempo real
          </p>
        </div>

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="userName" className="block text-sm font-medium text-gray-700 mb-2">
              Seu nome de exibição
            </label>
            <input
              id="userName"
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Digite seu nome"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
              maxLength={20}
              disabled={isConnecting}
            />
            {error && (
              <p className="mt-2 text-sm text-red-600">{error}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isConnecting || !userName.trim()}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            {isConnecting ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                Conectando...
              </>
            ) : (
              <>
                <Gamepad2 className="w-5 h-5" />
                Entrar na Sala
              </>
            )}
          </button>
        </form>

        {/* Informações */}
        <div className="mt-8 p-4 bg-gray-50 rounded-lg">
          <h3 className="text-sm font-medium text-gray-900 mb-2">Funcionalidades:</h3>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• Movimentação com WASD ou setas</li>
            <li>• Chat de texto público</li>
            <li>• Áudio espacial por proximidade</li>
            <li>• Compartilhamento de tela</li>
          </ul>
        </div>

        {/* Requisitos do navegador */}
        <div className="mt-4 text-center">
          <p className="text-xs text-gray-500">
            Requer navegador moderno com suporte a WebRTC
          </p>
        </div>
      </div>
    </div>
  );
};