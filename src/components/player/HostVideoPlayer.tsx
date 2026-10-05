import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Dimensions, TouchableOpacity } from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { KaraokeQueueItem, PlaybackState } from '../../types';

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
}

const formatTime = (totalSecs: number = 0) => {
  if (isNaN(totalSecs) || totalSecs < 0) return '00:00';
  const mins = Math.floor(totalSecs / 60);
  const secs = Math.floor(totalSecs % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

// Injected commands. They use helpers defined in injectedJS, with raw-<video> fallbacks
// in case the helpers are not ready yet.
const PLAY_JS = `
  (function() {
    window.__KARAOKE_SHOULD_PLAY = true;
    window.__KARAOKE_RESUME_COUNT = 0;
    if (window.__karaokePlay) { window.__karaokePlay(); }
    else { var v = document.querySelector('video'); if (v && v.paused) v.play().catch(function() {}); }
  })();
  true;
`;

const PAUSE_JS = `
  (function() {
    window.__KARAOKE_SHOULD_PLAY = false;
    if (window.__karaokePause) { window.__karaokePause(); }
    else { var v = document.querySelector('video'); if (v && !v.paused) v.pause(); }
  })();
  true;
`;

const seekJs = (seconds: number) => `
  (function() {
    var p = document.getElementById('movie_player');
    if (p && typeof p.seekTo === 'function') { p.seekTo(${seconds}, true); }
    else { var v = document.querySelector('video'); if (v) v.currentTime = ${seconds}; }
  })();
  true;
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
}) => {
  const [loading, setLoading] = useState(true);
  const insets = useSafeAreaInsets();
  const webViewRef = useRef<WebView>(null);
  const screenWidth = Dimensions.get('window').width;
  const playerHeight = Math.min(235, Math.round(screenWidth * (9 / 16)));

  const isPlaying = playbackState === 'playing';
  const progressPercent =
    durationSeconds > 0 ? Math.min(100, Math.max(0, (currentTimeSeconds / durationSeconds) * 100)) : 0;

  const videoId = currentSong?.song?.externalVideoId || (currentSong?.song as any)?.external_video_id || '';

  const [showFullscreenHud, setShowFullscreenHud] = useState(false);
  const [trackWidth, setTrackWidth] = useState(1);

  // Dismiss loading indicator with fallback timeout
  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      setLoading(false);
    }, 2500);
    return () => clearTimeout(timer);
  }, [videoId]);

  // Auto-hide HUD controls after 4.5 seconds of inactivity in fullscreen
  useEffect(() => {
    if (isFullscreen && showFullscreenHud) {
      const timer = setTimeout(() => {
        setShowFullscreenHud(false);
      }, 4500);
      return () => clearTimeout(timer);
    }
  }, [isFullscreen, showFullscreenHud]);

  // Play/pause through YouTube's own player API so its internal state machine stays in sync.
  // Calling video.play() directly leaves YouTube thinking it is paused, and it re-pauses the video.
  useEffect(() => {
    if (!webViewRef.current) return;
    webViewRef.current.injectJavaScript(isPlaying ? PLAY_JS : PAUSE_JS);
  }, [isPlaying]);

  // After a fullscreen toggle, re-assert the desired state a few times while the layout settles.
  useEffect(() => {
    if (!webViewRef.current) return;
    webViewRef.current.injectJavaScript(`
      (function() {
        window.__KARAOKE_RESUME_COUNT = 0;
        [150, 400, 800, 1400, 2200].forEach(function(d) {
          setTimeout(function() {
            if (window.__KARAOKE_SHOULD_PLAY && window.__karaokePlay) window.__karaokePlay();
          }, d);
        });
      })();
      true;
    `);
  }, [isFullscreen]);

  // Support external seek target
  useEffect(() => {
    if (seekTarget !== null && seekTarget !== undefined && webViewRef.current) {
      webViewRef.current.injectJavaScript(seekJs(seekTarget));
    }
  }, [seekTarget]);

  const handleTrackPress = (event: any) => {
    if (durationSeconds <= 0 || trackWidth <= 0) return;
    const touchX = Math.max(0, Math.min(event.nativeEvent.locationX, trackWidth));
    const targetSeconds = Math.floor((touchX / trackWidth) * durationSeconds);
    if (webViewRef.current) {
      webViewRef.current.injectJavaScript(seekJs(targetSeconds));
    }
    onSeek?.(targetSeconds);
  };

  if (!currentSong) {
    return (
      <View style={[styles.container, isFullscreen && styles.fullscreenContainer]}>
        <View style={[styles.standbyScreen, isFullscreen && styles.fullscreenStandby]}>
          <View style={styles.standbyGlowCircle}>
            <Text style={styles.standbyIcon}>🎤</Text>
          </View>
          <Text style={styles.standbyTitle}>STAGE IS READY</Text>
          <Text style={styles.standbySubtitle}>Add songs to the party queue to start the show!</Text>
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

  const cleanCss = `
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background: #000000 !important;
      overflow: hidden !important;
      width: 100vw !important;
      height: 100vh !important;
    }
    ytm-mobile-topbar-renderer,
    .ytm-mobile-topbar-renderer,
    header,
    #header-bar,
    .mobile-topbar-header,
    .ytm-app-promo,
    .app-promo-header,
    ytm-pivot-bar-renderer,
    .pivot-bar,
    .slim-video-metadata-header,
    .slim-video-information-renderer,
    ytm-single-column-watch-next-results-renderer-header,
    ytm-item-section-renderer,
    ytm-engagement-panel-section-list-renderer,
    ytm-comment-section-renderer,
    ytm-watch-metadata,
    .watch-below-the-player,
    ytm-compact-video-renderer,
    .related-items-container,
    #related,
    #comments,
    ytm-reel-shelf-renderer,
    .ytp-unmute,
    .ytm-unmute-button,
    .unmute-button,
    .ytp-unmute-inner,
    .ytp-unmute-box,
    .player-unmute-container,
    [aria-label*="unmute" i],
    [aria-label*="Unmute" i] {
      display: none !important;
      visibility: hidden !important;
      height: 0 !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }
    #player-container-id,
    #player,
    .player-container,
    .video-stream,
    video {
      position: fixed !important;
      top: 0 !important;
      left: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      max-height: 100vh !important;
      z-index: 999999 !important;
      object-fit: contain !important;
      background: #000000 !important;
      pointer-events: none !important;
    }
  `.replace(/\s+/g, ' ').trim();

  const jsBeforeLoad = `
    (function() {
      function injectStyle() {
        var root = document.head || document.documentElement;
        if (root && !document.getElementById('queuemic-clean-style')) {
          var style = document.createElement('style');
          style.id = 'queuemic-clean-style';
          style.setAttribute('type', 'text/css');
          style.textContent = ${JSON.stringify(cleanCss)};
          root.appendChild(style);
        }
      }
      injectStyle();
      document.addEventListener('DOMContentLoaded', injectStyle);
    })();
    true;
  `;

  const injectedJS = `
    (function() {
      window.__KARAOKE_SHOULD_PLAY = ${isPlaying ? 'true' : 'false'};

      // After the player is resized (e.g. leaving fullscreen) YouTube's own page code keeps calling
      // pauseVideo() several times a second, re-pausing every resume. The app is the only source of
      // truth for play/pause (YouTube's controls are not touchable), so a pause() while the app wants
      // playback is dropped. App pauses (PAUSE_JS) clear __KARAOKE_SHOULD_PLAY first and go through.
      if (!HTMLMediaElement.prototype.__karaokePauseGuarded) {
        HTMLMediaElement.prototype.__karaokePauseGuarded = true;
        var nativePause = HTMLMediaElement.prototype.pause;
        HTMLMediaElement.prototype.pause = function() {
          if (window.__KARAOKE_SHOULD_PLAY && !this.ended && document.visibilityState === 'visible') return;
          return nativePause.apply(this, arguments);
        };
      }

      function injectStyle() {
        var root = document.head || document.documentElement;
        if (root && !document.getElementById('queuemic-clean-style')) {
          var style = document.createElement('style');
          style.id = 'queuemic-clean-style';
          style.setAttribute('type', 'text/css');
          style.textContent = ${JSON.stringify(cleanCss)};
          root.appendChild(style);
        }
      }
      injectStyle();

      // Control through YouTube's player API; fall back to the raw <video> element.
      window.__karaokePlay = function() {
        var p = document.getElementById('movie_player');
        if (p && typeof p.playVideo === 'function') {
          p.playVideo();
        } else {
          var v = document.querySelector('video');
          if (v && v.paused) v.play().catch(function() {});
        }
      };
      window.__karaokePause = function() {
        var p = document.getElementById('movie_player');
        if (p && typeof p.pauseVideo === 'function') {
          p.pauseVideo();
        } else {
          var v = document.querySelector('video');
          if (v && !v.paused) v.pause();
        }
      };
      window.__KARAOKE_RESUME_COUNT = 0;
      setInterval(function() { window.__KARAOKE_RESUME_COUNT = 0; }, 4000);

      function monitorVideo() {
        var v = document.querySelector('video');
        if (v) {
          v.muted = false;
          v.volume = 1.0;
          if (window.__KARAOKE_SHOULD_PLAY) {
            window.__karaokePlay();
          }
          v.addEventListener('playing', function() {
            if (window.ReactNativeWebView) {
              window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'playing' }));
            }
          });
          // Any pause we did not ask for (layout change, YouTube internals) is resumed.
          v.addEventListener('pause', function() {
            if (v.ended || !window.__KARAOKE_SHOULD_PLAY) return;
            if (window.__KARAOKE_RESUME_COUNT < 6) {
              window.__KARAOKE_RESUME_COUNT++;
              setTimeout(function() {
                if (window.__KARAOKE_SHOULD_PLAY && v.paused) window.__karaokePlay();
              }, 150);
            } else if (window.ReactNativeWebView) {
              // Give up fighting; let the app show the real (paused) state.
              window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'paused' }));
            }
          });
          v.addEventListener('ended', function() {
            if (window.ReactNativeWebView) {
              window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ended' }));
            }
          });
          v.addEventListener('timeupdate', function() {
            if (window.ReactNativeWebView) {
              window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'timeupdate',
                currentTime: Math.floor(v.currentTime),
                duration: Math.floor(v.duration || 0),
              }));
            }
          });
        } else {
          setTimeout(monitorVideo, 300);
        }
      }
      monitorVideo();

      setInterval(function() {
        // Auto-skip ads if present
        var skip = document.querySelector('.ytp-ad-skip-button, .ytp-ad-skip-button-modern, .ytm-ad-skip-button');
        if (skip) {
          skip.click();
        }
        // Direct unmute safety check
        var v = document.querySelector('video');
        if (v && v.muted) {
          v.muted = false;
          v.volume = 1.0;
        }
      }, 1500);
    })();
    true;
  `;

  return (
    <View style={[styles.container, isFullscreen && styles.fullscreenContainer]}>
      {/* Sleek Stage Header Bar (Only in normal mode) */}
      {!isFullscreen && (
        <View style={styles.topSingerBanner}>
          <View style={styles.singerBadge}>
            <View style={styles.liveIndicator} />
            <Text style={styles.singerTagText}>ON STAGE: {singerName}</Text>
          </View>
          <View style={styles.songMeta}>
            <Text style={styles.songTitleText} numberOfLines={1}>
              {songTitle}
            </Text>
            <Text style={styles.songArtistText} numberOfLines={1}>
              {songArtist}
            </Text>
          </View>
        </View>
      )}

      {/* Video Viewport (Continuously Mounted Across Fullscreen Toggles) */}
      <View style={[styles.playerWrapper, isFullscreen ? styles.fullscreenPlayerWrapper : { height: playerHeight }]}>
        <WebView
          ref={webViewRef}
          key={videoId}
          source={{
            uri: `https://m.youtube.com/watch?v=${videoId}&playsinline=1&autoplay=1`,
          }}
          style={styles.webview}
          allowsInlineMediaPlayback={true}
          mediaPlaybackRequiresUserAction={false}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          originWhitelist={['*']}
          mixedContentMode="always"
          allowsFullscreenVideo={true}
          scrollEnabled={false}
          injectedJavaScriptBeforeContentLoaded={jsBeforeLoad}
          injectedJavaScript={injectedJS}
          onMessage={(event) => {
            try {
              const msg = JSON.parse(event.nativeEvent.data);
              if (msg.type === 'ended') {
                console.log('🏁 [YouTube Stage]: Song completed -> Next singer');
                onSongEnd?.();
              } else if (msg.type === 'playing') {
                setLoading(false);
                if (!isPlaying) onPlaybackStateChange?.('playing');
              } else if (msg.type === 'paused') {
                if (isPlaying) onPlaybackStateChange?.('paused');
              } else if (msg.type === 'timeupdate') {
                setLoading(false);
                onTimeUpdate?.(msg.currentTime, msg.duration);
              }
            } catch (e) {}
          }}
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
        />

        {/* Full-Screen Tap Layer: Tapping Video only toggles HUD, NEVER pauses/plays */}
        {isFullscreen ? (
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setShowFullscreenHud((prev) => !prev)}
          />
        ) : (
          <View style={StyleSheet.absoluteFill} pointerEvents="box-none" />
        )}

        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={colors.secondary} />
            <Text style={styles.loadingText}>Tuning Karaoke Stage Stream...</Text>
          </View>
        )}
      </View>

      {/* Floating Top HUD Bar (Fullscreen Mode on Tap) */}
      {isFullscreen && showFullscreenHud && (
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

      {/* Floating Bottom HUD Bar (Fullscreen Mode on Tap) */}
      {isFullscreen && showFullscreenHud && (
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
                  <Text style={styles.miniPlayIcon}>{isPlaying ? '⏸' : '▶'}</Text>
                </TouchableOpacity>
              )}
              {onSkip && (
                <TouchableOpacity onPress={onSkip} style={styles.miniSkipBtn} activeOpacity={0.7}>
                  <Text style={styles.miniSkipIcon}>⏭</Text>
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
                  <Text style={styles.exitFullscreenBottomText}>⊡ Exit</Text>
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
    backgroundColor: '#05050A',
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.4)',
    marginBottom: 12,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 8,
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
    backgroundColor: colors.success,
  },
  miniPauseBtn: {
    backgroundColor: colors.primary,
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
