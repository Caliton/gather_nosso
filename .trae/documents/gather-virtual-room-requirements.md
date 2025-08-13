# Documento de Requisitos do Produto - Sala Virtual Gather

## 1. Visão Geral do Produto
Aplicação web inspirada no Gather.Town que oferece uma sala virtual única onde usuários interagem em tempo real através de avatares 2D, chat de texto, áudio espacial e compartilhamento de tela.

O produto resolve a necessidade de interação social virtual simples e acessível, permitindo que pessoas se conectem em um ambiente digital intuitivo sem complexidade de cadastros ou configurações avançadas.

## 2. Funcionalidades Principais

### 2.1 Papéis de Usuário
| Papel | Método de Registro | Permissões Principais |
|-------|-------------------|----------------------|
| Usuário Padrão | Inserção de nome de exibição | Pode mover avatar, usar chat, áudio espacial e compartilhar tela |

### 2.2 Módulo de Funcionalidades
Nossos requisitos da sala virtual consistem nas seguintes páginas principais:
1. **Página de Entrada**: campo de nome de exibição, botão de entrada na sala.
2. **Sala Virtual Principal**: mapa 2D interativo, movimentação de avatares, sistema de colisão.
3. **Interface de Chat**: chat de texto público, histórico de mensagens.
4. **Painel de Áudio**: controles de áudio espacial, indicadores de proximidade.
5. **Painel de Compartilhamento**: múltiplos visores de tela, controles de compartilhamento.

### 2.3 Detalhes das Páginas
| Nome da Página | Nome do Módulo | Descrição da Funcionalidade |
|----------------|----------------|-----------------------------|
| Página de Entrada | Campo de Nome | Validar e armazenar nome de exibição do usuário |
| Página de Entrada | Botão de Entrada | Conectar usuário à sala virtual principal |
| Sala Virtual Principal | Renderização do Mapa | Exibir ambiente 2D estático com obstáculos predefinidos |
| Sala Virtual Principal | Sistema de Avatares | Mostrar avatares de todos os usuários conectados com nomes |
| Sala Virtual Principal | Controle de Movimento | Permitir movimentação com WASD/setas, detectar colisões |
| Interface de Chat | Chat Público | Enviar e receber mensagens de texto visíveis para todos |
| Interface de Chat | Histórico de Mensagens | Exibir mensagens anteriores durante a sessão |
| Painel de Áudio | Áudio Espacial | Transmitir/receber áudio baseado na proximidade dos avatares |
| Painel de Áudio | Indicadores de Proximidade | Mostrar quais usuários estão no alcance de áudio |
| Painel de Compartilhamento | Controles de Tela | Iniciar/parar compartilhamento da própria tela |
| Painel de Compartilhamento | Visores Múltiplos | Exibir até 10 streams de tela simultâneos de outros usuários |

## 3. Processo Principal
O usuário acessa a aplicação, insere seu nome de exibição e entra automaticamente na sala virtual única. Na sala, pode mover seu avatar livremente pelo mapa, interagir via chat de texto com todos os usuários, comunicar-se por áudio apenas com usuários próximos, e compartilhar sua tela enquanto visualiza compartilhamentos de outros usuários.

```mermaid
graph TD
    A[Página de Entrada] --> B[Sala Virtual Principal]
    B --> C[Interface de Chat]
    B --> D[Painel de Áudio]
    B --> E[Painel de Compartilhamento]
    C --> B
    D --> B
    E --> B
```

## 4. Design da Interface do Usuário
### 4.1 Estilo de Design
- **Cores primárias**: #2563eb (azul), #10b981 (verde)
- **Cores secundárias**: #6b7280 (cinza), #f3f4f6 (cinza claro)
- **Estilo de botões**: Arredondados com sombra sutil
- **Fonte**: Inter, tamanhos 14px (corpo), 16px (botões), 18px (títulos)
- **Layout**: Design baseado em cards com navegação lateral fixa
- **Ícones**: Estilo outline minimalista, emojis para avatares

### 4.2 Visão Geral do Design das Páginas
| Nome da Página | Nome do Módulo | Elementos da UI |
|----------------|----------------|----------------|
| Página de Entrada | Campo de Nome | Input centralizado com placeholder "Digite seu nome", botão azul "Entrar na Sala" |
| Sala Virtual Principal | Renderização do Mapa | Canvas fullscreen com fundo #f8fafc, obstáculos em #374151, grid sutil |
| Sala Virtual Principal | Sistema de Avatares | Círculos coloridos (32px) com nomes em fonte 12px, cores únicas por usuário |
| Interface de Chat | Chat Público | Painel lateral direito (300px), mensagens em cards brancos, input inferior |
| Painel de Áudio | Controles de Áudio | Botão mute/unmute circular, indicador de volume em verde |
| Painel de Compartilhamento | Visores de Tela | Grid responsivo de vídeos (max 4 colunas), controles overlay |

### 4.3 Responsividade
Aplicação desktop-first com adaptação para tablets. Otimizada para interação via mouse e teclado, com suporte básico a touch para dispositivos móveis maiores.
