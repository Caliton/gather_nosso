import { io, Socket } from 'socket.io-client';
import { ServerToClientEvents, ClientToServerEvents, User, ChatMessage, Position } from '../types';
import { useAppStore } from '../store/useAppStore';

interface ConnectionConfig {
  maxReconnectAttempts: number;
  reconnectDelay: number;
  maxReconnectDelay: number;
  heartbeatInterval: number;
  timeout: number;
}

class SocketService {
  private socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;
  private isConnected = false; 
  private reconnectAttempts = 0;
  private heartbeatTimer: NodeJS.Timeout | null = null;
  private lastMovementTime = 0;
  private movementThrottle = 50; // 50ms throttle para movimento
  private pendingMovement: Position | null = null;
  
  private config: ConnectionConfig = {
    maxReconnectAttempts: 10,
    reconnectDelay: 1000,
    maxReconnectDelay: 30000,
    heartbeatInterval: 25000,
    timeout: 10000
  };

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        // Em produção, usar a URL do servidor real
        const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';
        
        this.socket = io(serverUrl, {
          transports: ['websocket', 'polling'],
          timeout: this.config.timeout,
          reconnection: true,
          reconnectionAttempts: this.config.maxReconnectAttempts,
          reconnectionDelay: this.config.reconnectDelay,
          reconnectionDelayMax: this.config.maxReconnectDelay,
          randomizationFactor: 0.5,
          forceNew: false,
          autoConnect: true
        });

        this.socket.on('connect', () => {
          console.log('✅ Conectado ao servidor Socket.io');
          this.isConnected = true;
          this.reconnectAttempts = 0;
          this.startHeartbeat();
          this.setupEventListeners();
          resolve();
        });

        this.socket.on('connect_error', (error) => {
          console.error('❌ Erro de conexão Socket.io:', error);
          this.isConnected = false;
          this.stopHeartbeat();
          
          // Backoff exponencial para reconexão
          if (this.reconnectAttempts < this.config.maxReconnectAttempts) {
            const delay = Math.min(
              this.config.reconnectDelay * Math.pow(2, this.reconnectAttempts),
              this.config.maxReconnectDelay
            );
            console.log(`🔄 Tentativa de reconexão ${this.reconnectAttempts + 1}/${this.config.maxReconnectAttempts} em ${delay}ms`);
            this.reconnectAttempts++;
            
            setTimeout(() => {
              if (!this.isConnected && this.socket) {
                this.socket.connect();
              }
            }, delay);
          } else {
            console.error('🚫 Máximo de tentativas de reconexão atingido');
            reject(error);
          }
        });

        this.socket.on('disconnect', (reason) => {
          console.log('🔌 Desconectado do servidor Socket.io:', reason);
          this.isConnected = false;
          this.stopHeartbeat();
          
          // Auto-reconexão para desconexões inesperadas
          if (reason === 'io server disconnect') {
            // Servidor forçou desconexão, reconectar manualmente
            setTimeout(() => {
              if (this.socket) {
                this.socket.connect();
              }
            }, 1000);
          }
        });

        this.socket.on('reconnect' as any, (attemptNumber: number) => {
          console.log(`🔄 Reconectado após ${attemptNumber} tentativas`);
          this.reconnectAttempts = 0;
        });

        this.socket.on('reconnect_error' as any, (error: Error) => {
          console.error('❌ Erro na reconexão:', error);
        });

        this.socket.on('reconnect_failed' as any, () => {
          console.error('🚫 Falha na reconexão após todas as tentativas');
        });

        // Heartbeat/Ping-Pong
        this.socket.on('pong' as any, () => {
          if (this.socket) {
            this.socket.emit('ping' as any);
          }
        });

      } catch (error) {
        reject(error);
      }
    });
  }

  private setupEventListeners(): void {
    if (!this.socket) return;

    const store = useAppStore.getState();

    // Usuário entrou na sala
    this.socket.on('userJoined', (user: User) => {
      console.log('Usuário entrou:', user.name);
      store.addUser(user);
    });

    // Usuário saiu da sala
    this.socket.on('userLeft', (userId: string) => {
      console.log('Usuário saiu:', userId);
      store.removeUser(userId);
    });

    // Usuário se moveu
    this.socket.on('userMoved', (userId: string, position: Position) => {
      store.updateUserPosition(userId, position);
    });

    // Nova mensagem de chat
    this.socket.on('chatMessage', (message: ChatMessage) => {
      store.addChatMessage(message);
    });

    // Áudio do usuário foi alternado
    this.socket.on('userAudioToggled', (userId: string, isEnabled: boolean) => {
      const { roomUsers } = store;
      const user = roomUsers.get(userId);
      if (user) {
        const updatedUser = { ...user, isAudioEnabled: isEnabled };
        const newUsers = new Map(roomUsers);
        newUsers.set(userId, updatedUser);
        useAppStore.setState({ roomUsers: newUsers });
      }
    });

    // Compartilhamento de tela iniciado
    this.socket.on('screenShareStarted', (userId: string, stream: MediaStream) => {
      console.log('Compartilhamento de tela iniciado:', userId);
      store.addScreenShare(userId, stream);
    });

    // Compartilhamento de tela parado
    this.socket.on('screenShareStopped', (userId: string) => {
      console.log('Compartilhamento de tela parado:', userId);
      store.removeScreenShare(userId);
    });

    // Estado inicial da sala
    this.socket.on('roomState', (state) => {
      console.log('Estado da sala recebido:', state);
      store.updateRoomUsers(state.users);
      store.updateChatMessages(state.messages);
    });
  }

  // Métodos privados para heartbeat
  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatTimer = setInterval(() => {
      if (this.socket && this.isConnected) {
        this.socket.emit('ping');
      }
    }, this.config.heartbeatInterval);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  // Throttling para movimento
  private throttledMoveUser(): void {
    if (this.pendingMovement && this.socket && this.isConnected) {
      this.socket.emit('moveUser', this.pendingMovement);
      this.pendingMovement = null;
      this.lastMovementTime = Date.now();
    }
  }

  // Métodos para emitir eventos
  joinRoom(userName: string): void {
    if (this.socket && this.isConnected) {
      console.log('🚪 Entrando na sala:', userName);
      this.socket.emit('joinRoom', userName);
    } else {
      console.warn('⚠️ Tentativa de entrar na sala sem conexão ativa');
    }
  }

  moveUser(position: Position): void {
    if (!this.socket || !this.isConnected) {
      return;
    }

    const now = Date.now();
    this.pendingMovement = position;

    // Throttling: só envia movimento se passou tempo suficiente
    if (now - this.lastMovementTime >= this.movementThrottle) {
      this.throttledMoveUser();
    } else {
      // Agenda envio do último movimento pendente
      setTimeout(() => {
        this.throttledMoveUser();
      }, this.movementThrottle - (now - this.lastMovementTime));
    }
  }

  sendMessage(message: string): void {
    if (!this.socket || !this.isConnected) {
      console.warn('⚠️ Tentativa de enviar mensagem sem conexão ativa');
      return;
    }

    if (!message.trim()) {
      console.warn('⚠️ Tentativa de enviar mensagem vazia');
      return;
    }

    console.log('💬 Enviando mensagem:', message.substring(0, 50) + (message.length > 50 ? '...' : ''));
    this.socket.emit('sendMessage', message.trim());
  }

  toggleAudio(isEnabled: boolean): void {
    if (!this.socket || !this.isConnected) {
      console.warn('⚠️ Tentativa de alternar áudio sem conexão ativa');
      return;
    }

    console.log(`🎤 ${isEnabled ? 'Ativando' : 'Desativando'} áudio`);
    this.socket.emit('toggleAudio', isEnabled);
  }

  startScreenShare(): void {
    if (!this.socket || !this.isConnected) {
      console.warn('⚠️ Tentativa de iniciar compartilhamento sem conexão ativa');
      return;
    }

    console.log('🖥️ Iniciando compartilhamento de tela');
    this.socket.emit('startScreenShare');
  }

  stopScreenShare(): void {
    if (!this.socket || !this.isConnected) {
      console.warn('⚠️ Tentativa de parar compartilhamento sem conexão ativa');
      return;
    }

    console.log('🖥️ Parando compartilhamento de tela');
    this.socket.emit('stopScreenShare');
  }

  disconnect(): void {
    console.log('🔌 Desconectando do servidor...');
    
    this.stopHeartbeat();
    
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.pendingMovement = null;
  }

  getConnectionStatus(): boolean {
    return this.isConnected;
  }

  getConnectionInfo(): { 
    isConnected: boolean; 
    reconnectAttempts: number; 
    socketId?: string;
    transport?: string;
  } {
    return {
      isConnected: this.isConnected,
      reconnectAttempts: this.reconnectAttempts,
      socketId: this.socket?.id,
      transport: this.socket?.io.engine.transport.name
    };
  }

  // Método para forçar reconexão manual
  forceReconnect(): void {
    console.log('🔄 Forçando reconexão...');
    this.disconnect();
    setTimeout(() => {
      this.connect().catch(error => {
        console.error('❌ Erro na reconexão forçada:', error);
      });
    }, 1000);
  }
}

// Singleton instance
export const socketService = new SocketService();