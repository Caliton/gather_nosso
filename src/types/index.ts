// Tipos principais da aplicação Gather Virtual Room

export interface User {
  id: string;
  name: string;
  position: Position;
  color: string;
  isAudioEnabled: boolean;
  isScreenSharing: boolean;
  joinedAt?: number;
}

export interface Position {
  x: number;
  y: number;
}

export interface ChatMessage {
  id: string;
  userId: string;
  userName: string;
  message: string;
  timestamp: number;
}

export interface RoomState {
  users: Map<string, User>;
  messages: ChatMessage[];
  screenShares: Map<string, MediaStream>;
}

export interface GameConfig {
  roomWidth: number;
  roomHeight: number;
  avatarSize: number;
  audioRange: number;
  maxUsers: number;
  maxScreenShares: number;
}

export interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
}

// Eventos do Socket.io
export interface ServerToClientEvents {
  userJoined: (user: User) => void;
  userLeft: (userId: string) => void;
  userMoved: (userId: string, position: Position) => void;
  chatMessage: (message: ChatMessage) => void;
  userAudioToggled: (userId: string, isEnabled: boolean) => void;
  screenShareStarted: (userId: string, stream: MediaStream) => void;
  screenShareStopped: (userId: string) => void;
  roomState: (state: { users: User[]; messages: ChatMessage[] }) => void;
  pong: () => void;
  error: (error: { type: string; message: string; code?: string }) => void;
  rateLimited: (action: string, retryAfter: number) => void;
}

export interface ClientToServerEvents {
  joinRoom: (userName: string) => void;
  moveUser: (position: Position) => void;
  sendMessage: (message: string) => void;
  toggleAudio: (isEnabled: boolean) => void;
  startScreenShare: () => void;
  stopScreenShare: () => void;
  ping: () => void;
}

// Novas interfaces para funcionalidades avançadas
export interface ConnectionInfo {
  isConnected: boolean;
  reconnectAttempts: number;
  socketId?: string;
  transport?: string;
  latency?: number;
}

export interface SocketMetrics {
  totalConnections: number;
  totalMessages: number;
  totalMovements: number;
  startTime: number;
}

export interface RateLimitInfo {
  action: string;
  count: number;
  resetTime: number;
}

// Estados da aplicação
export interface AppState {
  currentUser: User | null;
  isInRoom: boolean;
  roomUsers: Map<string, User>;
  chatMessages: ChatMessage[];
  screenShares: Map<string, MediaStream>;
  isAudioEnabled: boolean;
  isScreenSharing: boolean;
  connectionInfo: ConnectionInfo;
}

// Configurações do jogo
export const GAME_CONFIG: GameConfig = {
  roomWidth: 1200, // Aumentado de 1200 para 2400
  roomHeight: 800, // Aumentado de 800 para 1600
  avatarSize: 32,
  audioRange: 150,
  maxUsers: 100,
  maxScreenShares: 10
};

// Obstáculos predefinidos do mapa - redistribuídos para o espaço maior
export const MAP_OBSTACLES: Obstacle[] = [
  { x: 300, y: 200, width: 100, height: 50 },
  { x: 700, y: 400, width: 80, height: 80 },
  { x: 1200, y: 300, width: 120, height: 60 },
  { x: 500, y: 800, width: 150, height: 40 },
  { x: 1000, y: 1000, width: 90, height: 90 },
  { x: 1800, y: 500, width: 100, height: 100 },
  { x: 400, y: 1200, width: 120, height: 60 },
  { x: 1600, y: 800, width: 80, height: 80 }
];