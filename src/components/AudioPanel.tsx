import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Volume2, VolumeX, Users } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { webrtcService } from '../services/webrtcService';
import { socketService } from '../services/socketService';
import { GAME_CONFIG } from '../types';

export const AudioPanel: React.FC = () => {
  const [isMuted, setIsMuted] = useState(true);
  const [audioLevel, setAudioLevel] = useState(0);
  const [nearbyUsers, setNearbyUsers] = useState<string[]>([]);
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);
  
  const { currentUser, roomUsers, isAudioEnabled, toggleAudio } = useAppStore();

  // Alternar microfone
  const handleToggleMicrophone = async () => {
    try {
      if (!webrtcService.getLocalStream()) {
        // Inicializar áudio se ainda não foi feito
        await webrtcService.initializeAudio();
      }
      
      const isEnabled = webrtcService.toggleMicrophone();
      setIsMuted(!isEnabled);
      
      // Atualizar estado global
      toggleAudio();
      
      // Notificar outros usuários
      socketService.toggleAudio(isEnabled);
      
    } catch (error) {
      console.error('Erro ao alternar microfone:', error);
      alert('Erro ao acessar o microfone. Verifique as permissões do navegador.');
    }
  };

  // Calcular usuários próximos para áudio espacial
  useEffect(() => {
    if (!currentUser) return;

    const nearby: string[] = [];
    
    roomUsers.forEach((user, userId) => {
      if (userId === currentUser.id) return;
      
      const distance = Math.sqrt(
        Math.pow(currentUser.position.x - user.position.x, 2) + 
        Math.pow(currentUser.position.y - user.position.y, 2)
      );
      
      if (distance <= GAME_CONFIG.audioRange) {
        nearby.push(user.name);
      }
    });
    
    setNearbyUsers(nearby);
  }, [currentUser, roomUsers]);

  // Simular nível de áudio (em uma implementação real, seria baseado no microfone)
  useEffect(() => {
    if (!isAudioEnabled || isMuted) {
      setAudioLevel(0);
      return;
    }

    const interval = setInterval(() => {
      // Simular variação do nível de áudio
      setAudioLevel(Math.random() * 100);
    }, 100);

    return () => clearInterval(interval);
  }, [isAudioEnabled, isMuted]);

  return (
    <div className="fixed bottom-4 left-20 z-40">
      {/* Botão de áudio compacto */}
      <div className="relative">
        <button
          onClick={handleToggleMicrophone}
          onMouseEnter={() => setIsTooltipOpen(true)}
          onMouseLeave={() => setIsTooltipOpen(false)}
          className={`p-3 rounded-full shadow-lg border-2 transition-all duration-200 ${
            isMuted
              ? 'bg-red-500 text-white border-red-600 hover:bg-red-600'
              : 'bg-green-500 text-white border-green-600 hover:bg-green-600'
          }`}
          title={isMuted ? 'Ativar microfone' : 'Desativar microfone'}
        >
          {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          
          {/* Indicador de nível de áudio */}
          {!isMuted && isAudioEnabled && (
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full animate-pulse" />
          )}
          
          {/* Contador de usuários próximos */}
          {nearbyUsers.length > 0 && (
            <div className="absolute -bottom-1 -right-1 bg-blue-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
              {nearbyUsers.length}
            </div>
          )}
        </button>

        {/* Tooltip com controles detalhados */}
         {isTooltipOpen && (
           <div 
             className="absolute left-16 bottom-0 bg-white rounded-lg shadow-xl border border-gray-200 p-4 min-w-72 z-50 animate-fade-in"
             onMouseEnter={() => setIsTooltipOpen(true)}
             onMouseLeave={() => setIsTooltipOpen(false)}
           >
            {/* Header */}
            <div className="flex items-center gap-2 mb-3">
              <Volume2 className="w-4 h-4 text-blue-600" />
              <h3 className="font-medium text-gray-900 text-sm">Controles de Áudio</h3>
            </div>

            {/* Status do microfone */}
            <div className="mb-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-gray-700">Status do Microfone</span>
                <span className={`text-xs font-medium ${
                  isMuted ? 'text-red-600' : 'text-green-600'
                }`}>
                  {isMuted ? 'Desativado' : 'Ativo'}
                </span>
              </div>
              
              {/* Indicador de nível de áudio */}
              {!isMuted && isAudioEnabled && (
                <div className="space-y-1">
                  <div className="text-xs text-gray-500">Nível do microfone</div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div
                      className="bg-green-500 h-1.5 rounded-full transition-all duration-100"
                      style={{ width: `${audioLevel}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Usuários próximos */}
            <div className="mb-3 pb-3 border-b border-gray-200">
              <div className="flex items-center gap-2 mb-2">
                <Users className="w-3 h-3 text-gray-600" />
                <span className="text-xs font-medium text-gray-700">Áudio Espacial</span>
              </div>
              
              {nearbyUsers.length > 0 ? (
                <div className="space-y-1">
                  <div className="text-xs text-gray-500 mb-1">
                    Usuários no alcance ({nearbyUsers.length}):
                  </div>
                  <div className="max-h-20 overflow-y-auto">
                    {nearbyUsers.map((userName, index) => (
                      <div key={index} className="flex items-center gap-2 py-0.5">
                        <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                        <span className="text-xs text-gray-700">{userName}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-xs text-gray-500">
                  Nenhum usuário próximo
                </div>
              )}
              
              <div className="text-xs text-gray-400 mt-1">
                Alcance: {GAME_CONFIG.audioRange}px
              </div>
            </div>

            {/* Dicas rápidas */}
            <div className="text-xs text-gray-500 space-y-0.5">
              <p>• Aproxime-se para conversar</p>
              <p>• Volume varia com distância</p>
              <p>• Use WASD para se mover</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};