import React from 'react';
import { WifiOff, AlertCircle, CheckCircle } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { socketService } from '../services/socketService';

interface ConnectionStatusProps {
  className?: string;
}

export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({ className = '' }) => {
  const { connectionInfo } = useAppStore();
  const [showDetails, setShowDetails] = React.useState(false);

  const getStatusIcon = () => {
    if (connectionInfo.isConnected) {
      return <CheckCircle className="w-4 h-4 text-green-500" />;
    } else if (connectionInfo.reconnectAttempts > 0) {
      return <AlertCircle className="w-4 h-4 text-yellow-500 animate-pulse" />;
    } else {
      return <WifiOff className="w-4 h-4 text-red-500" />;
    }
  };

  const getStatusText = () => {
    if (connectionInfo.isConnected) {
      return 'Conectado';
    } else if (connectionInfo.reconnectAttempts > 0) {
      return `Reconectando... (${connectionInfo.reconnectAttempts})`;
    } else {
      return 'Desconectado';
    }
  };

  const getStatusColor = () => {
    if (connectionInfo.isConnected) {
      return 'bg-green-100 border-green-200 text-green-800';
    } else if (connectionInfo.reconnectAttempts > 0) {
      return 'bg-yellow-100 border-yellow-200 text-yellow-800';
    } else {
      return 'bg-red-100 border-red-200 text-red-800';
    }
  };

  const handleForceReconnect = () => {
    if (!connectionInfo.isConnected) {
      socketService.forceReconnect();
    }
  };

  return (
    <div className={`relative ${className}`}>
      <div 
        className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-all duration-200 hover:shadow-md ${
          getStatusColor()
        }`}
        onClick={() => setShowDetails(!showDetails)}
      >
        {getStatusIcon()}
        <span className="text-sm font-medium">{getStatusText()}</span>
        {connectionInfo.latency && (
          <span className="text-xs opacity-75">
            {connectionInfo.latency}ms
          </span>
        )}
      </div>

      {showDetails && (
        <div className="absolute top-full left-0 mt-2 w-80 bg-white border border-gray-200 rounded-lg shadow-lg z-50 p-4">
          <h3 className="font-semibold text-gray-900 mb-3">Status da Conexão</h3>
          
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Status:</span>
              <span className={connectionInfo.isConnected ? 'text-green-600' : 'text-red-600'}>
                {connectionInfo.isConnected ? 'Conectado' : 'Desconectado'}
              </span>
            </div>
            
            {connectionInfo.socketId && (
              <div className="flex justify-between">
                <span className="text-gray-600">Socket ID:</span>
                <span className="font-mono text-xs">
                  {connectionInfo.socketId.substring(0, 8)}...
                </span>
              </div>
            )}
            
            {connectionInfo.transport && (
              <div className="flex justify-between">
                <span className="text-gray-600">Transporte:</span>
                <span>{connectionInfo.transport}</span>
              </div>
            )}
            
            {connectionInfo.latency && (
              <div className="flex justify-between">
                <span className="text-gray-600">Latência:</span>
                <span>{connectionInfo.latency}ms</span>
              </div>
            )}
            
            <div className="flex justify-between">
              <span className="text-gray-600">Tentativas de Reconexão:</span>
              <span>{connectionInfo.reconnectAttempts}</span>
            </div>
          </div>

          {!connectionInfo.isConnected && (
            <div className="mt-4 pt-3 border-t border-gray-200">
              <button
                onClick={handleForceReconnect}
                className="w-full px-3 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors text-sm font-medium"
              >
                Tentar Reconectar
              </button>
            </div>
          )}

          <div className="mt-3 pt-3 border-t border-gray-200">
            <button
              onClick={() => setShowDetails(false)}
              className="text-xs text-gray-500 hover:text-gray-700"
            >
              Fechar detalhes
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ConnectionStatus;