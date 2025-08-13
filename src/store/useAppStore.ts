import { create } from 'zustand';
import type { User, Position, ChatMessage, AppState, ConnectionInfo } from '../types';
import { v4 as uuidv4 } from 'uuid';

interface AppStore extends AppState {
  // Actions
  setCurrentUser: (user: User) => void;
  joinRoom: () => void;
  leaveRoom: () => void;
  updateUserPosition: (userId: string, position: Position) => void;
  addUser: (user: User) => void;
  removeUser: (userId: string) => void;
  addChatMessage: (message: ChatMessage) => void;
  toggleAudio: () => void;
  toggleScreenShare: () => void;
  addScreenShare: (userId: string, stream: MediaStream) => void;
  removeScreenShare: (userId: string) => void;
  updateRoomUsers: (users: User[]) => void;
  updateChatMessages: (messages: ChatMessage[]) => void;
  updateConnectionInfo: (info: Partial<ConnectionInfo>) => void;
}

// Função auxiliar para gerar cores aleatórias
const generateRandomColor = (): string => {
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
    '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
  ];
  return colors[Math.floor(Math.random() * colors.length)];
};

// Estado inicial da conexão
const initialConnectionInfo: ConnectionInfo = {
  isConnected: false,
  reconnectAttempts: 0,
  socketId: undefined,
  transport: undefined,
  latency: undefined
};

export const useAppStore = create<AppStore>((set, get) => ({
  // Estado inicial
  currentUser: null,
  isInRoom: false,
  roomUsers: new Map(),
  chatMessages: [],
  screenShares: new Map(),
  isAudioEnabled: false,
  isScreenSharing: false,
  connectionInfo: initialConnectionInfo,

  // Actions
  setCurrentUser: (user: User) => {
    set({ currentUser: user });
  },

  joinRoom: () => {
    set({ isInRoom: true });
  },

  leaveRoom: () => {
    set({ 
      isInRoom: false, 
      currentUser: null,
      roomUsers: new Map(),
      chatMessages: [],
      screenShares: new Map(),
      isAudioEnabled: false,
      isScreenSharing: false
    });
  },

  updateUserPosition: (userId: string, position: Position) => {
    const { roomUsers, currentUser } = get();
    const user = roomUsers.get(userId);
    if (user) {
      const updatedUser = { ...user, position };
      const newUsers = new Map(roomUsers);
      newUsers.set(userId, updatedUser);
      
      // Se for o usuário atual, atualizar também o currentUser
      const updates: any = { roomUsers: newUsers };
      if (currentUser && currentUser.id === userId) {
        updates.currentUser = { ...currentUser, position };
      }
      
      set(updates);
    }
  },

  addUser: (user: User) => {
    const { roomUsers } = get();
    const newUsers = new Map(roomUsers);
    newUsers.set(user.id, user);
    set({ roomUsers: newUsers });
  },

  removeUser: (userId: string) => {
    const { roomUsers, screenShares } = get();
    const newUsers = new Map(roomUsers);
    const newScreenShares = new Map(screenShares);
    
    newUsers.delete(userId);
    newScreenShares.delete(userId);
    
    set({ roomUsers: newUsers, screenShares: newScreenShares });
  },

  addChatMessage: (message: ChatMessage) => {
    const { chatMessages } = get();
    const newMessages = [...chatMessages, message];
    // Manter apenas as últimas 100 mensagens
    if (newMessages.length > 100) {
      newMessages.splice(0, newMessages.length - 100);
    }
    set({ chatMessages: newMessages });
  },

  toggleAudio: () => {
    const { isAudioEnabled } = get();
    set({ isAudioEnabled: !isAudioEnabled });
  },

  toggleScreenShare: () => {
    const { isScreenSharing } = get();
    set({ isScreenSharing: !isScreenSharing });
  },

  addScreenShare: (userId: string, stream: MediaStream) => {
    const { screenShares } = get();
    const newScreenShares = new Map(screenShares);
    newScreenShares.set(userId, stream);
    set({ screenShares: newScreenShares });
  },

  removeScreenShare: (userId: string) => {
    const { screenShares } = get();
    const newScreenShares = new Map(screenShares);
    newScreenShares.delete(userId);
    set({ screenShares: newScreenShares });
  },

  updateRoomUsers: (users: User[]) => {
    const newUsers = new Map();
    users.forEach(user => {
      newUsers.set(user.id, user);
    });
    set({ roomUsers: newUsers });
  },

  updateChatMessages: (messages: ChatMessage[]) => {
    set({ chatMessages: messages });
  },

  updateConnectionInfo: (info: Partial<ConnectionInfo>) => {
    set((state) => ({
      connectionInfo: { ...state.connectionInfo, ...info }
    }));
  }
}));

// Helper function para criar um novo usuário
export const createUser = (name: string, position: Position = { x: 200, y: 200 }): User => {
  return {
    id: uuidv4(),
    name,
    position,
    color: generateRandomColor(),
    isAudioEnabled: false,
    isScreenSharing: false,
    joinedAt: Date.now()
  };
};