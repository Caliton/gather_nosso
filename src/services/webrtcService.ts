import { Position, GAME_CONFIG } from '../types';
import { useAppStore } from '../store/useAppStore';

export class WebRTCService {
  private localStream: MediaStream | null = null;
  private screenStream: MediaStream | null = null;
  private peerConnections: Map<string, RTCPeerConnection> = new Map();
  private audioContext: AudioContext | null = null;
  private gainNodes: Map<string, GainNode> = new Map();

  // Configuração dos servidores STUN/TURN
  private rtcConfiguration: RTCConfiguration = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ]
  };

  async initializeAudio(): Promise<void> {
    try {
      // Solicitar acesso ao microfone
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        },
        video: false
      });

      // Inicializar contexto de áudio para áudio espacial
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      console.log('Áudio inicializado com sucesso');
    } catch (error) {
      console.error('Erro ao inicializar áudio:', error);
      throw error;
    }
  }

  async startScreenShare(): Promise<MediaStream> {
    try {
      this.screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 30 }
        },
        audio: true
      });

      // Detectar quando o usuário para o compartilhamento
      this.screenStream.getVideoTracks()[0].addEventListener('ended', () => {
        this.stopScreenShare();
      });

      console.log('Compartilhamento de tela iniciado');
      return this.screenStream;
    } catch (error) {
      console.error('Erro ao iniciar compartilhamento de tela:', error);
      throw error;
    }
  }

  stopScreenShare(): void {
    if (this.screenStream) {
      this.screenStream.getTracks().forEach(track => track.stop());
      this.screenStream = null;
      
      const store = useAppStore.getState();
      store.toggleScreenShare();
      
      console.log('Compartilhamento de tela parado');
    }
  }

  // Calcular volume baseado na distância entre avatares
  calculateSpatialVolume(userPosition: Position, targetPosition: Position): number {
    const distance = Math.sqrt(
      Math.pow(userPosition.x - targetPosition.x, 2) + 
      Math.pow(userPosition.y - targetPosition.y, 2)
    );

    if (distance > GAME_CONFIG.audioRange) {
      return 0; // Fora do alcance
    }

    // Volume decresce linearmente com a distância
    const volume = Math.max(0, 1 - (distance / GAME_CONFIG.audioRange));
    return volume;
  }

  // Atualizar volumes espaciais para todos os usuários
  updateSpatialAudio(): void {
    const store = useAppStore.getState();
    const { currentUser, roomUsers } = store;

    if (!currentUser || !this.audioContext) return;

    roomUsers.forEach((user, userId) => {
      if (userId === currentUser.id) return; // Não processar o próprio usuário

      const volume = this.calculateSpatialVolume(currentUser.position, user.position);
      const gainNode = this.gainNodes.get(userId);
      
      if (gainNode) {
        gainNode.gain.setValueAtTime(volume, this.audioContext!.currentTime);
      }
    });
  }

  // Criar conexão peer-to-peer com outro usuário
  async createPeerConnection(userId: string): Promise<RTCPeerConnection> {
    const peerConnection = new RTCPeerConnection(this.rtcConfiguration);
    this.peerConnections.set(userId, peerConnection);

    // Adicionar stream local se disponível
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        peerConnection.addTrack(track, this.localStream!);
      });
    }

    // Configurar eventos da conexão
    peerConnection.ontrack = (event) => {
      console.log('Stream remoto recebido de:', userId);
      this.handleRemoteStream(userId, event.streams[0]);
    };

    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        // Enviar candidate via Socket.io
        console.log('ICE candidate gerado para:', userId);
      }
    };

    peerConnection.onconnectionstatechange = () => {
      console.log('Estado da conexão com', userId, ':', peerConnection.connectionState);
    };

    return peerConnection;
  }

  // Processar stream remoto e configurar áudio espacial
  private handleRemoteStream(userId: string, stream: MediaStream): void {
    if (!this.audioContext) return;

    const audioTracks = stream.getAudioTracks();
    if (audioTracks.length > 0) {
      // Criar nó de áudio para controle de volume espacial
      const source = this.audioContext.createMediaStreamSource(stream);
      const gainNode = this.audioContext.createGain();
      
      source.connect(gainNode);
      gainNode.connect(this.audioContext.destination);
      
      this.gainNodes.set(userId, gainNode);
      
      // Atualizar volume inicial
      this.updateSpatialAudio();
    }
  }

  // Alternar mute/unmute do microfone
  toggleMicrophone(): boolean {
    if (!this.localStream) return false;

    const audioTrack = this.localStream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      return audioTrack.enabled;
    }
    return false;
  }

  // Limpar conexões
  cleanup(): void {
    // Parar streams
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }

    if (this.screenStream) {
      this.screenStream.getTracks().forEach(track => track.stop());
      this.screenStream = null;
    }

    // Fechar conexões peer
    this.peerConnections.forEach(pc => pc.close());
    this.peerConnections.clear();

    // Limpar nós de áudio
    this.gainNodes.clear();

    // Fechar contexto de áudio
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }

  // Verificar suporte do navegador
  static checkBrowserSupport(): boolean {
    return !!(navigator.mediaDevices && 
             navigator.mediaDevices.getUserMedia && 
             navigator.mediaDevices.getDisplayMedia &&
             window.RTCPeerConnection);
  }

  getLocalStream(): MediaStream | null {
    return this.localStream;
  }

  getScreenStream(): MediaStream | null {
    return this.screenStream;
  }
}

// Singleton instance
export const webrtcService = new WebRTCService();