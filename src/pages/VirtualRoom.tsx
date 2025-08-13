import React, { useRef, useState, useEffect } from 'react';
import { LogOut, Users, MessageCircle, Monitor, Settings } from 'lucide-react';
import { usePixiGame } from '../hooks/usePixiGame';
import { ChatPanel } from '../components/ChatPanel';
import { AudioPanel } from '../components/AudioPanel';
import { ScreenSharePanel } from '../components/ScreenSharePanel';
import ConnectionStatus from '../components/ConnectionStatus';
import { useAppStore } from '../store/useAppStore';
import { socketService } from '../services/socketService';
import { webrtcService } from '../services/webrtcService';
import { GAME_CONFIG } from '../types';

interface VirtualRoomProps {
  onLeaveRoom: () => void;
}

export const VirtualRoom: React.FC<VirtualRoomProps> = ({ onLeaveRoom }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isScreenShareOpen, setIsScreenShareOpen] = useState(false);
  const [showInstructions, setShowInstructions] = useState(true);
  const [showConnectionDetails, setShowConnectionDetails] = useState(false);
  
  const { currentUser, roomUsers, leaveRoom, connectionInfo } = useAppStore();
  const { isInitialized } = usePixiGame({ canvasRef });

  // Ocultar instruções após alguns segundos
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowInstructions(false);
    }, 5000);

    return () => clearTimeout(timer);
  }, []);

  // Cleanup ao sair
  useEffect(() => {
    // Configurar listeners para eventos de conexão
    if (currentUser) {
      const handleConnectionUpdate = () => {
        const info = socketService.getConnectionInfo();
        useAppStore.getState().updateConnectionInfo(info);
      };
      
      // Atualizar informações de conexão periodicamente
      const connectionInterval = setInterval(handleConnectionUpdate, 5000);
      
      return () => {
        clearInterval(connectionInterval);
      };
    }

    return () => {
      webrtcService.cleanup();
      socketService.disconnect();
    };
  }, [currentUser]);

  const handleLeaveRoom = () => {
    // Cleanup
    webrtcService.cleanup();
    socketService.disconnect();
    leaveRoom();
    
    // Voltar para a página de entrada
    onLeaveRoom();
  };

  const toggleChat = () => {
    setIsChatOpen(!isChatOpen);
  };

  const toggleScreenShare = () => {
    setIsScreenShareOpen(!isScreenShareOpen);
  };

  return (
    <div className="h-screen bg-gray-100 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 px-4 py-3 flex items-center justify-between z-30">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold text-gray-900">Sala Virtual Gather</h1>
          
          {currentUser && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <div 
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: currentUser.color }}
              />
              <span>{currentUser.name}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-4">
          {/* Contador de usuários */}
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Users className="w-4 h-4" />
            <span>{roomUsers.size} usuário{roomUsers.size !== 1 ? 's' : ''}</span>
          </div>

          {/* Botões de ação */}
          <div className="flex items-center gap-2">
            <button
              onClick={toggleChat}
              className={`p-2 rounded-lg transition-colors ${
                isChatOpen
                  ? 'bg-blue-100 text-blue-600'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              title="Chat"
            >
              <MessageCircle className="w-5 h-5" />
            </button>
            
            <button
              onClick={toggleScreenShare}
              className={`p-2 rounded-lg transition-colors ${
                isScreenShareOpen
                  ? 'bg-green-100 text-green-600'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              title="Compartilhamento de Tela"
            >
              <Monitor className="w-5 h-5" />
            </button>
            
            <button
              onClick={() => setShowConnectionDetails(!showConnectionDetails)}
              className={`p-2 rounded-lg transition-colors ${
                showConnectionDetails
                  ? 'bg-gray-100 text-gray-600'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              title="Configurações de Conexão"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>

          {/* Botão de sair */}
          <button
            onClick={handleLeaveRoom}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Sair
          </button>
        </div>
      </header>

      {/* Área principal */}
      <main className="flex-1 relative overflow-hidden">
        {/* Status de Conexão */}
        <div className="absolute top-4 right-4 z-30">
          <ConnectionStatus />
        </div>

        {/* Canvas do jogo */}
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50">
          <canvas
            ref={canvasRef}
            className="border border-gray-300 rounded-lg shadow-lg"
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              width: GAME_CONFIG.roomWidth,
              height: GAME_CONFIG.roomHeight
            }}
          />
          
          {/* Loading overlay */}
          {!isInitialized && (
            <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Carregando sala virtual...</p>
              </div>
            </div>
          )}
        </div>

        {/* Instruções iniciais */}
        {showInstructions && isInitialized && (
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-blue-600 text-white px-6 py-3 rounded-lg shadow-lg z-20 animate-fade-in">
            <div className="text-center">
              <p className="font-medium mb-1">Bem-vindo à Sala Virtual!</p>
              <p className="text-sm opacity-90">Use WASD ou setas para se mover • Aproxime-se de outros usuários para conversar</p>
            </div>
            <button
              onClick={() => setShowInstructions(false)}
              className="absolute top-1 right-2 text-white hover:text-gray-200 text-lg"
            >
              ×
            </button>
          </div>
        )}

        {/* Painel de áudio */}
        <AudioPanel />

        {/* Chat */}
        <ChatPanel isOpen={isChatOpen} onToggle={toggleChat} />

        {/* Compartilhamento de tela */}
        <ScreenSharePanel isOpen={isScreenShareOpen} onToggle={toggleScreenShare} />

        {/* Painel de Detalhes de Conexão */}
        {showConnectionDetails && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-96 max-w-[90vw] shadow-xl">
              <h2 className="text-xl font-bold mb-4">Detalhes da Conexão</h2>
              
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Status:</span>
                  <span className={connectionInfo?.isConnected ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                    {connectionInfo?.isConnected ? 'Conectado' : 'Desconectado'}
                  </span>
                </div>
                
                {connectionInfo?.socketId && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Socket ID:</span>
                    <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">
                      {connectionInfo.socketId}
                    </span>
                  </div>
                )}
                
                {connectionInfo?.transport && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Transporte:</span>
                    <span className="font-medium">{connectionInfo.transport}</span>
                  </div>
                )}
                
                {connectionInfo?.latency !== undefined && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Latência:</span>
                    <span className={`font-medium ${
                      connectionInfo.latency < 100 ? 'text-green-600' :
                      connectionInfo.latency < 300 ? 'text-yellow-600' : 'text-red-600'
                    }`}>
                      {connectionInfo.latency}ms
                    </span>
                  </div>
                )}
                
                <div className="flex justify-between">
                  <span className="text-gray-600">Tentativas de Reconexão:</span>
                  <span className="font-medium">{connectionInfo?.reconnectAttempts || 0}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600">Usuários Online:</span>
                  <span className="font-medium">{roomUsers.size}</span>
                </div>
              </div>

              {!connectionInfo?.isConnected && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <button
                    onClick={() => {
                      socketService.forceReconnect();
                      setShowConnectionDetails(false);
                    }}
                    className="w-full px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors font-medium"
                  >
                    Tentar Reconectar
                  </button>
                </div>
              )}

              <div className="mt-4 pt-4 border-t border-gray-200 flex gap-2">
                <button
                  onClick={() => setShowConnectionDetails(false)}
                  className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Informações de debug (apenas em desenvolvimento) */}
        {import.meta.env.DEV && currentUser && (
          <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black bg-opacity-70 text-white px-3 py-2 rounded text-xs font-mono">
            Posição: ({Math.round(currentUser.position.x)}, {Math.round(currentUser.position.y)}) | 
            Usuários: {roomUsers.size} | 
            Socket: {socketService.getConnectionStatus() ? 'Conectado' : 'Desconectado'}
          </div>
        )}
      </main>

      {/* Lista de usuários online (sidebar) */}
      <div className="absolute top-20 right-4 bg-white rounded-lg shadow-lg border border-gray-200 p-3 max-w-48 z-20">
        <h4 className="font-medium text-gray-900 mb-2 text-sm">Usuários Online</h4>
        <div className="space-y-2 max-h-40 overflow-y-auto">
          {Array.from(roomUsers.values()).map((user) => (
            <div key={user.id} className="flex items-center gap-2 text-sm">
              <div 
                className="w-3 h-3 rounded-full flex-shrink-0"
                style={{ backgroundColor: user.color }}
              />
              <span className="truncate" title={user.name}>
                {user.name}
                {user.id === currentUser?.id && ' (você)'}
              </span>
              {user.isAudioEnabled && (
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse flex-shrink-0" />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};