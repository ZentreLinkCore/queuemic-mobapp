import { DeviceEventEmitter, NativeModules, PermissionsAndroid, Platform } from 'react-native';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

const KEEP_AWAKE_TAG = 'queuemic-bg-playback';
const NATIVE_EVENT = 'onQueueMicPlaybackEvent';
// Songs change through a moment with nothing on stage; a foreground service can't be restarted from the background
// on newer Android, so a stop waits briefly and a start in that window cancels it
const STOP_GRACE_MS = 5000;

export interface PlaybackDetails {
  songTitle: string;
  singerName: string;
  roomCode: string;
  isPlaying: boolean;
}

/** What the native service reports: notification buttons, headset unplugged, a phone call starting or ending */
export type PlaybackEvent = 'toggle' | 'skip' | 'noisy' | 'call_started' | 'call_ended';

type NativePlayback = {
  start: (title: string, singer: string, roomCode: string, isPlaying: boolean) => void;
  stop: () => void;
};

const nativePlayback: NativePlayback | undefined =
  Platform.OS === 'android' ? NativeModules.QueueMicPlayback : undefined;

/**
 * Host background playback: an Android foreground service (type mediaPlayback) with an ongoing notification,
 * plus the screen-awake flag. The service is also where headset-unplug and phone-call events are caught.
 */
class BackgroundPlaybackManager {
  private stopTimer: ReturnType<typeof setTimeout> | null = null;
  private askedNotificationPermission = false;

  public async startBackgroundService(details: PlaybackDetails) {
    this.cancelPendingStop();
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    if (!nativePlayback) return;

    // Android 13+: without this the service still runs, only its notification is hidden by the OS (EC-03)
    if (!this.askedNotificationPermission && Platform.OS === 'android' && Number(Platform.Version) >= 33) {
      this.askedNotificationPermission = true;
      await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS).catch(() => {});
    }
    nativePlayback.start(details.songTitle, details.singerName, details.roomCode, details.isPlaying);
  }

  public stopBackgroundService(immediate = false) {
    if (immediate) {
      this.cancelPendingStop();
      this.stopNow();
      return;
    }
    if (this.stopTimer) return;
    this.stopTimer = setTimeout(() => {
      this.stopTimer = null;
      this.stopNow();
    }, STOP_GRACE_MS);
  }

  public subscribe(listener: (event: PlaybackEvent) => void) {
    return DeviceEventEmitter.addListener(NATIVE_EVENT, listener);
  }

  private stopNow() {
    deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    nativePlayback?.stop();
  }

  private cancelPendingStop() {
    if (this.stopTimer) clearTimeout(this.stopTimer);
    this.stopTimer = null;
  }
}

export const backgroundPlayback = new BackgroundPlaybackManager();
