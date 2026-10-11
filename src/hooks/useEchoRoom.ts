import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useRoomStore } from '../store/useRoomStore';
import { useAuthStore } from '../store/useAuthStore';
import { useQueueStore } from '../store/useQueueStore';
import { usePlaybackStore, getLivePlaybackPosition } from '../store/usePlaybackStore';
import { getEcho, onEchoReset } from '../services/echo';
import { syncServerClock, toLocalTime } from '../services/serverClock';
import { normalizeQueueItem } from '../utils/normalizer';
import { RoomMember, KaraokeQueueItem } from '../types';
import { queueApi } from '../api/queueApi';
import { roomApi } from '../api/roomApi';
import { playbackApi } from '../api/playbackApi';
import { API_BASE_URL } from '../api/client';
import { autoExitRoomSession, applyOwnRole } from '../navigation/navigationRef';

// The server closes a room once its host has been unseen for 30 minutes; one report a minute is plenty
const PRESENCE_HEARTBEAT_MS = 60_000;

/**
 * Real-time room WebSocket listener hook (Laravel Reverb / Echo)
 * Subscribes to presence-room.{roomCode} and syncs queue, current song, and member list.
 * The host's player is the clock: guests follow its playback position, the host ignores its own echoes.
 */
export function useEchoRoom(roomCode: string | undefined, isHost: boolean = false) {
  const { setConnected, addMember, removeMember, setMembers } = useRoomStore();
  const { setQueue, setCurrentPlaying } = useQueueStore();

  // Bumped when the Echo connection is rebuilt, so the effect below re-joins the room on the new socket
  const [echoGeneration, setEchoGeneration] = useState(0);
  useEffect(() => onEchoReset(() => setEchoGeneration((generation) => generation + 1)), []);

  useEffect(() => {
    if (!roomCode) return;

    const normalizedCode = roomCode.toUpperCase().trim();
    const echo = getEcho();
    syncServerClock().catch(() => {});

    // Host only: re-broadcast the live position so a newcomer lands on the same spot
    const pushHostPosition = () => {
      const current = useQueueStore.getState().currentPlaying;
      const { state, currentTimeSeconds } = usePlaybackStore.getState();
      if (!current || currentTimeSeconds <= 0) return;
      playbackApi.updatePlaybackState(normalizedCode, state, getLivePlaybackPosition(), current.id).catch(() => {});
    };

    const channel = echo.join(`room.${normalizedCode}`);

    // Presence listeners
    channel
      .here((members: any[]) => {
        setConnected(true);
        if (Array.isArray(members)) {
          setMembers(
            members.map((m) => ({
              id: m.id,
              roomId: 0,
              nickname: m.nickname,
              avatarColor: m.avatar_color || '#8B5CF6',
              role: m.role || 'guest',
              isConnected: true,
              lastSeenAt: new Date().toISOString(),
            }))
          );
        }
      })
      .joining((member: any) => {
        addMember({
          id: member.id,
          roomId: 0,
          nickname: member.nickname,
          avatarColor: member.avatar_color || '#8B5CF6',
          role: member.role || 'guest',
          isConnected: true,
          lastSeenAt: new Date().toISOString(),
        });
        if (isHost) pushHostPosition();
      })
      .leaving((member: any) => {
        removeMember(member.id);
      })
      .error((error: any) => {
        console.warn(`⚠️ [Echo Channel Error]:`, error);
        setConnected(false);
      });

    // Real-time Event Listeners
    // The queue holds only pending songs; "now playing" comes from the server (snapshot + song.started)
    channel.listen('.queue.updated', (event: any) => {
      if (Array.isArray(event.queue)) {
        const current = useQueueStore.getState().currentPlaying;
        const normalized: KaraokeQueueItem[] = event.queue.map(normalizeQueueItem);
        setQueue(normalized.filter((item) => item.id !== current?.id));
      }
    });

    channel.listen('.playback.state_changed', (event: any) => {
      if (!event.state) return;

      const playback = usePlaybackStore.getState();

      if (isHost) {
        // When a guest pauses/plays, the host must match the new state immediately
        if (playback.state !== event.state) {
          playback.setState(event.state);
        }
        return;
      }

      const current = useQueueStore.getState().currentPlaying;
      if (event.queue_item_id && event.queue_item_id !== current?.id) {
        // We missed a song change; re-read what's on stage instead of applying another song's position
        syncNowPlaying().catch(() => {});
        return;
      }

      // When the host's position was true, on this device's clock (not when the broadcast happened to arrive)
      const positionAtLocalMs =
        typeof event.position_at_ms === 'number' ? toLocalTime(event.position_at_ms) : Date.now();

      playback.setState(event.state);
      playback.setSyncAnchor({
        queueItemId: current?.id ?? null,
        state: event.state,
        positionSeconds: Number(event.current_time_seconds) || 0,
        receivedAtMs: Math.min(positionAtLocalMs, Date.now()),
      });
    });

    channel.listen('.song.started', (event: any) => {
      const playback = usePlaybackStore.getState();
      if (event.current_playing) {
        const item = normalizeQueueItem(event.current_playing);
        setCurrentPlaying(item);
        playback.resetPlayback();
        playback.setState('playing');
        // 'buffering': the host is still loading the video, so don't extrapolate until its first real report
        playback.setSyncAnchor({ queueItemId: item.id, state: 'buffering', positionSeconds: 0, receivedAtMs: Date.now() });
      } else {
        setCurrentPlaying(null);
        playback.setState('paused');
        playback.setSyncAnchor(null);
      }
    });

    // What's on stage right now, and where the video is — extrapolated by how old the server's position is
    const syncNowPlaying = async (queue: KaraokeQueueItem[] = useQueueStore.getState().queue) => {
      try {
        const requestedAtMs = Date.now();
        const res = await playbackApi.getPlaybackState(normalizedCode);
        const data: any = res.success ? res.data : null;
        const playback = usePlaybackStore.getState();

        if (!data) {
          setCurrentPlaying(null);
          playback.setSyncAnchor(null);
          // Room left with songs queued but none started (older rooms): the host kicks off the first one
          if (isHost && queue.length > 0) {
            playbackApi.nextSong(normalizedCode).catch(() => {});
          }
          return;
        }

        const item = normalizeQueueItem(data);
        const state = data.playback_state || 'playing';
        const ageSeconds = state === 'playing' ? (Number(data.position_age_ms) || 0) / 1000 : 0;

        if (useQueueStore.getState().currentPlaying?.id !== item.id) {
          setCurrentPlaying(item);
        }
        setQueue(useQueueStore.getState().queue.filter((q) => q.id !== item.id));
        playback.setState(state);

        // A live broadcast that landed while this request was in flight is more precise than the snapshot
        const anchor = playback.syncAnchor;
        if (anchor?.queueItemId === item.id && anchor.receivedAtMs >= requestedAtMs) return;

        playback.setSyncAnchor({
          queueItemId: item.id,
          state,
          positionSeconds: (Number(data.current_time_seconds) || 0) + ageSeconds,
          receivedAtMs: Date.now(),
        });
      } catch (err: any) {
        if (err?.code === 'ROOM_NOT_FOUND' || err?.status === 404 || err?.message?.includes('not found') || err?.message?.includes('closed')) {
          console.warn(`🚪 [Auto-Exit] Room ${normalizedCode} no longer exists. Exiting session...`);
          autoExitRoomSession('This party room no longer exists or has ended.');
        }
      }
    };

    // Fetch initial snapshot on room entry; real-time updates are handled instantly via Reverb WebSockets
    const fetchInitialSync = async () => {
      try {
        const queueRes = await queueApi.getQueue(normalizedCode);
        const queue = queueRes.success && Array.isArray(queueRes.data) ? queueRes.data : [];
        setQueue(queue);

        await syncNowPlaying(queue);

        // Settings otherwise arrive only as live room.settings_updated events: load the server's copy so a member
        // who joined after a change (or just became host) gates controls and shows Settings correctly
        const roomRes = await roomApi.getRoomDetails(normalizedCode);
        if (roomRes.success && roomRes.data?.settings) {
          useRoomStore.getState().updateRoomSettings(roomRes.data.settings);
        }

        const membersRequestedAt = Date.now();
        const membersRes = await roomApi.getRoomMembers(normalizedCode);
        if (membersRes.success && Array.isArray(membersRes.data)) {
          setMembers(membersRes.data);

          // The server decides who hosts: picks up a host.transferred this device missed while offline
          const me = membersRes.data.find((m) => m.id === useAuthStore.getState().memberId);
          if (me?.role === 'host' || me?.role === 'guest') {
            applyOwnRole(normalizedCode, me.role, membersRequestedAt);
          }
        }
      } catch (e: any) {
        if (e?.code === 'ROOM_NOT_FOUND' || e?.status === 404 || e?.message?.includes('not found') || e?.message?.includes('closed')) {
          console.warn(`🚪 [Auto-Exit] Room ${normalizedCode} no longer exists. Exiting session...`);
          autoExitRoomSession('This party room no longer exists or has ended.');
        }
      }
    };

    fetchInitialSync();

    // Events sent while the socket was down (network blip, locked phone) are never replayed: when it
    // reconnects, re-read the room from the server instead of trusting what this device last heard
    const connection = echo.connector?.pusher?.connection;
    let hasBeenConnected = connection?.state === 'connected';
    const resyncOnReconnect = ({ current }: { current: string }) => {
      if (current !== 'connected') return;
      if (hasBeenConnected) fetchInitialSync();
      hasBeenConnected = true;
    };
    connection?.bind('state_change', resyncOnReconnect);

    // Presence while in foreground, OR while host is actively playing in the background
    const presenceTimer = setInterval(() => {
      const isPlayingInBackground = isHost && usePlaybackStore.getState().state === 'playing';
      if (AppState.currentState !== 'active' && !isPlayingInBackground) return;
      roomApi.heartbeat(normalizedCode).catch((err: any) => {
        if (err?.code === 'ROOM_NOT_FOUND') {
          autoExitRoomSession(err?.message || 'This party room no longer exists or has ended.');
        }
      });
    }, PRESENCE_HEARTBEAT_MS);

    // Guests catch up the moment they return from the background: events sent meanwhile are never replayed
    // Up to 500 ms of random delay, so a room full of phones waking at once doesn't hit the API in one burst
    let lastAppState = AppState.currentState;
    let resumeSyncTimer: ReturnType<typeof setTimeout> | undefined;
    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (!isHost && lastAppState !== 'active' && nextState === 'active') {
        clearTimeout(resumeSyncTimer);
        resumeSyncTimer = setTimeout(fetchInitialSync, Math.random() * 500);
      }
      lastAppState = nextState;
    });

    channel.listen('.member.joined', (event: any) => {
      addMember({
        id: event.id,
        roomId: 0,
        nickname: event.nickname,
        avatarColor: event.avatar_color || '#8B5CF6',
        role: event.role || 'guest',
        isConnected: true,
        lastSeenAt: new Date().toISOString(),
      });
    });

    channel.listen('.member.left', (event: any) => {
      removeMember(event.id);
    });

    // Host handover: relabel roles, and move whichever device's role changed to the matching screen
    // (the old host's own transfer request usually got there first; applyOwnRole is a no-op then)
    channel.listen('.host.transferred', (event: any) => {
      const newHostId = Number(event.new_host_id);
      if (!newHostId) return;

      setMembers(
        useRoomStore
          .getState()
          .members.map((m): RoomMember => ({ ...m, role: m.id === newHostId ? 'host' : 'guest' }))
      );

      applyOwnRole(normalizedCode, useAuthStore.getState().memberId === newHostId ? 'host' : 'guest');
    });

    channel.listen('.room.closed', (event: any) => {
      console.log(`🛑 [Room Closed] Room ${normalizedCode} ended. Exiting session...`);
      // The server says why: closed by the host, or expired because the host was away too long
      autoExitRoomSession(event?.message || 'The host has ended this party session.');
    });

    channel.listen('.room.settings_updated', (event: any) => {
      if (event.settings) {
        useRoomStore.getState().updateRoomSettings(event.settings);
      }
    });

    return () => {
      clearInterval(presenceTimer);
      appStateSub.remove();
      clearTimeout(resumeSyncTimer);
      connection?.unbind('state_change', resyncOnReconnect);
      echo.leave(`room.${normalizedCode}`);
    };
  }, [roomCode, isHost, echoGeneration, setConnected, addMember, removeMember, setMembers, setQueue, setCurrentPlaying]);
}
