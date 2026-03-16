import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { LivekitService } from '../services/livekit.service';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

declare var webkitSpeechRecognition: any;
declare var SpeechRecognition: any;

export interface TranscriptEntry {
  speaker: string;
  text: string;
  timestamp: Date;
  isFinal: boolean;
}

export interface Participant {
  name: string;
  micOn: boolean;
}

@Component({
  selector: 'app-meeting-room',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './meeting-room.component.html',
  styleUrls: ['./meeting-room.component.css']
})
export class MeetingRoomComponent implements OnInit, OnDestroy {

  name = '';
  room = '';

  message = '';
  messages: string[] = [];
  unreadCount = 0;

  // UI State
  isChatOpen = false;
  isMicOn = true;
  isCameraOn = true;
  isScreenSharing = false;
  isHandRaised = false;
  showAvatarTile = true;
  inviteCopied = false;

  // Recording State
  isRecording = false;
  private mediaRecorder: any = null;
  private recordedChunks: any[] = [];

  // Call timer & clock
  callTimer = '00:00';
  currentTime = '';
  get participantCount(): number {
    if (this.livekit.room.state === 'connected') {
        return this.livekit.room.numParticipants + 1; // remote + local
    }
    return this.dummyParticipants.length + 1;
  }

  private timerSeconds = 0;
  private timerInterval: any = null;
  private clockInterval: any = null;

  // Dummy participant tiles (replaced by LiveKit when video arrives)
  dummyParticipants: Participant[] = [

  ];

  // Transcript / Caption
  isTranscriptOpen = false;
  isCaptionOn = false;
  transcripts: TranscriptEntry[] = [];
  liveCaption = '';
  interimCaption = '';

  private recognition: any = null;

  constructor(
    private route: ActivatedRoute,
    private http: HttpClient,
    private router: Router,
    public livekit: LivekitService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    this.startClock();

    this.route.queryParams.subscribe(params => {
      this.name = params['name'] || '';
      this.room = params['room'] || '';
      const token = params['token'];
      if (token) {
        this.joinWithToken(token);
      } else {
        this.router.navigate(['/']);
      }
    });
  }

  ngOnDestroy(): void {
    this.stopSpeechRecognition();
    this.stopCallTimer();
    this.stopClock();
  }

  // ── Clock ──────────────────────────────────────────────────────────────

  private startClock() {
    const tick = () => {
      const now = new Date();
      this.currentTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };
    tick();
    this.clockInterval = setInterval(tick, 10000);
  }

  private stopClock() {
    if (this.clockInterval) { clearInterval(this.clockInterval); this.clockInterval = null; }
  }

  // ── Call Timer ─────────────────────────────────────────────────────────

  private startCallTimer() {
    this.timerSeconds = 0;
    this.timerInterval = setInterval(() => {
      this.timerSeconds++;
      const m = Math.floor(this.timerSeconds / 60).toString().padStart(2, '0');
      const s = (this.timerSeconds % 60).toString().padStart(2, '0');
      this.callTimer = `${m}:${s}`;
      this.cdr.detectChanges();
    }, 1000);
  }

  private stopCallTimer() {
    if (this.timerInterval) { clearInterval(this.timerInterval); this.timerInterval = null; }
  }

  // ── Room Join ──────────────────────────────────────────────────────────

  async joinWithToken(token: string) {
    try {
      await this.livekit.join(token);
      this.startCallTimer();

      this.livekit.room.on('dataReceived', (payload: any, participant: any) => {
        const msg = new TextDecoder().decode(payload);
        
        try {
          if (msg.startsWith('{"type":"HAND_RAISE"')) {
            const data = JSON.parse(msg);
            if (participant && participant.sid) {
              this.livekit.setRemoteHandRaise(participant.sid, data.isRaised);
            }
            return;
          }
        } catch(e) {}

        const sender = participant?.identity ?? 'Unknown';
        this.messages.push(`${sender}: ${msg}`);
        if (!this.isChatOpen) { this.unreadCount++; }
        this.cdr.detectChanges();
      });
    } catch (err) {
      console.error('Error joining livekit room:', err);
      this.router.navigate(['/']);
    }
  }

  // ── Chat ───────────────────────────────────────────────────────────────

  send() {
    if (!this.message.trim()) return;
    this.livekit.sendMessage(this.message);
    this.messages.push(`Me: ${this.message}`);
    this.message = '';
  }

  toggleChat() {
    this.isChatOpen = !this.isChatOpen;
    if (this.isChatOpen) {
      this.isTranscriptOpen = false;
      this.unreadCount = 0;
    }
  }

  toggleTranscript() {
    this.isTranscriptOpen = !this.isTranscriptOpen;
    if (this.isTranscriptOpen) { this.isChatOpen = false; }
  }

  // ── Controls ───────────────────────────────────────────────────────────

  shareScreen() {
    this.livekit.shareScreen();
    this.isScreenSharing = !this.isScreenSharing;
  }

  toggleMic() {
    this.livekit.toggleMic();
    this.isMicOn = !this.isMicOn;
  }

  toggleCamera() {
    this.livekit.toggleCamera();
    this.isCameraOn = !this.isCameraOn;
  }

  toggleHandRaise() {
    this.livekit.toggleHandRaise();
    this.isHandRaised = this.livekit.handRaised;
  }

  react(emoji: string) {
    console.log('Reacted with', emoji);
  }

  copyInviteLink() {
    const link = `${window.location.origin}/join?room=${encodeURIComponent(this.room)}`;
    navigator.clipboard.writeText(link).then(() => {
      this.inviteCopied = true;
      setTimeout(() => { this.inviteCopied = false; this.cdr.detectChanges(); }, 2500);
    }).catch(() => { });
  }

  // ── Recording ────────────────────────────────────────────────────────

  async toggleRecording() {
    if (this.isRecording) {
      this.stopRecording();
    } else {
      await this.startRecording();
    }
  }

  private async startRecording() {
    try {
      // 1. Get Screen Stream (Video + System Audio)
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true
      });

      // 2. Get Microphone Stream
      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: true
      });

      // 3. Mix the audio tracks using Web Audio API
      const audioContext = new AudioContext();
      const mixedDest = audioContext.createMediaStreamDestination();

      // Check if screen stream has audio
      if (screenStream.getAudioTracks().length > 0) {
        const screenAudioSource = audioContext.createMediaStreamSource(screenStream);
        screenAudioSource.connect(mixedDest);
      }

      // Check if mic stream has audio
      if (micStream.getAudioTracks().length > 0) {
        const micAudioSource = audioContext.createMediaStreamSource(micStream);
        micAudioSource.connect(mixedDest);
      }

      // 4. Combine screen video and mixed audio into a single stream
      const tracks = [
        ...screenStream.getVideoTracks(),
        ...mixedDest.stream.getAudioTracks()
      ];
      const combinedStream = new MediaStream(tracks);

      this.recordedChunks = [];
      this.mediaRecorder = new (window as any).MediaRecorder(combinedStream, { mimeType: 'video/webm' });
      
      this.mediaRecorder.ondataavailable = (e: any) => {
        if (e.data.size > 0) {
          this.recordedChunks.push(e.data);
        }
      };

      this.mediaRecorder.onstop = () => {
        const blob = new Blob(this.recordedChunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        document.body.appendChild(a);
        a.style.display = 'none';
        a.href = url;
        a.download = `Meeting_Recording_${new Date().getTime()}.webm`;
        a.click();
        window.URL.revokeObjectURL(url);
        this.isRecording = false;
        this.cdr.detectChanges();
        
        // Stop all tracks to clean up recording streams
        screenStream.getTracks().forEach(track => track.stop());
        micStream.getTracks().forEach(track => track.stop());
        combinedStream.getTracks().forEach(track => track.stop());
        audioContext.close();
      };

      this.mediaRecorder.start();
      this.isRecording = true;
      this.cdr.detectChanges();

      // Handle user stopping stream from browser UI
      screenStream.getVideoTracks()[0].onended = () => {
        if (this.isRecording) {
          this.stopRecording();
        }
      };
    } catch (err) {
      console.error('Error starting recording:', err);
    }
  }

  private stopRecording() {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }
  }

  // ── Leave / End ────────────────────────────────────────────────────────

  leave() {
    this.stopSpeechRecognition();
    this.stopCallTimer();
    this.stopClock();
    fetch('http://192.168.0.70:8080/api/rooms/leave', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId: this.room, userName: this.name })
    }).catch(err => console.error('Leave API error:', err));
    this.livekit.room.disconnect();
    this.router.navigate(['/']);
  }

  endMeeting() {
    // For host: ends meeting for everyone. Same as leave for now.
    this.leave();
  }

  // ── Captions / Speech Recognition ──────────────────────────────────────

  toggleCaption() {
    this.isCaptionOn = !this.isCaptionOn;
    if (this.isCaptionOn) {
      this.startSpeechRecognition();
    } else {
      this.stopSpeechRecognition();
      this.liveCaption = '';
      this.interimCaption = '';
    }
  }

  private startSpeechRecognition() {
    const API = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!API) {
      alert('Speech Recognition is not supported. Please use Chrome or Edge.');
      this.isCaptionOn = false;
      return;
    }
    this.recognition = new API();
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = 'en-US';

    this.recognition.onresult = (event: any) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          this.transcripts.push({ speaker: this.name || 'Me', text: t.trim(), timestamp: new Date(), isFinal: true });
          this.liveCaption = t.trim();
          setTimeout(() => { if (this.liveCaption === t.trim()) this.liveCaption = ''; this.cdr.detectChanges(); }, 4000);
        } else {
          interim += t;
        }
      }
      this.interimCaption = interim;
      this.cdr.detectChanges();
    };

    this.recognition.onerror = (event: any) => {
      if (event.error !== 'no-speech') console.error('Speech error:', event.error);
    };

    this.recognition.onend = () => {
      if (this.isCaptionOn) setTimeout(() => this.startSpeechRecognition(), 300);
    };

    this.recognition.start();
  }

  private stopSpeechRecognition() {
    if (this.recognition) { this.recognition.stop(); this.recognition = null; }
  }

  getInitials(): string {
    if (!this.name) return 'U';
    const parts = this.name.split(' ').filter(p => p.length > 0);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].substring(0, 2).toUpperCase();
  }

  clearTranscript() { this.transcripts = []; }

  formatTime(date: Date): string {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}