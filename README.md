# 🎮 Gather Virtual Room

Uma aplicação web inspirada no Gather.Town que oferece uma sala virtual única onde usuários interagem em tempo real através de avatares 2D, chat de texto, áudio espacial e compartilhamento de tela.

## ✨ Funcionalidades

- 🚶‍♂️ **Movimentação de Avatares**: Controle com WASD ou setas do teclado
- 💬 **Chat Público**: Comunicação de texto em tempo real
- 🎤 **Áudio Espacial**: Comunicação por voz baseada na proximidade
- 🖥️ **Compartilhamento de Tela**: Múltiplos streams simultâneos (até 10)
- 🎨 **Interface Moderna**: Design responsivo com Tailwind CSS
- ⚡ **Tempo Real**: Comunicação via Socket.io
- 🎯 **Detecção de Colisão**: Sistema de obstáculos no mapa

## 🛠️ Tecnologias Utilizadas

### Frontend
- **React 18** + **TypeScript**
- **Vite** (build tool)
- **Pixi.js** (renderização 2D)
- **Socket.io Client** (comunicação em tempo real)
- **WebRTC** (áudio espacial e compartilhamento de tela)
- **Zustand** (gerenciamento de estado)
- **Tailwind CSS** (estilização)
- **Lucide React** (ícones)

### Backend
- **Node.js** + **Express**
- **Socket.io** (WebSocket)
- **CORS** (Cross-Origin Resource Sharing)

## 🚀 Instalação e Execução

### Pré-requisitos
- Node.js 16+ instalado
- Navegador moderno com suporte a WebRTC

### 1. Clone o repositório
```bash
git clone <url-do-repositorio>
cd gather_nosso
```

### 2. Instale as dependências do frontend
```bash
npm install
```

### 3. Instale as dependências do servidor
```bash
cd server
npm install
cd ..
```

### 4. Configure as variáveis de ambiente
```bash
cp .env.example .env
```

### 5. Execute o servidor
```bash
# Em um terminal
cd server
npm run dev
```

### 6. Execute o frontend
```bash
# Em outro terminal (na raiz do projeto)
npm run dev
```

### 7. Acesse a aplicação
Abra seu navegador e acesse: `http://localhost:5173`

## 📋 Scripts Disponíveis

### Frontend
- `npm run dev` - Inicia o servidor de desenvolvimento
- `npm run build` - Gera build de produção
- `npm run preview` - Visualiza o build de produção
- `npm run check` - Verifica tipos TypeScript
- `npm run lint` - Executa linting

### Servidor
- `npm run dev` - Inicia servidor com nodemon
- `npm start` - Inicia servidor em produção

## 🎮 Como Usar

1. **Entrada na Sala**: Digite seu nome e clique em "Entrar na Sala"
2. **Movimentação**: Use as teclas WASD ou setas para mover seu avatar
3. **Chat**: Clique no ícone de chat para abrir o painel de mensagens
4. **Áudio**: Ative o microfone no painel de áudio (canto superior esquerdo)
5. **Compartilhamento**: Use o botão de compartilhamento de tela para transmitir
6. **Interação**: Aproxime-se de outros usuários para conversar por áudio

## 🏗️ Arquitetura

```
├── src/
│   ├── components/          # Componentes React reutilizáveis
│   │   ├── AudioPanel.tsx   # Controles de áudio espacial
│   │   ├── ChatPanel.tsx    # Interface de chat
│   │   └── ScreenSharePanel.tsx # Compartilhamento de tela
│   ├── hooks/               # Hooks personalizados
│   │   └── usePixiGame.ts   # Hook para Pixi.js
│   ├── pages/               # Páginas da aplicação
│   │   ├── EntryPage.tsx    # Página de entrada
│   │   └── VirtualRoom.tsx  # Sala virtual principal
│   ├── services/            # Serviços de comunicação
│   │   ├── socketService.ts # Cliente Socket.io
│   │   └── webrtcService.ts # Gerenciamento WebRTC
│   ├── store/               # Gerenciamento de estado
│   │   └── useAppStore.ts   # Store Zustand
│   └── types/               # Definições TypeScript
│       └── index.ts         # Tipos da aplicação
└── server/                  # Servidor Node.js
    ├── index.js            # Servidor Socket.io
    └── package.json        # Dependências do servidor
```

## 🔧 Configuração

### Variáveis de Ambiente
- `VITE_SERVER_URL`: URL do servidor Socket.io (padrão: http://localhost:3001)
- `VITE_MAX_USERS`: Máximo de usuários na sala (padrão: 100)
- `VITE_MAX_SCREEN_SHARES`: Máximo de compartilhamentos simultâneos (padrão: 10)
- `VITE_AUDIO_RANGE`: Alcance do áudio espacial em pixels (padrão: 150)

### Configurações do Jogo
As configurações podem ser ajustadas em `src/types/index.ts`:
- Tamanho da sala virtual
- Tamanho dos avatares
- Posições dos obstáculos
- Alcance do áudio espacial

## 🌐 Deploy

### Frontend (Vercel/Netlify)
1. Faça build do projeto: `npm run build`
2. Configure as variáveis de ambiente
3. Deploy da pasta `dist/`

### Servidor (Railway/Heroku)
1. Configure as variáveis de ambiente
2. Deploy da pasta `server/`
3. Configure a porta corretamente

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📝 Licença

Este projeto está sob a licença MIT. Veja o arquivo `LICENSE` para mais detalhes.

## 🐛 Problemas Conhecidos

- O áudio espacial requer permissão do navegador
- Compartilhamento de tela pode não funcionar em alguns navegadores
- Performance pode ser afetada com muitos usuários simultâneos

## 🔮 Próximas Funcionalidades

- [ ] Salas múltiplas
- [ ] Personalização de avatares
- [ ] Sistema de moderação
- [ ] Gravação de sessões
- [ ] Integração com APIs externas
- [ ] Modo mobile otimizado

## 📞 Suporte

Se você encontrar algum problema ou tiver dúvidas, abra uma issue no repositório.

---

**Desenvolvido com ❤️ para criar experiências virtuais incríveis!**
