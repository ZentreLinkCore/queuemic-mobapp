import React, { useState, useRef, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Dimensions, TouchableOpacity, Platform, AppState } from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Play, Pause, SkipForward, Minimize2 } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { KaraokeQueueItem, PlaybackState, PlaybackSyncAnchor } from '../../types';
import { triggerHaptic, HapticStyle } from '../../utils/haptics';

// A follower seeks back to the room's position once it drifts further than this
const DRIFT_TOLERANCE_SECONDS = 0.4;
// Give a seek time to buffer before judging drift again, or slow networks seek in a loop
const RESYNC_COOLDOWN_MS = 3000;
// Upper bound for the learned "seek ahead" that compensates this device's buffering after a seek
const MAX_SEEK_LEAD_SECONDS = 3;
// YouTube flashes its title bar and big play icon when playback (re)starts; keep our cover up until it has completely vanished
const REVEAL_DELAY_MS = 2000;

type VideoPhase = 'loading' | 'playing' | 'paused' | 'ended';

type PlayerEvent =
  | { type: 'ready' | 'playing' | 'paused' | 'ended' | 'buffering' }
  | { type: 'error'; code: number }
  | { type: 'timeupdate'; currentTime: number; duration: number };

type PlayerCommand = 'play' | 'pause' | 'seek';

// Where the room's video is right now, extrapolated from the last reported position
const getExpectedPosition = (anchor: PlaybackSyncAnchor) =>
  anchor.positionSeconds + (anchor.state === 'playing' ? (Date.now() - anchor.receivedAtMs) / 1000 : 0);

// Web: load the official YouTube IFrame API once per page
let youTubeApiPromise: Promise<any> | null = null;
const loadYouTubeIframeApi = (): Promise<any> => {
  const w = window as any;
  if (w.YT && w.YT.Player) return Promise.resolve(w.YT);
  if (!youTubeApiPromise) {
    youTubeApiPromise = new Promise((resolve) => {
      const previousCallback = w.onYouTubeIframeAPIReady;
      w.onYouTubeIframeAPIReady = () => {
        previousCallback?.();
        resolve(w.YT);
      };
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    });
  }
  return youTubeApiPromise;
};

interface HostVideoPlayerProps {
  currentSong: KaraokeQueueItem | null;
  playbackState: PlaybackState;
  isFullscreen?: boolean;
  onSongEnd?: () => void;
  onPlaybackStateChange?: (state: PlaybackState) => void;
  onToggleFullscreen?: () => void;
  onPlayPause?: () => void;
  onSkip?: () => void;
  onSeek?: (seconds: number) => void;
  seekTarget?: number | null;
  nextSong?: KaraokeQueueItem | null;
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  currentTimeSeconds?: number;
  durationSeconds?: number;
  /** Room position from the server; used as the start point when the video loads */
  syncAnchor?: PlaybackSyncAnchor | null;
  /** Guests: keep matching the host's play/pause and position instead of playing independently */
  followHost?: boolean;
  /** Silence this device's audio (guests start muted so only the host's TV is heard) */
  muted?: boolean;
  /** Shows a "Listen on this phone" / "Mute" toggle on the video when provided */
  onToggleMute?: () => void;
  /** Android picture-in-picture: pins the video to the top of the floating window */
  isPictureInPicture?: boolean;
}

const formatTime = (totalSecs: number = 0) => {
  if (isNaN(totalSecs) || totalSecs < 0) return '00:00';
  const mins = Math.floor(totalSecs / 60);
  const secs = Math.floor(totalSecs % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

const INJECTED_BG_PLAYBACK_JS = `
  (function() {
    try {
      Object.defineProperties(document, {
        'hidden': { value: false, configurable: true, writable: false },
        'visibilityState': { value: 'visible', configurable: true, writable: false },
        'webkitHidden': { value: false, configurable: true, writable: false },
        'webkitVisibilityState': { value: 'visible', configurable: true, writable: false }
      });
      Object.defineProperties(window, {
        'hidden': { value: false, configurable: true, writable: false },
        'visibilityState': { value: 'visible', configurable: true, writable: false }
      });
    } catch(e) {}
    var cancelEvent = function(e) {
      if (e) {
        e.stopImmediatePropagation && e.stopImmediatePropagation();
        e.stopPropagation && e.stopPropagation();
      }
    };
    window.addEventListener('visibilitychange', cancelEvent, true);
    document.addEventListener('visibilitychange', cancelEvent, true);
    window.addEventListener('webkitvisibilitychange', cancelEvent, true);
    document.addEventListener('webkitvisibilitychange', cancelEvent, true);
    window.addEventListener('blur', cancelEvent, true);
  })();
  true;
`;

// Helper to generate official YouTube Iframe API HTML for Mobile WebViews
const getYouTubeHtml = (
  videoId: string,
  isPlaying: boolean,
  startTimeSec: number = 0,
  muted: boolean = false,
  pictureInPicture: boolean = false
) => `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; background: #000000 !important; }
    html, body { width: 100vw; height: 100vh; overflow: hidden; background: #000000 !important; }
    /* The largest centred 16:9 window that fits the WebView (portrait fullscreen included) */
    #player-container {
      width: min(100vw, calc(100vh * 16 / 9));
      height: min(100vh, calc(100vw * 9 / 16));
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      overflow: hidden;
      background: #000000 !important;
    }
    /* A taller player behind that window: the video stays full width, while YouTube's title bar, channel avatar,
       watermark and "More videos" strip sit in the black space above and below it, which is cropped away */
    iframe, #player {
      width: 100% !important;
      height: 150% !important;
      position: absolute !important;
      top: -25% !important;
      left: 0 !important;
      border: none !important;
      pointer-events: none !important;
      transition: opacity 0.2s ease;
    }
    .hide-player {
      opacity: 0 !important;
      visibility: hidden !important;
    }
    /* PiP: the WebView can be laid out taller than the floating window, so a centred video drops below its edge.
       Pinned to the top, the full-width 16:9 window lines up with the PiP window exactly */
    body.pip #player-container {
      top: 0;
      transform: translate(-50%, 0);
    }
  </style>
</head>
<body${pictureInPicture ? ' class="pip"' : ''}>
  <div id="player-container"><div id="player"></div></div>
  <script>
    var tag = document.createElement('script');
    tag.src = "https://www.youtube.com/iframe_api";
    var firstScriptTag = document.getElementsByTagName('script')[0];
    firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

    var player = null;
    // Guests start muted; React toggles this through window.setKaraokeMuted
    var karaokeMuted = ${muted ? 'true' : 'false'};
    window.isKaraokePlaying = ${isPlaying ? 'true' : 'false'};
    var MAX_RESUME_ATTEMPTS = 3;
    var RESUME_WINDOW_MS = 5000;
    var resumeAttempts = [];

    function applyVolume(target) {
      if (karaokeMuted) {
        target.mute();
      } else {
        target.unMute();
        target.setVolume(100);
      }
    }

    function postMsg(data) {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(JSON.stringify(data));
      }
    }

    function onYouTubeIframeAPIReady() {
      player = new YT.Player('player', {
        videoId: '${videoId}',
        playerVars: {
          'autoplay': ${isPlaying ? 1 : 0},
          'playsinline': 1,
          'controls': 0,
          'rel': 0,
          'modestbranding': 1,
          'disablekb': 1,
          'fs': 0,
          'iv_load_policy': 3,
          'cc_load_policy': 0,
          'showinfo': 0,
          'start': ${startTimeSec}
        },
        events: {
          'onReady': onPlayerReady,
          'onStateChange': onPlayerStateChange,
          'onError': onPlayerError
        }
      });
    }

    function onPlayerReady(event) {
      try {
        applyVolume(event.target);
      } catch(e) {}
      if (${isPlaying ? 'true' : 'false'}) {
        event.target.playVideo();
      }
      postMsg({ type: 'ready' });
    }

    function onPlayerStateChange(event) {
      if (event.data === YT.PlayerState.ENDED) {
        window.isKaraokePlaying = false;
        try {
          var p = document.getElementById('player');
          if (p) p.classList.add('hide-player');
          if (player && player.stopVideo) player.stopVideo();
        } catch(e) {}
        postMsg({ type: 'ended' });
      } else if (event.data === YT.PlayerState.PLAYING) {
        window.isKaraokePlaying = true;
        try {
          var p = document.getElementById('player');
          if (p) p.classList.remove('hide-player');
        } catch(e) {}
        postMsg({ type: 'playing' });
      } else if (event.data === YT.PlayerState.PAUSED) {
        if (window.isKaraokePlaying) {
          // A pause QueueMic did not ask for (backgrounding): resume, but give up when the system keeps pausing
          // (an incoming call, say) so the room state reports the pause instead of fighting it every 50 ms
          var now = Date.now();
          resumeAttempts = resumeAttempts.filter(function(t) { return now - t < RESUME_WINDOW_MS; });
          if (resumeAttempts.length < MAX_RESUME_ATTEMPTS) {
            resumeAttempts.push(now);
            setTimeout(function() {
              if (window.isKaraokePlaying && player && player.playVideo) {
                player.playVideo();
              }
            }, 50);
            return;
          }
        }
        postMsg({ type: 'paused' });
      } else if (event.data === YT.PlayerState.BUFFERING) {
        postMsg({ type: 'buffering' });
      }
    }

    function onPlayerError(event) {
      postMsg({ type: 'error', code: event.data });
    }

    window.playKaraoke = function() {
      window.isKaraokePlaying = true;
      if (player && player.playVideo) {
        try { applyVolume(player); } catch(e) {}
        player.playVideo();
      }
    };

    window.setKaraokeMuted = function(muted) {
      karaokeMuted = muted;
      if (player) {
        try { applyVolume(player); } catch(e) {}
      }
    };

    window.pauseKaraoke = function() {
      window.isKaraokePlaying = false;
      if (player && player.pauseVideo) {
        player.pauseVideo();
      }
    };

    window.seekKaraoke = function(seconds) {
      if (player && player.seekTo) {
        player.seekTo(seconds, true);
      }
    };

    setInterval(function() {
      if (player && typeof player.getCurrentTime === 'function') {
        var curr = Math.round((player.getCurrentTime() || 0) * 100) / 100;
        var dur = Math.floor(player.getDuration() || 0);
        postMsg({ type: 'timeupdate', currentTime: curr, duration: dur });
      }
    }, 500);
  </script>
</body>
</html>
`;

export const HostVideoPlayer: React.FC<HostVideoPlayerProps> = ({
  currentSong,
  playbackState,
  isFullscreen = false,
  onSongEnd,
  onPlaybackStateChange,
  onToggleFullscreen,
  onPlayPause,
  onSkip,
  onSeek,
  seekTarget,
  nextSong,
  onTimeUpdate,
  currentTimeSeconds = 0,
  durationSeconds = 0,
  syncAnchor = null,
  followHost = false,
  muted = false,
  onToggleMute,
  isPictureInPicture = false,
}) => {
  // The video only shows while it is really playing; otherwise our cover hides YouTube's own UI
  const [videoPhase, setVideoPhase] = useState<VideoPhase>('loading');
  const insets = useSafeAreaInsets();
  const webViewRef = useRef<WebView>(null);
  const webContainerRef = useRef<any>(null);
  const webPlayerRef = useRef<any>(null);
  const playerEventRef = useRef<(event: PlayerEvent) => void>(() => {});
  const revealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastResyncAtRef = useRef(0);
  const isBufferingRef = useRef(false);
  // Seconds to seek past the room position, learned from how long this device takes to resume after a seek
  const seekLeadRef = useRef(0.3);
  const awaitingSeekResultRef = useRef(false);
  const { width: screenWidth, height: screenHeight } = Dimensions.get('window');
  // Full-width 16:9, but never taller than 45% of the screen (landscape / TV)
  const playerHeight = Math.min(Math.round(screenWidth * (9 / 16)), Math.round(screenHeight * 0.45));

  const isPlaying = playbackState === 'playing';
  const progressPercent =
    durationSeconds > 0 ? Math.min(100, Math.max(0, (currentTimeSeconds / durationSeconds) * 100)) : 0;

  const videoId = currentSong?.song?.externalVideoId || (currentSong?.song as any)?.external_video_id || '';

  const [showFullscreenHud, setShowFullscreenHud] = useState(false);
  const [trackWidth, setTrackWidth] = useState(1);
  // Web: the browser refused unmuted autoplay, so the video runs muted until the user taps to unmute
  const [webAutoMuted, setWebAutoMuted] = useState(false);
  // Web host: never muted, so a blocked autoplay waits for a tap that starts it with sound instead
  const [webNeedsTap, setWebNeedsTap] = useState(false);
  const webAutoMutedRef = useRef(false);
  const webCheckTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const anchorForSong =
    syncAnchor && currentSong && syncAnchor.queueItemId === currentSong.id ? syncAnchor : null;
  const startSeconds = anchorForSong ? Math.max(0, Math.floor(getExpectedPosition(anchorForSong))) : 0;
  const playerStartRef = useRef({ autoplay: isPlaying, startSeconds });
  playerStartRef.current = { autoplay: isPlaying, startSeconds };
  // Read when a player is created or plays, so a new video starts with this device's current mute choice
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const followHostRef = useRef(followHost);
  followHostRef.current = followHost;
  // Read when a player is created, so a song that changes while in PiP still starts pinned to the top
  const pictureInPictureRef = useRef(isPictureInPicture);
  pictureInPictureRef.current = isPictureInPicture;

  // Built once per video — rebuilding it on play/pause or time changes would reload the WebView and restart the song
  const nativeHtml = useMemo(
    () => getYouTubeHtml(videoId, isPlaying, startSeconds, mutedRef.current, pictureInPictureRef.current),
    [videoId]
  );

  // Single control surface for both the web YT.Player and the native WebView player
  // Browsers refuse unmuted autoplay without a user gesture and the player then just sits there. Shortly after a
  // play request, check it really started: the host waits for a tap (never muted), guests retry muted (always allowed)
  const verifyWebPlayback = () => {
    if (webCheckTimerRef.current) clearTimeout(webCheckTimerRef.current);
    webCheckTimerRef.current = setTimeout(() => {
      const player = webPlayerRef.current;
      if (!player || !playerStartRef.current.autoplay) return;
      try {
        const state = player.getPlayerState();
        if (state === 1 || state === 3) return; // playing or buffering
        if (!followHostRef.current) {
          setWebNeedsTap(true);
          return;
        }
        player.mute();
        player.playVideo();
        webAutoMutedRef.current = true;
        setWebAutoMuted(true);
      } catch (err) {}
    }, 1500);
  };

  const sendCommand = (command: PlayerCommand, seconds: number = 0) => {
    if (Platform.OS === 'web') {
      const player = webPlayerRef.current;
      if (!player) return;
      try {
        if (command === 'play') {
          if (mutedRef.current || webAutoMutedRef.current) player.mute();
          else player.unMute();
          player.playVideo();
          verifyWebPlayback();
        } else if (command === 'pause') {
          player.pauseVideo();
        } else {
          player.seekTo(seconds, true);
        }
      } catch (e) {}
      return;
    }
    const js =
      command === 'play'
        ? 'window.playKaraoke && window.playKaraoke();'
        : command === 'pause'
          ? 'window.pauseKaraoke && window.pauseKaraoke();'
          : `window.seekKaraoke && window.seekKaraoke(${seconds});`;
    webViewRef.current?.injectJavaScript(`${js} true;`);
  };

  // Seek to where the room is when this player has drifted too far from it
  const resyncToRoom = (actualSeconds: number) => {
    // Only a live host report is worth chasing; song.started is anchored as 'buffering' until then
    if (!anchorForSong || anchorForSong.state !== 'playing' || !isPlaying || isBufferingRef.current) return;
    const expected = getExpectedPosition(anchorForSong);
    if (durationSeconds > 0 && expected >= durationSeconds) return;
    if (Date.now() - lastResyncAtRef.current < RESYNC_COOLDOWN_MS) return;

    const drift = expected - actualSeconds; // > 0: this player is behind the room
    if (awaitingSeekResultRef.current) {
      // Whatever lag is left after the last seek is how long this device buffers: lead future seeks by it
      seekLeadRef.current = Math.min(MAX_SEEK_LEAD_SECONDS, Math.max(0, seekLeadRef.current + drift));
      awaitingSeekResultRef.current = false;
    }
    if (Math.abs(drift) <= DRIFT_TOLERANCE_SECONDS) return;

    lastResyncAtRef.current = Date.now();
    awaitingSeekResultRef.current = true;
    sendCommand('seek', expected + seekLeadRef.current);
  };

  const clearRevealTimer = () => {
    if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
    revealTimerRef.current = null;
  };

  const handlePlayerEvent = (event: PlayerEvent) => {
    switch (event.type) {
      case 'ready':
        sendCommand(isPlaying ? 'play' : 'pause');
        break;
      case 'ended':
        clearRevealTimer();
        setVideoPhase('ended');
        onSongEnd?.();
        break;
      case 'buffering':
        isBufferingRef.current = true;
        break;
      case 'playing':
        isBufferingRef.current = false;
        if (followHost && !isPlaying) {
          sendCommand('pause');
          break;
        }
        if (!followHost && !isPlaying) onPlaybackStateChange?.('playing');
        if (videoPhase !== 'playing' && !revealTimerRef.current) {
          revealTimerRef.current = setTimeout(() => {
            revealTimerRef.current = null;
            setVideoPhase('playing');
          }, REVEAL_DELAY_MS);
        }
        break;
      case 'paused':
        clearRevealTimer();
        setVideoPhase('paused');
        if (followHost) {
          // A guest's video pausing in the background is wanted; only a pause on screen is put back in step
          if (isPlaying && AppState.currentState === 'active') sendCommand('play');
        } else if (isPlaying) {
          onPlaybackStateChange?.('paused');
        }
        break;
      case 'error':
        // 2 bad id, 5 HTML5 error, 100 not found/private, 101/150 owner blocked embedding
        console.warn(`⚠️ [YouTube Player Error] code=${(event as any).code} video=${videoId}`);
        break;
      case 'timeupdate':
        onTimeUpdate?.(event.currentTime, event.duration);
        if (followHost) resyncToRoom(event.currentTime);
        break;
    }
  };
  // YT.Player callbacks are bound once per video; route them to the latest render's handler
  playerEventRef.current = handlePlayerEvent;

  // Web: official YouTube IFrame API, so the web player reports its position just like the native WebView
  useEffect(() => {
    if (Platform.OS !== 'web' || !videoId) return;
    let cancelled = false;
    let pollTimer: ReturnType<typeof setInterval> | undefined;
    const container = webContainerRef.current;
    webAutoMutedRef.current = false;
    setWebAutoMuted(false);
    setWebNeedsTap(false);
    const emit = (event: PlayerEvent) => playerEventRef.current(event);

    loadYouTubeIframeApi().then((YT) => {
      if (cancelled || !container) return;
      const { autoplay, startSeconds: start } = playerStartRef.current;
      // YT.Player replaces its target node, so hand it one React does not own
      const target = document.createElement('div');
      container.appendChild(target);
      webPlayerRef.current = new YT.Player(target, {
        videoId,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: autoplay ? 1 : 0,
          playsinline: 1,
          controls: 0,
          rel: 0,
          modestbranding: 1,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          start,
          origin: window.location.origin,
        },
        events: {
          onReady: (e: any) => {
            try {
              if (mutedRef.current) {
                e.target.mute();
              } else {
                e.target.unMute();
                e.target.setVolume(100);
              }
            } catch (err) {}
            pollTimer = setInterval(() => {
              const player = webPlayerRef.current;
              if (!player || typeof player.getCurrentTime !== 'function') return;
              emit({
                type: 'timeupdate',
                currentTime: Math.round((player.getCurrentTime() || 0) * 100) / 100,
                duration: Math.floor(player.getDuration() || 0),
              });
            }, 500);
            // Taps never reach YouTube: no click-to-pause and no hover title/"More videos" overlays
            try {
              e.target.getIframe().style.pointerEvents = 'none';
            } catch (err) {}
            emit({ type: 'ready' });
            // Browsers refuse unmuted autoplay without a user gesture: if nothing started, retry muted
            // (always allowed) and offer a tap to unmute
            verifyWebPlayback();
          },
          onStateChange: (e: any) => {
            if (e.data === YT.PlayerState.PLAYING) setWebNeedsTap(false);
            if (e.data === YT.PlayerState.ENDED) emit({ type: 'ended' });
            else if (e.data === YT.PlayerState.PLAYING) emit({ type: 'playing' });
            else if (e.data === YT.PlayerState.PAUSED) emit({ type: 'paused' });
            else if (e.data === YT.PlayerState.BUFFERING) emit({ type: 'buffering' });
          },
          onError: (e: any) => emit({ type: 'error', code: e.data }),
        },
      });
    });

    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
      if (webCheckTimerRef.current) clearTimeout(webCheckTimerRef.current);
      try {
        webPlayerRef.current?.destroy();
      } catch (e) {}
      webPlayerRef.current = null;
      if (container) container.innerHTML = '';
    };
  }, [videoId]);

  // New video: cover up until it is actually playing, and forget the previous song's seek bookkeeping
  useEffect(() => {
    setVideoPhase('loading');
    isBufferingRef.current = false;
    awaitingSeekResultRef.current = false;
    return clearRevealTimer;
  }, [videoId]);

  // Auto-hide HUD controls after 4.5 seconds of inactivity in fullscreen (disabled in PiP)
  useEffect(() => {
    if (isPictureInPicture) {
      setShowFullscreenHud(false);
      return;
    }
    if (isFullscreen && showFullscreenHud) {
      const timer = setTimeout(() => {
        setShowFullscreenHud(false);
      }, 4500);
      return () => clearTimeout(timer);
    }
  }, [isFullscreen, showFullscreenHud, isPictureInPicture]);

  // Play/pause handler supporting both Mobile WebView and Web player
  useEffect(() => {
    sendCommand(isPlaying ? 'play' : 'pause');
  }, [isPlaying]);

  // The OS may attempt to pause WebView media while the app is backgrounded; keep playback running continuously
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        sendCommand(isPlaying ? 'play' : 'pause');
      } else if (nextAppState === 'background' && isPlaying && !followHost) {
        // Host minimized / switched apps: reinforce continuous playback. Guests are left to pause and save battery
        sendCommand('play');
      }
    });
    return () => subscription.remove();
  }, [isPlaying, followHost]);

  // Mute toggle: apply to whichever player is live (the native HTML is built once per video)
  useEffect(() => {
    if (Platform.OS === 'web') {
      const player = webPlayerRef.current;
      try {
        if (muted) {
          player?.mute();
        } else {
          player?.unMute();
          player?.setVolume(100);
        }
      } catch (e) {}
      return;
    }
    webViewRef.current?.injectJavaScript(`window.setKaraokeMuted && window.setKaraokeMuted(${muted ? 'true' : 'false'}); true;`);
  }, [muted]);

  // Toggled in place: rebuilding the HTML would reload the WebView and restart the song
  useEffect(() => {
    if (Platform.OS === 'web') return;
    webViewRef.current?.injectJavaScript(
      `document.body && document.body.classList.toggle('pip', ${isPictureInPicture ? 'true' : 'false'}); true;`
    );
  }, [isPictureInPicture]);

  // Support external seek target
  useEffect(() => {
    if (seekTarget !== null && seekTarget !== undefined) {
      sendCommand('seek', seekTarget);
    }
  }, [seekTarget]);

  const handleSkipPress = () => {
    triggerHaptic(HapticStyle.Medium);
    onSkip?.();
  };

  const handleTrackPress = (event: any) => {
    // Seeking is host-only; a guest seeking locally would just drift from the room
    if (!onSeek || durationSeconds <= 0 || trackWidth <= 0) return;
    const touchX = Math.max(0, Math.min(event.nativeEvent.locationX, trackWidth));
    const targetSeconds = Math.floor((touchX / trackWidth) * durationSeconds);
    sendCommand('seek', targetSeconds);
    onSeek(targetSeconds);
  };

  if (!currentSong) {
    return (
      <View style={[styles.container, isFullscreen && styles.fullscreenContainer]}>
        <View style={[styles.standbyScreen, isFullscreen && styles.fullscreenStandby]}>
          <View style={styles.standbyGlowCircle}>
            <Text style={styles.standbyIcon}>🎤</Text>
          </View>
          <Text style={styles.standbyTitle}>STAGE IS READY</Text>
          <Text style={styles.standbySubtitle}>Add songs to the QueueMic queue to start the show!</Text>
          {isFullscreen && onToggleFullscreen && (
            <TouchableOpacity onPress={onToggleFullscreen} style={styles.exitFullscreenBtnStandby}>
              <Text style={styles.exitFullscreenText}>⊡ Exit Fullscreen</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }

  const songTitle = currentSong.song?.title || 'Karaoke Track';
  const songArtist = currentSong.song?.artist || 'YouTube';
  const rawSinger = currentSong.singerName || (currentSong as any)?.singer_name || 'Singer';
  const singerName = String(rawSinger).toUpperCase();

  return (
    <View style={[styles.container, isFullscreen && styles.fullscreenContainer]}>
      {/* Video Viewport (Continuously Mounted Across Fullscreen Toggles) */}
      <View style={[styles.playerWrapper, isFullscreen ? styles.fullscreenPlayerWrapper : { height: playerHeight }]}>
        {Platform.OS === 'web' ? (
          // The YouTube IFrame API mounts its iframe inside this node (see the web player effect)
          <div
            style={{
              width: '100%',
              height: '100%',
              backgroundColor: '#000000',
              overflow: 'hidden',
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {/* A 16:9 window onto a taller player: YouTube's title bar, watermark and "More videos" strip sit in the
                extra height above and below the video, which is cropped away, so the video is never cut at the sides */}
            <div
              style={{
                width: isFullscreen ? 'min(100%, calc(100vh * 16 / 9))' : `min(100%, ${Math.round(playerHeight * (16 / 9))}px)`,
                aspectRatio: '16 / 9',
                position: 'relative',
                overflow: 'hidden',
                backgroundColor: '#000000',
              }}
            >
              <div
                ref={webContainerRef}
                style={{
                  width: '100%',
                  height: '150%',
                  position: 'absolute',
                  top: '-25%',
                  left: 0,
                  backgroundColor: '#000000',
                  pointerEvents: 'none',
                }}
              />
            </div>
          </div>
        ) : (
          <WebView
            ref={webViewRef}
            key={videoId}
            source={{
              html: nativeHtml,
              baseUrl: 'https://localhost',
            }}
            userAgent="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
            style={styles.webview}
            allowsInlineMediaPlayback={true}
            mediaPlaybackRequiresUserAction={false}
            javaScriptEnabled={true}
            domStorageEnabled={true}
            originWhitelist={['*']}
            mixedContentMode="always"
            allowsFullscreenVideo={true}
            scrollEnabled={false}
            androidLayerType="hardware"
            automaticallyAdjustContentInsets={false}
            injectedJavaScriptBeforeContentLoaded={followHost ? undefined : INJECTED_BG_PLAYBACK_JS}
            onMessage={(event) => {
              try {
                handlePlayerEvent(JSON.parse(event.nativeEvent.data));
              } catch (e) {}
            }}
          />
        )}

        {/* Tap shield: the video itself never reacts to taps — only our Play/Pause buttons control it.
            Fullscreen: a tap toggles the HUD. Normal mode or PiP: taps are simply swallowed. */}
        {isFullscreen && !isPictureInPicture ? (
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setShowFullscreenHud((prev) => !prev)}
          />
        ) : (
          <View style={StyleSheet.absoluteFill} />
        )}

        {/* Cover whenever the video isn't playing, so YouTube's title, pause and "More videos" screens never show */}
        {videoPhase !== 'playing' && (
          <View style={styles.loadingOverlay} pointerEvents="none">
            {videoPhase !== 'ended' && !isPlaying ? (
              <>
                <View style={styles.standbyGlowCircle}>
                  <Text style={styles.standbyIcon}>⏸</Text>
                </View>
                <Text style={styles.standbyTitle}>PAUSED</Text>
                <Text style={styles.standbySubtitle}>
                  {followHost ? 'Waiting for the host to resume' : 'Press play to continue the show'}
                </Text>
              </>
            ) : (
              <>
                <ActivityIndicator size="large" color={colors.secondary} />
                <Text style={styles.loadingText}>
                  {videoPhase === 'ended' ? 'Next song coming up...' : 'Tuning Karaoke Stage Stream...'}
                </Text>
              </>
            )}
          </View>
        )}

        {/* Web host: autoplay was blocked; this tap is the gesture that lets the video start with sound */}
        {Platform.OS === 'web' && webNeedsTap && (
          <View style={styles.unmutePromptWrap} pointerEvents="box-none">
            <TouchableOpacity
              onPress={() => {
                setWebNeedsTap(false);
                try {
                  webPlayerRef.current?.unMute();
                  webPlayerRef.current?.setVolume(100);
                  webPlayerRef.current?.playVideo();
                } catch (e) {}
              }}
              style={styles.listenToggle}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Tap to start the video"
            >
              <Text style={styles.listenToggleText}>▶ Tap to start</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Web: browser blocked sound-on autoplay; this tap is the gesture that allows unmuting */}
        {Platform.OS === 'web' && webAutoMuted && !muted && (
          <View style={styles.unmutePromptWrap} pointerEvents="box-none">
            <TouchableOpacity
              onPress={() => {
                webAutoMutedRef.current = false;
                setWebAutoMuted(false);
                try {
                  webPlayerRef.current?.unMute();
                  webPlayerRef.current?.setVolume(100);
                } catch (e) {}
              }}
              style={styles.listenToggle}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="Tap to unmute"
            >
              <Text style={styles.listenToggleText}>🔇 Tap to unmute</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Guests: this phone stays silent unless its owner asks to listen (only the host's TV is heard) */}
        {onToggleMute && (
          <TouchableOpacity
            onPress={onToggleMute}
            style={styles.listenToggle}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={muted ? 'Listen on this phone' : 'Mute this phone'}
          >
            <Text style={styles.listenToggleText}>{muted ? '🔇 Listen on this phone' : '🔊 Mute'}</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Floating Top HUD Bar (Fullscreen Mode on Tap, hidden in PiP) */}
      {isFullscreen && !isPictureInPicture && showFullscreenHud && (
        <View style={[styles.fullscreenTopHud, { top: Math.max(14, insets.top + 10) }]}>
          <View style={styles.singerBadge}>
            <View style={styles.liveIndicator} />
            <Text style={styles.singerTagText}>ON STAGE: {singerName}</Text>
          </View>
          <View style={styles.fullscreenSongMeta}>
            <Text style={styles.fullscreenSongTitle} numberOfLines={1}>
              {songTitle}
            </Text>
            <Text style={styles.fullscreenSongArtist} numberOfLines={1}>
              {songArtist}
            </Text>
          </View>
        </View>
      )}

      {/* Floating Bottom HUD Bar (Fullscreen Mode on Tap, hidden in PiP) */}
      {isFullscreen && !isPictureInPicture && showFullscreenHud && (
        <View style={[styles.fullscreenBottomHud, { bottom: Math.max(16, insets.bottom + 16) }]}>
          {/* Real-time Progress Bar */}
          <View style={styles.fullscreenProgressRow}>
            <Text style={styles.fullscreenTimeText}>{formatTime(currentTimeSeconds)}</Text>
            <TouchableOpacity
              style={styles.fullscreenTrackContainer}
              activeOpacity={0.9}
              onPress={handleTrackPress}
              onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
            >
              <View style={styles.fullscreenTrack}>
                <View style={[styles.fullscreenFill, { width: `${progressPercent}%` }]} />
              </View>
            </TouchableOpacity>
            <Text style={styles.fullscreenTimeText}>{durationSeconds > 0 ? formatTime(durationSeconds) : '--:--'}</Text>
          </View>

          <View style={styles.fullscreenBottomRow}>
            {nextSong ? (
              <View style={styles.fullscreenNextUpBadge}>
                <Text style={styles.nextUpLabel}>UP NEXT:</Text>
                <Text style={styles.nextUpSinger} numberOfLines={1}>
                  {nextSong.singerName || (nextSong as any).singer_name || 'Guest'}
                </Text>
                <Text style={styles.nextUpSongTitle} numberOfLines={1}>
                  • {nextSong.song?.title}
                </Text>
              </View>
            ) : (
              <View style={styles.fullscreenNextUpBadge}>
                <Text style={styles.nextUpEmptyText}>🎤 Scan QR to add the next song</Text>
              </View>
            )}

            <View style={styles.fullscreenControlsRow}>
              {onPlayPause && (
                <TouchableOpacity
                  onPress={onPlayPause}
                  style={[styles.miniPlayBtn, isPlaying ? styles.miniPauseBtn : styles.miniPlayBtnActive]}
                  activeOpacity={0.8}
                >
                  {isPlaying ? (
                    <Pause size={17} color="#FFFFFF" fill="#FFFFFF" strokeWidth={2} />
                  ) : (
                    <Play size={17} color="#FFFFFF" fill="#FFFFFF" strokeWidth={2} />
                  )}
                </TouchableOpacity>
              )}
              {onSkip && (
                <TouchableOpacity onPress={handleSkipPress} style={styles.miniSkipBtn} activeOpacity={0.7}>
                  <SkipForward size={14} color="#FFFFFF" fill="#FFFFFF" strokeWidth={2} />
                  <Text style={styles.miniSkipText}>Next</Text>
                </TouchableOpacity>
              )}
              {onToggleFullscreen && (
                <TouchableOpacity
                  onPress={onToggleFullscreen}
                  style={styles.exitFullscreenBottomBtn}
                  activeOpacity={0.7}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Minimize2 size={13} color="#FF8888" strokeWidth={2.5} />
                  <Text style={styles.exitFullscreenBottomText}>Exit</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      )}

      {/* Stage Bottom Glow Strip (Only in normal mode) */}
      {!isFullscreen && <View style={styles.bottomGlowStrip} />}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: '#000000',
    overflow: 'hidden',
  },
  fullscreenContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#000000',
    position: 'relative',
  },
  fullscreenPlayerWrapper: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#000000',
  },
  fullscreenTopHud: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(10, 10, 20, 0.85)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    zIndex: 10,
  },
  fullscreenSongMeta: {
    flex: 1,
    marginHorizontal: 12,
  },
  fullscreenSongTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  fullscreenSongArtist: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '500',
  },
  exitFullscreenBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  exitFullscreenBottomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.6)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  exitFullscreenBottomText: {
    color: '#FF8888',
    fontSize: 11,
    fontWeight: '800',
  },
  exitFullscreenBtnStandby: {
    marginTop: 20,
    backgroundColor: 'rgba(239, 68, 68, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.6)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  exitFullscreenText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  fullscreenBottomHud: {
    position: 'absolute',
    bottom: 16,
    left: 14,
    right: 14,
    backgroundColor: 'rgba(10, 10, 20, 0.9)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    zIndex: 10,
  },
  fullscreenProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  fullscreenTimeText: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  fullscreenTrackContainer: {
    flex: 1,
    paddingVertical: 6,
    justifyContent: 'center',
  },
  fullscreenTrack: {
    width: '100%',
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  fullscreenFill: {
    height: '100%',
    backgroundColor: colors.secondary,
    borderRadius: 2,
  },
  normalPlaybackBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(10, 10, 20, 0.95)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
    gap: 8,
  },
  normalTimeText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  normalTrackContainer: {
    flex: 1,
    paddingVertical: 6,
    justifyContent: 'center',
  },
  normalTrackBackground: {
    width: '100%',
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  normalTrackFill: {
    height: '100%',
    backgroundColor: colors.secondary,
    borderRadius: 2,
  },
  fullscreenBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fullscreenNextUpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  nextUpLabel: {
    color: colors.secondary,
    fontSize: 11,
    fontWeight: '900',
    marginRight: 6,
  },
  nextUpSinger: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  nextUpSongTitle: {
    color: colors.textMuted,
    fontSize: 12,
    marginLeft: 4,
    flex: 1,
  },
  nextUpEmptyText: {
    color: colors.textMuted,
    fontSize: 12,
  },
  fullscreenControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  miniPlayBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniPlayBtnActive: {
    backgroundColor: '#10B981',
  },
  miniPauseBtn: {
    backgroundColor: '#F43F5E',
  },
  miniPlayIcon: {
    fontSize: 16,
    color: '#FFFFFF',
  },
  miniSkipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  miniSkipIcon: {
    fontSize: 14,
    color: colors.text,
  },
  miniSkipText: {
    fontSize: 11,
    color: colors.text,
    fontWeight: '600',
  },
  topSingerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: 'rgba(15, 15, 25, 0.96)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  singerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.25)',
    borderWidth: 1,
    borderColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  liveIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.secondary,
    marginRight: 6,
  },
  singerTagText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 11,
    letterSpacing: 0.8,
  },
  songMeta: {
    flex: 1,
    alignItems: 'flex-end',
    marginLeft: 12,
  },
  songTitleText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  songArtistText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  playerWrapper: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: '#000000',
    position: 'relative',
  },
  webview: {
    flex: 1,
    backgroundColor: '#000000',
  },
  loadingOverlay: {
    ...(StyleSheet.absoluteFill as object),
    backgroundColor: '#05050A',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  listenToggle: {
    position: 'absolute',
    top: 10,
    right: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(10, 10, 15, 0.78)',
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  unmutePromptWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 12,
    alignItems: 'center',
  },
  listenToggleText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  bottomGlowStrip: {
    height: 2,
    width: '100%',
    backgroundColor: colors.secondary,
    opacity: 0.8,
  },
  standbyScreen: {
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#0A0A14',
  },
  fullscreenStandby: {
    flex: 1,
    height: '100%',
  },
  standbyGlowCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  standbyIcon: {
    fontSize: 32,
  },
  standbyTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 2,
  },
  standbySubtitle: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 6,
    textAlign: 'center',
  },
});
