import { Injectable } from '@angular/core';
import {
  Room,
  createLocalVideoTrack,
  createLocalAudioTrack,
  createLocalScreenTracks
} from 'livekit-client';

@Injectable({
  providedIn: 'root'
})
export class LivekitService {

  room!: Room;
  micEnabled = true;
  cameraEnabled = true;
  handRaised = false;
  remoteHandRaises: Map<string, boolean> = new Map();

  async join(token: string) {

    this.room = new Room();

    await this.room.connect("ws://192.168.0.70:7880", token);

    const videoTrack = await createLocalVideoTrack();
    const audioTrack = await createLocalAudioTrack();

    await this.room.localParticipant.publishTrack(videoTrack);
    await this.room.localParticipant.publishTrack(audioTrack);

    // Wrap local video in a tile
    const localEl = videoTrack.attach();
    this.appendVideoTile(localEl, this.room.localParticipant.identity || 'You (Local)', true);

    // Handle remote participants already in the room
    this.room.remoteParticipants.forEach(participant => {
      let hasVideo = false;
      participant.trackPublications.forEach(pub => {
        if (pub.track && pub.track.kind === 'video') {
          hasVideo = true;
          const el = pub.track.attach();
          this.appendVideoTile(el, participant.identity || 'Participant', false, pub.track.sid, pub.isMuted);
        }
      });
      if (!hasVideo) {
        this.appendAvatarTile(participant.identity || 'Participant', participant.sid);
      }
    });

    // Handle new remote tracks
    this.room.on("trackSubscribed", (track, pub, participant) => {
      if (track.kind === 'video') {
        // Remove avatar tile if they turned on video
        const avatarTile = document.getElementById(`tile-avatar-${participant.sid}`);
        if (avatarTile) avatarTile.remove();

        const el = track.attach();
        this.appendVideoTile(el, participant.identity || 'Participant', false, track.sid, pub.isMuted);
      }
    });

    // Revert to avatar when a video track is unsubscribed (camera turned off)
    this.room.on("trackUnsubscribed", (track, _pub, participant) => {
      if (track.kind === 'video') {
        const tile = document.getElementById(`tile-${track.sid}`);
        if (tile) tile.remove();

        // Re-add avatar tile since video is gone
        this.appendAvatarTile(participant.identity || 'Participant', participant.sid);
      }
    });

    // Handle track muted / unmuted cleanly without unsubscription
    this.room.on("trackMuted", (pub, participant) => {
      if (pub.kind === 'video') {
        const id = pub.trackSid || (pub.track && pub.track.sid);
        if (id) {
          const tile = document.getElementById(`tile-${id}`);
          if (tile) tile.classList.add('video-muted');
        }
      }
    });

    this.room.on("trackUnmuted", (pub, participant) => {
      if (pub.kind === 'video') {
        const id = pub.trackSid || (pub.track && pub.track.sid);
        if (id) {
          const tile = document.getElementById(`tile-${id}`);
          if (tile) tile.classList.remove('video-muted');
        }
      }
    });

    // Handle initial participant connected (if they join with no video initially)
    this.room.on("participantConnected", (participant) => {
      // By default show avatar until video track is explicitly subscribed
      this.appendAvatarTile(participant.identity || 'Participant', participant.sid);
    });

    // Handle participant attribute changes (like hand raise) - Fallback to avoid breaking if tokens have right permissions
    this.room.on("participantAttributesChanged", (changedAttributes, changedParticipant) => {
      if (changedParticipant.attributes['handRaised'] !== undefined) {
        this.setRemoteHandRaise(changedParticipant.sid, changedParticipant.attributes['handRaised'] === 'true');
      }
    });

    // Remove all remaining tiles when a participant fully disconnects
    this.room.on("participantDisconnected", (participant) => {
      document
        .querySelectorAll(`[data-participant="${participant.identity}"]`)
        .forEach(el => el.remove());
      const avatarTile = document.getElementById(`tile-avatar-${participant.sid}`);
      if (avatarTile) avatarTile.remove();
    });

  }

  private appendAvatarTile(name: string, participantSid: string) {
    const container = document.getElementById("video-container");
    if (!container || document.getElementById(`tile-avatar-${participantSid}`)) return;

    const tile = document.createElement('div');
    tile.className = 'video-tile avatar-tile';
    tile.id = `tile-avatar-${participantSid}`;
    tile.dataset['participant'] = name;

    // Create initial letters from name
    const initials = name.split(' ').filter(p => p.length > 0).slice(0, 2).map(p => p[0]).join('').toUpperCase() || 'U';

    // Avatar Circle div
    const avatar = document.createElement('div');
    avatar.className = 'gm-tile-avatar-remote';
    avatar.textContent = initials;

    const label = document.createElement('div');
    label.className = 'participant-label';
    label.textContent = name;

    tile.appendChild(avatar);
    tile.appendChild(label);
    
    // Check initial attributes or data channel state
    const participant = this.room.remoteParticipants.get(participantSid);
    if ((participant && participant.attributes['handRaised'] === 'true') || this.remoteHandRaises.get(participantSid)) {
      this.addHandRaiseIndicator(tile);
    }

    container.appendChild(tile);
  }

  private appendVideoTile(videoEl: HTMLElement, name: string, isLocal = false, trackSid?: string, isMuted = false) {
    const container = document.getElementById("video-container");
    if (!container) return;

    const tile = document.createElement('div');
    tile.className = 'video-tile' + (isLocal ? ' local-tile' : '');
    if (isMuted) tile.classList.add('video-muted');

    // Use trackSid as unique ID so each video track gets its own tile
    tile.id = trackSid ? `tile-${trackSid}` : `tile-${name}`;
    tile.dataset['participant'] = name;

    const initials = name.split(' ').filter(p => p.length > 0).slice(0, 2).map(p => p[0]).join('').toUpperCase() || 'U';
    const avatar = document.createElement('div');
    avatar.className = 'gm-tile-avatar-remote';
    avatar.textContent = initials;

    const label = document.createElement('div');
    label.className = 'participant-label';
    label.textContent = isLocal ? 'You' : name;

    tile.appendChild(videoEl);
    tile.appendChild(avatar);
    tile.appendChild(label);

    // Initial hand raise state
    let isRaised = false;
    if (isLocal) {
      isRaised = this.handRaised;
    } else if (trackSid) {
      // Find the participant by checking their tracks
      for (const [sid, p] of this.room.remoteParticipants) {
        if (p.trackPublications.has(trackSid) || p.trackPublications.has(`tr_${trackSid}`)) {
          isRaised = (p.attributes['handRaised'] === 'true') || !!this.remoteHandRaises.get(sid);
          break;
        }
      }
    }
    if (isRaised) {
      this.addHandRaiseIndicator(tile);
    }

    container.appendChild(tile);
  }

  private addHandRaiseIndicator(tile: HTMLElement) {
    if (!tile.classList.contains('hand-raised')) {
      tile.classList.add('hand-raised');
      const icon = document.createElement('div');
      icon.className = 'hand-indicator-icon';
      icon.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M18 11V6a2 2 0 0 0-4 0v4M14 10V4a2 2 0 0 0-4 0v6M10 10.5V3a2 2 0 0 0-4 0v9" />
                          <path d="M6 12v-1.5a2 2 0 0 0-4 0V15a9 9 0 0 0 16.5 4.5l2-4.5" />
                        </svg>`;
      tile.appendChild(icon);
    }
  }

  private removeHandRaiseIndicator(tile: HTMLElement) {
    tile.classList.remove('hand-raised');
    const icon = tile.querySelector('.hand-indicator-icon');
    if (icon) icon.remove();
  }

  private updateTileHandRaiseState(sid: string, isRaised: boolean) {
    // Find tiles associated with this participant
    // For local participant
    if (sid === this.room.localParticipant.sid) {
      const localTile = document.querySelector('.local-tile') as HTMLElement;
      if (localTile) {
        if (isRaised) this.addHandRaiseIndicator(localTile);
        else this.removeHandRaiseIndicator(localTile);
      }
    } else {
      // For remote participants, find by avatar ID
      const avatarTile = document.getElementById(`tile-avatar-${sid}`);
      if (avatarTile) {
        if (isRaised) this.addHandRaiseIndicator(avatarTile);
        else this.removeHandRaiseIndicator(avatarTile);
      }

      // Or find by checking all tiles and matching the data-participant
      const participant = this.room.remoteParticipants.get(sid);
      if (participant) {
        const tiles = document.querySelectorAll(`[data-participant="${participant.identity}"]`);
        tiles.forEach(el => {
          if (isRaised) this.addHandRaiseIndicator(el as HTMLElement);
          else this.removeHandRaiseIndicator(el as HTMLElement);
        });
      }
    }
  }

  async shareScreen() {

    const tracks = await createLocalScreenTracks();

    tracks.forEach(track => {

      this.room.localParticipant.publishTrack(track);

      const element = track.attach();

      document.getElementById("video-container")?.appendChild(element);

    });

  }

  toggleMic() {

    this.micEnabled = !this.micEnabled;

    this.room.localParticipant.setMicrophoneEnabled(this.micEnabled);

  }

  toggleCamera() {
    this.cameraEnabled = !this.cameraEnabled;
    this.room.localParticipant.setCameraEnabled(this.cameraEnabled);

    const localTile = document.querySelector('.local-tile');
    if (localTile) {
      if (!this.cameraEnabled) {
        localTile.classList.add('video-muted');
      } else {
        localTile.classList.remove('video-muted');
      }
    }
  }

  setRemoteHandRaise(sid: string, isRaised: boolean) {
    this.remoteHandRaises.set(sid, isRaised);
    this.updateTileHandRaiseState(sid, isRaised);
  }

  toggleHandRaise() {
    this.handRaised = !this.handRaised;
    
    // Attempt to broadcast via attributes (if token allows)
    try {
      this.room.localParticipant.setAttributes({
        handRaised: this.handRaised ? 'true' : 'false'
      });
    } catch(e) {}

    // Broadcast the state via data channel reliably
    const payload = JSON.stringify({ type: 'HAND_RAISE', isRaised: this.handRaised });
    this.room.localParticipant.publishData(new TextEncoder().encode(payload), { reliable: true });

    // Update local UI
    this.updateTileHandRaiseState(this.room.localParticipant.sid, this.handRaised);
  }

  sendMessage(message: string) {

    const data = new TextEncoder().encode(message);

    this.room.localParticipant.publishData(data);

  }

}