const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const app = express();
const server = http.createServer(app);

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 1000, // máximo 1000 requests por IP por janela
  message: 'Muitas requisições deste IP, tente novamente em 15 minutos.',
  standardHeaders: true,
  legacyHeaders: false
});

app.use(limiter);

// Configurar CORS
app.use(cors({
  origin: ["http://localhost:5173", "http://localhost:3000"],
  credentials: true
}));

const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:5173", "http://localhost:3000"],
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Estado da sala em memória
const roomState = {
  users: new Map(),
  messages: [],
  metrics: {
    totalConnections: 0,
    totalMessages: 0,
    totalMovements: 0,
    startTime: Date.now()
  }
};

// Configurações
const MAX_MESSAGES = 100;
const MAX_USERS = 100;
const RATE_LIMITS = {
  MESSAGE: { max: 10, window: 60000 }, // 10 mensagens por minuto
  MOVEMENT: { max: 100, window: 10000 }, // 100 movimentos por 10 segundos
  AUDIO_TOGGLE: { max: 20, window: 60000 }, // 20 toggles de áudio por minuto
  SCREEN_SHARE: { max: 5, window: 60000 } // 5 toggles de compartilhamento por minuto
};

// Rate limiting por usuário
const userRateLimits = new Map();

// Função para verificar rate limit
function checkRateLimit(socketId, action) {
  const now = Date.now();
  const userLimits = userRateLimits.get(socketId) || {};
  const limit = RATE_LIMITS[action];
  
  if (!limit) return true;
  
  const actionData = userLimits[action] || { count: 0, resetTime: now + limit.window };
  
  if (now > actionData.resetTime) {
    actionData.count = 0;
    actionData.resetTime = now + limit.window;
  }
  
  if (actionData.count >= limit.max) {
    return false;
  }
  
  actionData.count++;
  userLimits[action] = actionData;
  userRateLimits.set(socketId, userLimits);
  
  return true;
}

// Função para limpar rate limits de usuários desconectados
function cleanupRateLimits() {
  const now = Date.now();
  for (const [socketId, limits] of userRateLimits.entries()) {
    if (!roomState.users.has(socketId)) {
      userRateLimits.delete(socketId);
    }
  }
}

// Limpeza periódica
setInterval(cleanupRateLimits, 5 * 60 * 1000); // A cada 5 minutos

// Função para gerar cor aleatória
function generateRandomColor() {
  const colors = [
    '#ef4444', '#f97316', '#eab308', '#22c55e', 
    '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899',
    '#f59e0b', '#10b981', '#6366f1', '#d946ef'
  ];
  return colors[Math.floor(Math.random() * colors.length)];
}

// Função para log estruturado
function logEvent(level, event, data = {}) {
  const timestamp = new Date().toISOString();
  const logData = {
    timestamp,
    level,
    event,
    ...data,
    metrics: {
      activeUsers: roomState.users.size,
      totalMessages: roomState.metrics.totalMessages,
      uptime: Date.now() - roomState.metrics.startTime
    }
  };
  
  console.log(`[${timestamp}] ${level.toUpperCase()}: ${event}`, 
    Object.keys(data).length > 0 ? JSON.stringify(data) : '');
}

// Middleware de autenticação básica
function authenticateUser(socket, next) {
  const userName = socket.handshake.auth?.userName;
  
  if (!userName || typeof userName !== 'string' || userName.trim().length === 0) {
    logEvent('warn', 'AUTH_FAILED', { socketId: socket.id, reason: 'Nome inválido' });
    return next(new Error('Nome de usuário é obrigatório'));
  }
  
  if (userName.trim().length > 50) {
    logEvent('warn', 'AUTH_FAILED', { socketId: socket.id, reason: 'Nome muito longo' });
    return next(new Error('Nome de usuário muito longo'));
  }
  
  // Verificar se o nome já está em uso
  const existingUser = Array.from(roomState.users.values())
    .find(user => user.name.toLowerCase() === userName.trim().toLowerCase());
  
  if (existingUser) {
    logEvent('warn', 'AUTH_FAILED', { socketId: socket.id, reason: 'Nome em uso', userName });
    return next(new Error('Nome de usuário já está em uso'));
  }
  
  socket.userName = userName.trim();
  next();
}

// Batching de eventos para otimização
const eventBatch = {
  movements: new Map(),
  batchTimer: null
};

function batchMovements() {
  if (eventBatch.movements.size > 0) {
    const movements = Array.from(eventBatch.movements.entries());
    eventBatch.movements.clear();
    
    // Enviar todos os movimentos em lote
    movements.forEach(([userId, position]) => {
      io.emit('userMoved', userId, position);
    });
    
    logEvent('debug', 'BATCH_MOVEMENTS_SENT', { count: movements.length });
  }
}

function scheduleBatchMovements() {
  if (!eventBatch.batchTimer) {
    eventBatch.batchTimer = setTimeout(() => {
      batchMovements();
      eventBatch.batchTimer = null;
    }, 50); // Batch a cada 50ms
  }
}

// Função para broadcast do estado da sala
function broadcastRoomState() {
  const users = Array.from(roomState.users.values());
  io.emit('roomState', {
    users,
    messages: roomState.messages
  });
}

// Middleware de autenticação (comentado por enquanto para manter compatibilidade)
// io.use(authenticateUser);

// Heartbeat/Ping-Pong
setInterval(() => {
  io.emit('ping');
}, 25000);

io.on('connection', (socket) => {
  roomState.metrics.totalConnections++;
  logEvent('info', 'USER_CONNECTED', { socketId: socket.id });

  // Responder ao pong do cliente
  socket.on('pong', () => {
    logEvent('debug', 'PONG_RECEIVED', { socketId: socket.id });
  });

  // Usuário entra na sala
  socket.on('joinRoom', (userName) => {
    if (!userName || typeof userName !== 'string' || userName.trim().length === 0) {
      logEvent('warn', 'JOIN_ROOM_FAILED', { socketId: socket.id, reason: 'Nome inválido' });
      socket.emit('error', 'Nome de usuário é obrigatório');
      return;
    }

    if (userName.trim().length > 50) {
      logEvent('warn', 'JOIN_ROOM_FAILED', { socketId: socket.id, reason: 'Nome muito longo' });
      socket.emit('error', 'Nome de usuário muito longo');
      return;
    }

    if (roomState.users.size >= MAX_USERS) {
      logEvent('warn', 'JOIN_ROOM_FAILED', { socketId: socket.id, reason: 'Sala lotada' });
      socket.emit('error', 'Sala lotada');
      return;
    }

    // Verificar se o nome já está em uso
    const existingUser = Array.from(roomState.users.values())
      .find(user => user.name.toLowerCase() === userName.trim().toLowerCase());
    
    if (existingUser) {
      logEvent('warn', 'JOIN_ROOM_FAILED', { socketId: socket.id, reason: 'Nome em uso', userName });
      socket.emit('error', 'Nome de usuário já está em uso');
      return;
    }

    const user = {
      id: socket.id,
      name: userName.trim(),
      position: { x: 100 + Math.random() * 200, y: 100 + Math.random() * 200 },
      color: generateRandomColor(),
      isAudioEnabled: false,
      isScreenSharing: false,
      joinedAt: Date.now()
    };

    roomState.users.set(socket.id, user);
    
    // Notificar outros usuários
    socket.broadcast.emit('userJoined', user);
    
    // Enviar estado atual para o novo usuário
    socket.emit('roomState', {
      users: Array.from(roomState.users.values()),
      messages: roomState.messages
    });

    logEvent('info', 'USER_JOINED_ROOM', { socketId: socket.id, userName: user.name, totalUsers: roomState.users.size });
  });

  // Usuário se move
  socket.on('moveUser', (position) => {
    if (!checkRateLimit(socket.id, 'MOVEMENT')) {
      logEvent('warn', 'RATE_LIMIT_EXCEEDED', { socketId: socket.id, action: 'MOVEMENT' });
      return;
    }

    const user = roomState.users.get(socket.id);
    if (user && position && typeof position.x === 'number' && typeof position.y === 'number') {
      // Validar posição dentro dos limites
      const clampedPosition = {
        x: Math.max(0, Math.min(1200, position.x)),
        y: Math.max(0, Math.min(800, position.y))
      };
      
      user.position = clampedPosition;
      roomState.metrics.totalMovements++;
      
      // Usar batching para movimentos
      eventBatch.movements.set(socket.id, clampedPosition);
      scheduleBatchMovements();
      
      logEvent('debug', 'USER_MOVED', { socketId: socket.id, position: clampedPosition });
    }
  });

  // Mensagem de chat
  socket.on('sendMessage', (messageText) => {
    if (!checkRateLimit(socket.id, 'MESSAGE')) {
      logEvent('warn', 'RATE_LIMIT_EXCEEDED', { socketId: socket.id, action: 'MESSAGE' });
      socket.emit('error', 'Muitas mensagens enviadas. Aguarde um momento.');
      return;
    }

    const user = roomState.users.get(socket.id);
    if (user && messageText && typeof messageText === 'string' && messageText.trim()) {
      const trimmedMessage = messageText.trim();
      
      if (trimmedMessage.length > 500) {
        logEvent('warn', 'MESSAGE_TOO_LONG', { socketId: socket.id, length: trimmedMessage.length });
        socket.emit('error', 'Mensagem muito longa');
        return;
      }

      const message = {
        id: `${Date.now()}-${socket.id}`,
        userId: socket.id,
        userName: user.name,
        message: trimmedMessage,
        timestamp: Date.now()
      };

      roomState.messages.push(message);
      roomState.metrics.totalMessages++;
      
      // Manter apenas as últimas mensagens
      if (roomState.messages.length > MAX_MESSAGES) {
        roomState.messages = roomState.messages.slice(-MAX_MESSAGES);
      }

      io.emit('chatMessage', message);
      logEvent('info', 'MESSAGE_SENT', { 
        socketId: socket.id, 
        userName: user.name, 
        messageLength: trimmedMessage.length 
      });
    }
  });

  // Alternar áudio
  socket.on('toggleAudio', (isEnabled) => {
    if (!checkRateLimit(socket.id, 'AUDIO_TOGGLE')) {
      logEvent('warn', 'RATE_LIMIT_EXCEEDED', { socketId: socket.id, action: 'AUDIO_TOGGLE' });
      return;
    }

    const user = roomState.users.get(socket.id);
    if (user && typeof isEnabled === 'boolean') {
      user.isAudioEnabled = isEnabled;
      socket.broadcast.emit('userAudioToggled', socket.id, isEnabled);
      logEvent('info', 'AUDIO_TOGGLED', { 
        socketId: socket.id, 
        userName: user.name, 
        isEnabled 
      });
    }
  });

  // Iniciar compartilhamento de tela
  socket.on('startScreenShare', () => {
    if (!checkRateLimit(socket.id, 'SCREEN_SHARE')) {
      logEvent('warn', 'RATE_LIMIT_EXCEEDED', { socketId: socket.id, action: 'SCREEN_SHARE' });
      return;
    }

    const user = roomState.users.get(socket.id);
    if (user) {
      // Verificar limite de compartilhamentos simultâneos
      const activeScreenShares = Array.from(roomState.users.values())
        .filter(u => u.isScreenSharing).length;
      
      if (activeScreenShares >= 10) {
        logEvent('warn', 'SCREEN_SHARE_LIMIT_REACHED', { socketId: socket.id });
        socket.emit('error', 'Limite de compartilhamentos simultâneos atingido');
        return;
      }

      user.isScreenSharing = true;
      socket.broadcast.emit('screenShareStarted', socket.id);
      logEvent('info', 'SCREEN_SHARE_STARTED', { 
        socketId: socket.id, 
        userName: user.name,
        totalShares: activeScreenShares + 1
      });
    }
  });

  // Parar compartilhamento de tela
  socket.on('stopScreenShare', () => {
    if (!checkRateLimit(socket.id, 'SCREEN_SHARE')) {
      logEvent('warn', 'RATE_LIMIT_EXCEEDED', { socketId: socket.id, action: 'SCREEN_SHARE' });
      return;
    }

    const user = roomState.users.get(socket.id);
    if (user) {
      user.isScreenSharing = false;
      socket.broadcast.emit('screenShareStopped', socket.id);
      logEvent('info', 'SCREEN_SHARE_STOPPED', { 
        socketId: socket.id, 
        userName: user.name 
      });
    }
  });

  // Usuário desconecta
  socket.on('disconnect', (reason) => {
    const user = roomState.users.get(socket.id);
    if (user) {
      roomState.users.delete(socket.id);
      userRateLimits.delete(socket.id);
      
      // Limpar movimento pendente
      eventBatch.movements.delete(socket.id);
      
      socket.broadcast.emit('userLeft', socket.id);
      logEvent('info', 'USER_DISCONNECTED', { 
        socketId: socket.id, 
        userName: user.name, 
        reason,
        sessionDuration: Date.now() - user.joinedAt,
        totalUsers: roomState.users.size
      });
    } else {
      logEvent('debug', 'UNKNOWN_USER_DISCONNECTED', { socketId: socket.id, reason });
    }
  });

  // Handler para erros de socket
  socket.on('error', (error) => {
    logEvent('error', 'SOCKET_ERROR', { socketId: socket.id, error: error.message });
  });
});

// Rota de status detalhada
app.get('/status', (req, res) => {
  const uptime = Date.now() - roomState.metrics.startTime;
  const activeScreenShares = Array.from(roomState.users.values())
    .filter(user => user.isScreenSharing).length;
  
  res.json({
    status: 'online',
    timestamp: new Date().toISOString(),
    uptime: {
      ms: uptime,
      human: Math.floor(uptime / 1000) + 's'
    },
    users: {
      active: roomState.users.size,
      max: MAX_USERS,
      list: Array.from(roomState.users.values()).map(user => ({
        id: user.id,
        name: user.name,
        isAudioEnabled: user.isAudioEnabled,
        isScreenSharing: user.isScreenSharing,
        joinedAt: user.joinedAt
      }))
    },
    messages: {
      count: roomState.messages.length,
      max: MAX_MESSAGES,
      total: roomState.metrics.totalMessages
    },
    metrics: {
      totalConnections: roomState.metrics.totalConnections,
      totalMessages: roomState.metrics.totalMessages,
      totalMovements: roomState.metrics.totalMovements,
      activeScreenShares,
      rateLimitedUsers: userRateLimits.size
    },
    performance: {
      memoryUsage: process.memoryUsage(),
      cpuUsage: process.cpuUsage()
    }
  });
});

// Rota de métricas para monitoramento
app.get('/metrics', (req, res) => {
  const uptime = Date.now() - roomState.metrics.startTime;
  
  res.set('Content-Type', 'text/plain');
  res.send(`
# HELP gather_users_active Number of active users
# TYPE gather_users_active gauge
gather_users_active ${roomState.users.size}

# HELP gather_messages_total Total number of messages sent
# TYPE gather_messages_total counter
gather_messages_total ${roomState.metrics.totalMessages}

# HELP gather_movements_total Total number of user movements
# TYPE gather_movements_total counter
gather_movements_total ${roomState.metrics.totalMovements}

# HELP gather_connections_total Total number of connections
# TYPE gather_connections_total counter
gather_connections_total ${roomState.metrics.totalConnections}

# HELP gather_uptime_seconds Server uptime in seconds
# TYPE gather_uptime_seconds gauge
gather_uptime_seconds ${Math.floor(uptime / 1000)}
  `);
});

// Rota de saúde
app.get('/health', (req, res) => {
  const isHealthy = roomState.users.size < MAX_USERS && 
                   process.memoryUsage().heapUsed < 500 * 1024 * 1024; // 500MB
  
  res.status(isHealthy ? 200 : 503).json({ 
    status: isHealthy ? 'healthy' : 'unhealthy',
    timestamp: new Date().toISOString(),
    checks: {
      users: roomState.users.size < MAX_USERS,
      memory: process.memoryUsage().heapUsed < 500 * 1024 * 1024
    }
  });
});

// Rota para limpar dados (apenas em desenvolvimento)
if (process.env.NODE_ENV === 'development') {
  app.post('/dev/clear', (req, res) => {
    roomState.users.clear();
    roomState.messages.length = 0;
    userRateLimits.clear();
    eventBatch.movements.clear();
    
    logEvent('warn', 'DEV_DATA_CLEARED', {});
    res.json({ message: 'Dados limpos com sucesso' });
  });
}

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`🚀 Servidor Socket.io rodando na porta ${PORT}`);
  console.log(`📊 Status: http://localhost:${PORT}/status`);
  console.log(`💬 Sala virtual pronta para conexões!`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('Encerrando servidor...');
  server.close(() => {
    console.log('Servidor encerrado.');
    process.exit(0);
  });
});