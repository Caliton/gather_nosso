import { useEffect, useRef, useState, useCallback } from 'react';
import * as PIXI from 'pixi.js';
import { useAppStore } from '../store/useAppStore';
import { socketService } from '../services/socketService';

interface Position {
  x: number;
  y: number;
}

interface Avatar {
  id: string;
  username: string;
  position: Position;
  sprite: PIXI.Graphics;
  nameText: PIXI.Text;
  isMoving: boolean;
  targetPosition?: Position;
}

interface GameState {
  avatars: Map<string, Avatar>;
  localAvatar?: Avatar;
  isInitialized: boolean;
}

const AVATAR_SIZE = 40;
const AVATAR_SPEED = 3;
const ROOM_WIDTH = 1200;
const ROOM_HEIGHT = 800;
const AVATAR_COLORS = [
  0x3B82F6, // blue
  0xEF4444, // red
  0x10B981, // green
  0xF59E0B, // yellow
  0x8B5CF6, // purple
  0xEC4899, // pink
  0x06B6D4, // cyan
  0xF97316, // orange
];

interface UsePixiGameProps {
  canvasRef: React.RefObject<HTMLCanvasElement>;
}

export const usePixiGame = ({ canvasRef }: UsePixiGameProps) => {
  const appRef = useRef<PIXI.Application | null>(null);
  const gameStateRef = useRef<GameState>({
    avatars: new Map(),
    isInitialized: false,
  });
  
  const { currentUser, roomUsers } = useAppStore();
  const [isInitialized, setIsInitialized] = useState(false);

  // Função para criar um avatar
  const createAvatar = useCallback((id: string, username: string, position: Position): Avatar => {
    const sprite = new PIXI.Graphics();
    const colorIndex = Array.from(gameStateRef.current.avatars.keys()).length % AVATAR_COLORS.length;
    const color = AVATAR_COLORS[colorIndex];
    
    // Desenhar o avatar como um círculo
    sprite.beginFill(color);
    sprite.drawCircle(0, 0, AVATAR_SIZE / 2);
    sprite.endFill();
    
    // Adicionar borda
    sprite.lineStyle(2, 0xFFFFFF);
    sprite.drawCircle(0, 0, AVATAR_SIZE / 2);
    
    sprite.x = position.x;
    sprite.y = position.y;
    sprite.interactive = true;
    sprite.cursor = 'pointer';
    
    // Criar texto do nome
    const nameText = new PIXI.Text(username, {
      fontFamily: 'Arial',
      fontSize: 12,
      fill: 0xFFFFFF,
      align: 'center',
      fontWeight: 'bold',
    });
    
    nameText.anchor.set(0.5);
    nameText.x = position.x;
    nameText.y = position.y - AVATAR_SIZE;
    
    const avatar: Avatar = {
      id,
      username,
      position: { ...position },
      sprite,
      nameText,
      isMoving: false,
    };
    
    return avatar;
  }, []);

  // Função para mover avatar suavemente
  const moveAvatarTo = useCallback((avatar: Avatar, targetPosition: Position) => {
    avatar.targetPosition = { ...targetPosition };
    avatar.isMoving = true;
  }, []);

  // Função para atualizar posição do avatar
  const updateAvatarPosition = useCallback((avatar: Avatar) => {
    if (!avatar.isMoving || !avatar.targetPosition) return;
    
    const dx = avatar.targetPosition.x - avatar.position.x;
    const dy = avatar.targetPosition.y - avatar.position.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance < AVATAR_SPEED) {
      // Chegou ao destino
      avatar.position = { ...avatar.targetPosition };
      avatar.sprite.x = avatar.position.x;
      avatar.sprite.y = avatar.position.y;
      avatar.nameText.x = avatar.position.x;
      avatar.nameText.y = avatar.position.y - AVATAR_SIZE;
      avatar.isMoving = false;
      avatar.targetPosition = undefined;
    } else {
      // Mover em direção ao destino
      const moveX = (dx / distance) * AVATAR_SPEED;
      const moveY = (dy / distance) * AVATAR_SPEED;
      
      avatar.position.x += moveX;
      avatar.position.y += moveY;
      avatar.sprite.x = avatar.position.x;
      avatar.sprite.y = avatar.position.y;
      avatar.nameText.x = avatar.position.x;
      avatar.nameText.y = avatar.position.y - AVATAR_SIZE;
    }
  }, []);

  // Função para adicionar avatar ao jogo
  const addAvatar = useCallback((id: string, username: string, position: Position) => {
    if (!appRef.current) return;
    
    const avatar = createAvatar(id, username, position);
    gameStateRef.current.avatars.set(id, avatar);
    
    appRef.current.stage.addChild(avatar.sprite);
    appRef.current.stage.addChild(avatar.nameText);
    
    // Se for o usuário local, salvar referência
    if (id === currentUser?.id) {
      gameStateRef.current.localAvatar = avatar;
    }
  }, [createAvatar, currentUser?.id]);

  // Função para remover avatar
  const removeAvatar = useCallback((id: string) => {
    if (!appRef.current) return;
    
    const avatar = gameStateRef.current.avatars.get(id);
    if (avatar) {
      appRef.current.stage.removeChild(avatar.sprite);
      appRef.current.stage.removeChild(avatar.nameText);
      gameStateRef.current.avatars.delete(id);
      
      if (gameStateRef.current.localAvatar?.id === id) {
        gameStateRef.current.localAvatar = undefined;
      }
    }
  }, []);

  // Função para lidar com clique no canvas
  const handleCanvasClick = useCallback((event: PIXI.FederatedPointerEvent) => {
    if (!gameStateRef.current.localAvatar) return;
    
    const position = event.global;
    const newPosition = {
      x: Math.max(AVATAR_SIZE / 2, Math.min(ROOM_WIDTH - AVATAR_SIZE / 2, position.x)),
      y: Math.max(AVATAR_SIZE / 2, Math.min(ROOM_HEIGHT - AVATAR_SIZE / 2, position.y)),
    };
    
    // Mover avatar local
    moveAvatarTo(gameStateRef.current.localAvatar, newPosition);
    
    // Enviar movimento para outros usuários
    socketService.emit('moveUser', newPosition);
  }, [currentUser?.id, moveAvatarTo]);

  // Inicializar PIXI
  const initializePixi = useCallback(async () => {
    if (!canvasRef.current || appRef.current) return;
    
    const app = new PIXI.Application({
      view: canvasRef.current,
      width: ROOM_WIDTH,
      height: ROOM_HEIGHT,
      backgroundColor: 0x2C3E50,
      antialias: true,
    });
    
    appRef.current = app;
    
    // Criar fundo da sala
    const background = new PIXI.Graphics();
    background.beginFill(0x34495E);
    background.drawRect(0, 0, ROOM_WIDTH, ROOM_HEIGHT);
    background.endFill();
    
    // Adicionar grid
    background.lineStyle(1, 0x3A4A5C, 0.3);
    for (let i = 0; i <= ROOM_WIDTH; i += 50) {
      background.moveTo(i, 0);
      background.lineTo(i, ROOM_HEIGHT);
    }
    for (let i = 0; i <= ROOM_HEIGHT; i += 50) {
      background.moveTo(0, i);
      background.lineTo(ROOM_WIDTH, i);
    }
    
    app.stage.addChild(background);
    
    // Adicionar evento de clique
    app.stage.interactive = true;
    app.stage.on('pointerdown', handleCanvasClick);
    
    // Loop de animação
    app.ticker.add(() => {
      gameStateRef.current.avatars.forEach(avatar => {
        updateAvatarPosition(avatar);
      });
    });
    
    gameStateRef.current.isInitialized = true;
    setIsInitialized(true);
  }, [handleCanvasClick, updateAvatarPosition]);

  // Limpar PIXI
  const cleanup = useCallback(() => {
    if (appRef.current) {
      appRef.current.destroy(true, true);
      appRef.current = null;
    }
    gameStateRef.current = {
      avatars: new Map(),
      isInitialized: false,
    };
    setIsInitialized(false);
  }, []);

  // Efeito para inicializar o jogo
  useEffect(() => {
    initializePixi();
    return cleanup;
  }, [initializePixi, cleanup]);

  // Efeito para gerenciar usuários conectados
  useEffect(() => {
    if (!isInitialized || !currentUser) return;
    
    // Adicionar usuário atual se não existir
    if (!gameStateRef.current.avatars.has(currentUser.id)) {
      const initialPosition = {
        x: ROOM_WIDTH / 2,
        y: ROOM_HEIGHT / 2,
      };
      addAvatar(currentUser.id, currentUser.name, initialPosition);
    }
    
    // Adicionar outros usuários conectados
    Array.from(roomUsers.values()).forEach(user => {
      if (user.id !== currentUser.id && !gameStateRef.current.avatars.has(user.id)) {
        const randomPosition = {
          x: Math.random() * (ROOM_WIDTH - AVATAR_SIZE) + AVATAR_SIZE / 2,
          y: Math.random() * (ROOM_HEIGHT - AVATAR_SIZE) + AVATAR_SIZE / 2,
        };
        addAvatar(user.id, user.name, randomPosition);
      }
    });
    
    // Remover usuários desconectados
    const connectedUserIds = new Set([currentUser.id, ...Array.from(roomUsers.keys())]);
    gameStateRef.current.avatars.forEach((avatar, id) => {
      if (!connectedUserIds.has(id)) {
        removeAvatar(id);
      }
    });
  }, [isInitialized, currentUser, roomUsers, addAvatar, removeAvatar]);

  // Efeito para eventos do socket
  useEffect(() => {
    const handleUserMoved = (userId: string, position: Position) => {
      const avatar = gameStateRef.current.avatars.get(userId);
      if (avatar && userId !== currentUser?.id) {
        moveAvatarTo(avatar, position);
      }
    };
    
    const handleUserJoined = (user: any) => {
      if (user.id !== currentUser?.id && !gameStateRef.current.avatars.has(user.id)) {
        const randomPosition = {
          x: Math.random() * (ROOM_WIDTH - AVATAR_SIZE) + AVATAR_SIZE / 2,
          y: Math.random() * (ROOM_HEIGHT - AVATAR_SIZE) + AVATAR_SIZE / 2,
        };
        addAvatar(user.id, user.name, randomPosition);
      }
    };
    
    const handleUserLeft = (userId: string) => {
      removeAvatar(userId);
    };
    
    socketService.on('userMoved', handleUserMoved);
    socketService.on('userJoined', handleUserJoined);
    socketService.on('userLeft', handleUserLeft);
    
    return () => {
      socketService.off('userMoved', handleUserMoved);
      socketService.off('userJoined', handleUserJoined);
      socketService.off('userLeft', handleUserLeft);
    };
  }, [currentUser?.id, addAvatar, removeAvatar, moveAvatarTo]);

  return {
    isInitialized,
    avatars: gameStateRef.current.avatars,
    localAvatar: gameStateRef.current.localAvatar,
  };
};