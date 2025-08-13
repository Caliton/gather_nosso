import React, { useState, useRef, useEffect } from 'react';
import { Monitor, MonitorOff, Maximize2, Minimize2, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { webrtcService } from '../services/webrtcService';
import { socketService } from '../services/socketService';

interface ScreenSharePanelProps {
  isOpen: boolean;
  onToggle: () => void;
}

export const ScreenSharePanel: React.FC<ScreenSharePanelProps> = ({ isOpen, onToggle }) => {
  const [isSharing, setIsSharing] = useState(false);
  const [expandedStream, setExpandedStream] = useState<string | null>(null);
  const [error, setError] = useState('');
  
  const { currentUser, screenShares, roomUsers } = useAppStore();
  const videoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());

  // Iniciar compartilhamento de tela
  const handleStartScreenShare = async () => {
    try {
      setError('');
      const stream = await webrtcService.startScreenShare();
      
      setIsSharing(true);
      
      // Notificar servidor
      socketService.startScreenShare();
      
      console.log('Compartilhamento de tela iniciado');
    } catch (err) {
      console.error('Erro ao iniciar compartilhamento:', err);
      setError('Erro ao iniciar compartilhamento de tela');
    }
  };

  // Parar compartilhamento de tela
  const handleStopScreenShare = () => {
    webrtcService.stopScreenShare();
    setIsSharing(false);
    
    // Notificar servidor
    socketService.stopScreenShare();
    
    console.log('Compartilhamento de tela parado');
  };

  // Configurar streams de vídeo
  useEffect(() => {
    screenShares.forEach((stream, userId) => {
      const videoElement = videoRefs.current.get(userId);
      if (videoElement && videoElement.srcObject !== stream) {
        videoElement.srcObject = stream;
        videoElement.play().catch(console.error);
      }
    });
  }, [screenShares]);

  // Obter nome do usuário
  const getUserName = (userId: string): string => {
    const user = roomUsers.get(userId);
    return user ? user.name : 'Usuário desconhecido';
  };

  // Renderizar stream de vídeo
  const renderVideoStream = (userId: string, stream: MediaStream) => {
    const isExpanded = expandedStream === userId;
    const userName = getUserName(userId);
    
    return (
      <div
        key={userId}
        className={`relative bg-black rounded-lg overflow-hidden ${
          isExpanded ? 'col-span-2 row-span-2' : ''
        }`}
      >
        <video
          ref={(el) => {
            if (el) {
              videoRefs.current.set(userId, el);
            }
          }}
          className="w-full h-full object-contain"
          autoPlay
          muted
          playsInline
        />
        
        {/* Overlay com controles */}
        <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-30 transition-all duration-200 flex items-center justify-center opacity-0 hover:opacity-100">
          <div className="flex gap-2">
            <button
              onClick={() => setExpandedStream(isExpanded ? null : userId)}
              className="bg-black bg-opacity-50 text-white p-2 rounded-full hover:bg-opacity-70 transition-colors"
              title={isExpanded ? 'Minimizar' : 'Expandir'}
            >
              {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
        
        {/* Nome do usuário */}
        <div className="absolute bottom-2 left-2 bg-black bg-opacity-70 text-white px-2 py-1 rounded text-sm">
          {userName}
        </div>
        
        {/* Indicador de próprio stream */}
        {userId === currentUser?.id && (
          <div className="absolute top-2 right-2 bg-blue-600 text-white px-2 py-1 rounded text-xs">
            Você
          </div>
        )}
      </div>
    );
  };

  if (!isOpen) {
    return (
      <button
        onClick={onToggle}
        className="fixed bottom-4 left-4 bg-green-600 hover:bg-green-700 text-white p-3 rounded-full shadow-lg transition-colors z-50"
        title="Abrir Compartilhamento de Tela"
      >
        <Monitor className="w-6 h-6" />
        {screenShares.size > 0 && (
          <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
            {screenShares.size}
          </span>
        )}
      </button>
    );
  }

  return (
    <div className="fixed inset-4 bg-white rounded-lg shadow-xl border border-gray-200 flex flex-col z-50">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <Monitor className="w-5 h-5 text-green-600" />
          <h3 className="font-medium text-gray-900">Compartilhamento de Tela</h3>
          <span className="text-sm text-gray-500">({screenShares.size}/10)</span>
        </div>
        
        <div className="flex items-center gap-2">
          {/* Controle de compartilhamento */}
          <button
            onClick={isSharing ? handleStopScreenShare : handleStartScreenShare}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              isSharing
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-green-600 hover:bg-green-700 text-white'
            }`}
          >
            {isSharing ? (
              <>
                <MonitorOff className="w-4 h-4 inline mr-2" />
                Parar Compartilhamento
              </>
            ) : (
              <>
                <Monitor className="w-4 h-4 inline mr-2" />
                Compartilhar Tela
              </>
            )}
          </button>
          
          <button
            onClick={onToggle}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            title="Fechar Painel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Área de vídeos */}
      <div className="flex-1 p-4 overflow-auto">
        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-700 rounded-lg">
            {error}
          </div>
        )}
        
        {screenShares.size === 0 ? (
          <div className="flex items-center justify-center h-full text-center">
            <div>
              <Monitor className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Nenhum compartilhamento ativo
              </h3>
              <p className="text-gray-600 mb-4">
                Clique em "Compartilhar Tela" para começar ou aguarde outros usuários.
              </p>
              <div className="text-sm text-gray-500">
                <p>• Até 10 compartilhamentos simultâneos</p>
                <p>• Suporte a áudio e vídeo</p>
                <p>• Clique para expandir/minimizar</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 h-full">
            {Array.from(screenShares.entries()).map(([userId, stream]) =>
              renderVideoStream(userId, stream)
            )}
          </div>
        )}
      </div>

      {/* Footer com informações */}
      <div className="p-4 border-t border-gray-200 bg-gray-50">
        <div className="flex justify-between items-center text-sm text-gray-600">
          <div>
            Compartilhamentos ativos: {screenShares.size}/10
          </div>
          <div>
            Clique nos vídeos para expandir • ESC para sair do modo tela cheia
          </div>
        </div>
      </div>
    </div>
  );
};