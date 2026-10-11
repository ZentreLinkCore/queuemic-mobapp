export type MemberRole = 'host' | 'guest';

export type QueueStatus = 'pending' | 'playing' | 'completed' | 'skipped' | 'removed';

export type PlaybackState = 'playing' | 'paused' | 'buffering' | 'stopped';

export interface RoomMember {
  id: number;
  roomId: number;
  nickname: string;
  avatarColor: string;
  role: MemberRole;
  isConnected: boolean;
  lastSeenAt: string;
}

export interface Song {
  id: number;
  externalVideoId: string;
  title: string;
  artist: string;
  durationFormatted: string;
  durationSeconds: number;
  thumbnailUrl: string;
  sourceProvider: 'youtube' | 'custom';
}

export interface KaraokeQueueItem {
  id: number;
  roomId: number;
  songId: number;
  requestedByMemberId: number;
  singerName: string;
  position: number;
  status: QueueStatus;
  playedAt?: string | null;
  finishedAt?: string | null;
  song: Song;
}

export interface RoomSettings {
  allowGuestReorder?: boolean;
  /** Songs each guest may have waiting; null = no limit */
  maxQueuePerUser?: number | null;
  allowGuestPlaybackControl?: boolean;
  allow_guest_reorder?: boolean;
  max_queue_per_user?: number | null;
  allow_guest_playback_control?: boolean;
}

export interface Room {
  id: number;
  code: string;
  name: string;
  hostMemberId: number;
  status: 'active' | 'closed';
  settings?: RoomSettings;
  createdAt: string;
  currentPlayback?: PlaybackSession;
}

export interface PlaybackSession {
  id: number;
  roomId: number;
  queueItemId?: number | null;
  songId?: number | null;
  state: PlaybackState;
  currentTimeSeconds: number;
  durationSeconds: number;
  currentSong?: Song | null;
  currentSinger?: string | null;
}

/** Last known room position: the video was at positionSeconds at local time receivedAtMs. */
export interface PlaybackSyncAnchor {
  queueItemId: number | null;
  state: PlaybackState;
  positionSeconds: number;
  receivedAtMs: number;
}

export interface CreateRoomPayload {
  roomName: string;
  nickname: string;
  deviceUuid: string;
}

export interface JoinRoomPayload {
  roomCode: string;
  nickname: string;
  deviceUuid: string;
}

export interface AddQueuePayload {
  songId: number;
  singerName: string;
}

export interface MoveQueuePayload {
  direction?: 'up' | 'down' | 'top' | 'bottom';
  target_position?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  code?: string;
}

export type UpdateType = 'none' | 'optional' | 'required';

export interface AppVersionData {
  latest_version: string;
  minimum_supported_version: string;
  release_notes: string;
  update_type: UpdateType;
  download_url: string;
  is_ota_compatible: boolean;
  published_at?: string;
}
