import { useEffect, useRef, useState } from 'react';
import {
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX
} from 'lucide-react';
import type { MediaType } from '../../types';
import { resolveMediaUrl } from '../../utils/mediaUrl';
import { useLanguage } from '../../context/LanguageContext';

interface MediaPlayerProps {
  mediaType: MediaType;
  thumbnailUrl: string;
  videoUrl?: string | null;
  title: string;
  className?: string;
  lockSeek?: boolean;
  onVideoEnded?: () => void;
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setVolume: (volume: number) => void;
  setPlaybackRate: (suggestedRate: number) => void;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement,
    options: {
      host?: string;
      videoId: string;
      playerVars?: Record<string, number | string>;
      events?: {
        onReady?: () => void;
        onStateChange?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
    __ytApiCallbacks?: Array<() => void>;
  }
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];

function formatTime(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '0:00';
  const secs = Math.floor(totalSeconds);
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

function getYouTubeVideoId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.slice(1).split('/')[0];
      return id || null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) return v;
      if (parsed.pathname.startsWith('/embed/')) {
        return parsed.pathname.replace('/embed/', '').split('/')[0] || null;
      }
      if (parsed.pathname.startsWith('/shorts/')) {
        return parsed.pathname.replace('/shorts/', '').split('/')[0] || null;
      }
      if (parsed.pathname.startsWith('/live/')) {
        return parsed.pathname.replace('/live/', '').split('/')[0] || null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function getYouTubeEmbedUrl(url: string): string | null {
  const id = getYouTubeVideoId(url);
  return id ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1` : null;
}

function loadYouTubeIframeApi(onReady: () => void) {
  if (window.YT?.Player) {
    onReady();
    return;
  }
  window.__ytApiCallbacks = window.__ytApiCallbacks || [];
  window.__ytApiCallbacks.push(onReady);

  if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      const callbacks = window.__ytApiCallbacks || [];
      window.__ytApiCallbacks = [];
      callbacks.forEach((cb) => cb());
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    document.head.appendChild(script);
  }
}

function useFullscreenToggle(targetRef: React.RefObject<HTMLDivElement | null>) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === targetRef.current);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [targetRef]);

  const toggleFullscreen = async () => {
    const el = targetRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen errors if blocked by browser policy
    }
  };

  return { isFullscreen, toggleFullscreen };
}

interface ProtectedControlsOverlayProps {
  title: string;
  ready: boolean;
  isPlaying: boolean;
  hasEnded: boolean;
  currentTime: number;
  duration: number;
  maxWatchedTime?: number;
  lockSeek?: boolean;
  isMuted: boolean;
  volume: number;
  playbackRate: number;
  isFullscreen: boolean;
  onTogglePlayPause: () => void;
  onSeekTo: (seconds: number) => void;
  onSeekBy: (deltaSeconds: number) => void;
  onToggleMute: () => void;
  onVolumeChange: (volume: number) => void;
  onCycleSpeed: () => void;
  onToggleFullscreen: () => void;
}

function ProtectedControlsOverlay({
  title,
  ready,
  isPlaying,
  hasEnded,
  currentTime,
  duration,
  maxWatchedTime = 0,
  lockSeek = false,
  isMuted,
  volume,
  playbackRate,
  isFullscreen,
  onTogglePlayPause,
  onSeekTo,
  onSeekBy,
  onToggleMute,
  onVolumeChange,
  onCycleSpeed,
  onToggleFullscreen
}: ProtectedControlsOverlayProps) {
  const { t } = useLanguage();
  const safeDuration = duration > 0 ? duration : 0;
  const safeCurrent = Math.min(currentTime, safeDuration || currentTime);
  const canSeekForward = !lockSeek || currentTime < maxWatchedTime - 0.5;

  return (
    <div
      onClick={onTogglePlayPause}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          onTogglePlayPause();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          onSeekBy(10);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          onSeekBy(-10);
        }
      }}
      aria-label={isPlaying ? `Pause ${title}` : `Play ${title}`}
      className="absolute inset-0 z-20 cursor-pointer flex flex-col justify-between p-3 bg-gradient-to-t from-black/80 via-transparent to-black/30"
    >
      <div className="flex items-center justify-end">
        <span className="inline-flex items-center gap-1 rounded-full bg-black/70 text-white/90 px-2.5 py-1 text-[10px] font-semibold backdrop-blur-sm">
          <Lock className="w-3 h-3 text-lime-300" /> {t('media.protectedPlayer')}
        </span>
      </div>

      <div
        onClick={(e) => e.stopPropagation()}
        className="space-y-2 cursor-default"
      >
        {/* Interactive Time Scrub Bar */}
        <div className="flex items-center gap-2.5">
          <span className="text-[11px] font-mono font-semibold text-white/95 tabular-nums min-w-[40px]">
            {formatTime(safeCurrent)}
          </span>
          <input
            type="range"
            min={0}
            max={safeDuration || 100}
            step={0.5}
            value={safeDuration ? safeCurrent : 0}
            disabled={!ready || !safeDuration}
            onChange={(e) => {
              const requested = Number(e.target.value);
              onSeekTo(lockSeek ? Math.min(requested, maxWatchedTime) : requested);
            }}
            aria-label="Seek video timeline"
            className="w-full h-1.5 rounded-full accent-lime-400 cursor-pointer bg-white/30"
          />
          <span className="text-[11px] font-mono font-semibold text-white/80 tabular-nums min-w-[40px] text-right">
            {formatTime(safeDuration)}
          </span>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onTogglePlayPause}
              disabled={!ready}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/95 hover:bg-white text-[#111315] px-3.5 py-1.5 text-xs font-bold shadow-lg transition disabled:opacity-60"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 fill-current" /> {t('media.pause')}
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" /> {hasEnded ? t('media.watchAgain') : t('media.play')}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onSeekBy(-10)}
              disabled={!ready}
              aria-label="Back 10 seconds"
              className="inline-flex items-center gap-1 rounded-full bg-black/70 hover:bg-black/90 text-white px-2.5 py-1.5 text-xs font-semibold backdrop-blur-sm transition disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" /> 10s
            </button>

            <button
              type="button"
              onClick={() => onSeekBy(10)}
              disabled={!ready || !canSeekForward}
              aria-label="Forward 10 seconds"
              title={!canSeekForward ? 'Watch the video to unlock seeking forward' : 'Forward 10 seconds'}
              className="inline-flex items-center gap-1 rounded-full bg-black/70 hover:bg-black/90 text-white px-2.5 py-1.5 text-xs font-semibold backdrop-blur-sm transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              10s <RotateCw className="w-3.5 h-3.5" />
            </button>

            <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-black/70 px-2.5 py-1.5 backdrop-blur-sm">
              <button
                type="button"
                onClick={onToggleMute}
                disabled={!ready}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                className="text-white hover:text-lime-300 transition"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-3.5 h-3.5" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={isMuted ? 0 : volume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                aria-label="Volume"
                className="w-16 h-1 accent-lime-400 cursor-pointer"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleMute}
              disabled={!ready}
              aria-label={isMuted ? 'Unmute' : 'Mute'}
              className="sm:hidden inline-flex items-center justify-center rounded-full bg-black/70 hover:bg-black/90 text-white p-1.5 backdrop-blur-sm transition"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-3.5 h-3.5" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={onCycleSpeed}
              disabled={!ready}
              aria-label="Playback speed"
              className="rounded-full bg-black/70 hover:bg-black/90 text-white px-2.5 py-1.5 text-[11px] font-bold backdrop-blur-sm transition disabled:opacity-50"
            >
              {playbackRate}x
            </button>

            <button
              type="button"
              onClick={onToggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="inline-flex items-center justify-center rounded-full bg-black/70 hover:bg-black/90 text-white p-1.5 backdrop-blur-sm transition"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function LockedYouTubePlayer({
  videoId,
  title,
  onVideoEnded
}: {
  videoId: string;
  title: string;
  onVideoEnded?: () => void;
}) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const onVideoEndedRef = useRef(onVideoEnded);
  onVideoEndedRef.current = onVideoEnded;

  const [isPlaying, setIsPlaying] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [ready, setReady] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [maxWatchedTime, setMaxWatchedTime] = useState(0);
  const maxWatchedRef = useRef(0);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(100);
  const [playbackRate, setPlaybackRate] = useState(1);
  const { isFullscreen, toggleFullscreen } = useFullscreenToggle(wrapperRef);

  useEffect(() => {
    let cancelled = false;
    setCurrentTime(0);
    setDuration(0);
    setMaxWatchedTime(0);
    maxWatchedRef.current = 0;

    loadYouTubeIframeApi(() => {
      if (cancelled || !containerRef.current || !window.YT?.Player) return;

      const host = document.createElement('div');
      host.className = 'w-full h-full';
      containerRef.current.innerHTML = '';
      containerRef.current.appendChild(host);

      const player = new window.YT.Player(host, {
        host: 'https://www.youtube-nocookie.com',
        videoId,
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          rel: 0,
          modestbranding: 1,
          playsinline: 1
        },
        events: {
          onReady: () => {
            if (cancelled) return;
            setReady(true);
            const dur = player.getDuration();
            if (Number.isFinite(dur) && dur > 0) setDuration(dur);
            player.playVideo();
          },
          onStateChange: (event) => {
            if (cancelled || !window.YT?.PlayerState) return;
            if (event.data === window.YT.PlayerState.PLAYING) {
              setIsPlaying(true);
              setHasEnded(false);
              const dur = player.getDuration();
              if (Number.isFinite(dur) && dur > 0) setDuration(dur);
            } else if (event.data === window.YT.PlayerState.PAUSED) {
              setIsPlaying(false);
            } else if (event.data === window.YT.PlayerState.ENDED) {
              const dur = player.getDuration();
              if (Number.isFinite(dur) && dur > 0 && maxWatchedRef.current < dur - 2.5) {
                player.seekTo(maxWatchedRef.current, true);
                setCurrentTime(maxWatchedRef.current);
                return;
              }
              setIsPlaying(false);
              setHasEnded(true);
              if (Number.isFinite(dur) && dur > maxWatchedRef.current) {
                maxWatchedRef.current = dur;
                setMaxWatchedTime(dur);
              }
              onVideoEndedRef.current?.();
            }
          }
        }
      });

      playerRef.current = player;
    });

    const syncInterval = window.setInterval(() => {
      const player = playerRef.current;
      if (!player || typeof player.getCurrentTime !== 'function') return;
      const cur = player.getCurrentTime();
      const dur = player.getDuration();
      if (Number.isFinite(dur) && dur > 0) setDuration(dur);
      if (Number.isFinite(cur)) {
        if (cur > maxWatchedRef.current) {
          if (cur - maxWatchedRef.current <= 3) {
            maxWatchedRef.current = cur;
            setMaxWatchedTime(cur);
          } else {
            player.seekTo(maxWatchedRef.current, true);
            setCurrentTime(maxWatchedRef.current);
            return;
          }
        }
        setCurrentTime(cur);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearInterval(syncInterval);
      try {
        playerRef.current?.destroy();
      } catch {
        // Ignore cleanup errors from unmounted iframe
      }
      playerRef.current = null;
    };
  }, [videoId]);

  const togglePlayPause = () => {
    const player = playerRef.current;
    if (!player || !ready) return;
    if (isPlaying) {
      player.pauseVideo();
    } else {
      if (hasEnded) {
        setHasEnded(false);
        setCurrentTime(0);
        player.seekTo(0, true);
      }
      player.playVideo();
    }
  };

  const seekTo = (seconds: number) => {
    const player = playerRef.current;
    if (!player || !ready) return;
    const maxTarget = duration > 0 ? Math.max(0, duration - 0.5) : seconds;
    const target = Math.max(0, Math.min(maxTarget, maxWatchedRef.current, seconds));
    setHasEnded(false);
    setCurrentTime(target);
    player.seekTo(target, true);
  };

  const seekBy = (deltaSeconds: number) => {
    const player = playerRef.current;
    if (!player || !ready) return;
    const cur = typeof player.getCurrentTime === 'function' ? player.getCurrentTime() : currentTime;
    seekTo((Number.isFinite(cur) ? cur : currentTime) + deltaSeconds);
  };

  const toggleMute = () => {
    const player = playerRef.current;
    if (!player || !ready) return;
    if (isMuted) {
      player.unMute();
      setIsMuted(false);
      if (volume === 0) {
        player.setVolume(100);
        setVolume(100);
      }
    } else {
      player.mute();
      setIsMuted(true);
    }
  };

  const handleVolumeChange = (nextVol: number) => {
    const player = playerRef.current;
    if (!player || !ready) return;
    setVolume(nextVol);
    player.setVolume(nextVol);
    if (nextVol === 0) {
      player.mute();
      setIsMuted(true);
    } else if (isMuted) {
      player.unMute();
      setIsMuted(false);
    }
  };

  const cycleSpeed = () => {
    const player = playerRef.current;
    if (!player || !ready) return;
    const idx = SPEED_OPTIONS.indexOf(playbackRate);
    const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setPlaybackRate(next);
    player.setPlaybackRate(next);
  };

  return (
    <div
      ref={wrapperRef}
      onContextMenu={(e) => e.preventDefault()}
      className="relative w-full h-full bg-black select-none"
    >
      <div
        ref={containerRef}
        aria-label={title}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />
      <ProtectedControlsOverlay
        title={title}
        ready={ready}
        isPlaying={isPlaying}
        hasEnded={hasEnded}
        currentTime={currentTime}
        duration={duration}
        maxWatchedTime={maxWatchedTime}
        lockSeek
        isMuted={isMuted}
        volume={volume}
        playbackRate={playbackRate}
        isFullscreen={isFullscreen}
        onTogglePlayPause={togglePlayPause}
        onSeekTo={seekTo}
        onSeekBy={seekBy}
        onToggleMute={toggleMute}
        onVolumeChange={handleVolumeChange}
        onCycleSpeed={cycleSpeed}
        onToggleFullscreen={() => void toggleFullscreen()}
      />
    </div>
  );
}

function LockedNativeVideoPlayer({
  videoUrl,
  thumbnailUrl,
  title,
  onVideoEnded
}: {
  videoUrl: string;
  thumbnailUrl: string;
  title: string;
  onVideoEnded?: () => void;
}) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [hasEnded, setHasEnded] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [maxWatchedTime, setMaxWatchedTime] = useState(0);
  const maxWatchedRef = useRef(0);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(100);
  const [playbackRate, setPlaybackRate] = useState(1);
  const { isFullscreen, toggleFullscreen } = useFullscreenToggle(wrapperRef);

  useEffect(() => {
    setCurrentTime(0);
    setDuration(0);
    setMaxWatchedTime(0);
    maxWatchedRef.current = 0;
    setHasEnded(false);
  }, [videoUrl]);

  const togglePlayPause = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      if (hasEnded) {
        video.currentTime = 0;
        setHasEnded(false);
      }
      void video.play();
    } else {
      video.pause();
    }
  };

  const seekTo = (seconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    const maxTarget = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : seconds;
    const target = Math.max(0, Math.min(maxTarget, maxWatchedRef.current, seconds));
    setHasEnded(false);
    setCurrentTime(target);
    video.currentTime = target;
  };

  const seekBy = (deltaSeconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    seekTo(video.currentTime + deltaSeconds);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && volume === 0) {
      video.volume = 1;
      setVolume(100);
    }
  };

  const handleVolumeChange = (nextVol: number) => {
    const video = videoRef.current;
    if (!video) return;
    setVolume(nextVol);
    video.volume = nextVol / 100;
    video.muted = nextVol === 0;
    setIsMuted(nextVol === 0);
  };

  const cycleSpeed = () => {
    const video = videoRef.current;
    if (!video) return;
    const idx = SPEED_OPTIONS.indexOf(playbackRate);
    const next = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setPlaybackRate(next);
    video.playbackRate = next;
  };

  return (
    <div
      ref={wrapperRef}
      onContextMenu={(e) => e.preventDefault()}
      className="relative w-full h-full bg-black select-none"
    >
      <video
        ref={videoRef}
        src={videoUrl}
        poster={thumbnailUrl}
        autoPlay
        playsInline
        onContextMenu={(e) => e.preventDefault()}
        onLoadedMetadata={() => {
          const video = videoRef.current;
          if (video && Number.isFinite(video.duration)) setDuration(video.duration);
        }}
        onPlay={() => {
          setIsPlaying(true);
          setHasEnded(false);
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          const video = videoRef.current;
          if (
            video &&
            Number.isFinite(video.duration) &&
            video.duration > 0 &&
            maxWatchedRef.current < video.duration - 2.5
          ) {
            video.currentTime = maxWatchedRef.current;
            setCurrentTime(maxWatchedRef.current);
            return;
          }
          setIsPlaying(false);
          setHasEnded(true);
          if (video && Number.isFinite(video.duration) && video.duration > maxWatchedRef.current) {
            maxWatchedRef.current = video.duration;
            setMaxWatchedTime(video.duration);
          }
          onVideoEnded?.();
        }}
        onTimeUpdate={() => {
          const video = videoRef.current;
          if (!video) return;
          if (Number.isFinite(video.duration) && video.duration > 0) setDuration(video.duration);
          const cur = video.currentTime;
          if (cur > maxWatchedRef.current) {
            if (cur - maxWatchedRef.current <= 3) {
              maxWatchedRef.current = cur;
              setMaxWatchedTime(cur);
            } else {
              video.currentTime = maxWatchedRef.current;
              setCurrentTime(maxWatchedRef.current);
              return;
            }
          }
          setCurrentTime(cur);
        }}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />
      <ProtectedControlsOverlay
        title={title}
        ready
        isPlaying={isPlaying}
        hasEnded={hasEnded}
        currentTime={currentTime}
        duration={duration}
        maxWatchedTime={maxWatchedTime}
        lockSeek
        isMuted={isMuted}
        volume={volume}
        playbackRate={playbackRate}
        isFullscreen={isFullscreen}
        onTogglePlayPause={togglePlayPause}
        onSeekTo={seekTo}
        onSeekBy={seekBy}
        onToggleMute={toggleMute}
        onVolumeChange={handleVolumeChange}
        onCycleSpeed={cycleSpeed}
        onToggleFullscreen={() => void toggleFullscreen()}
      />
    </div>
  );
}

export function MediaPlayer({
  mediaType,
  thumbnailUrl,
  videoUrl,
  title,
  className = 'h-64',
  lockSeek = false,
  onVideoEnded
}: MediaPlayerProps) {
  const { t } = useLanguage();
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setPlaying(false);
  }, [videoUrl]);
  const resolvedThumbnailUrl = resolveMediaUrl(thumbnailUrl);
  const hasVideo = mediaType === 'VIDEO' && !!videoUrl?.trim();
  const ytVideoId = hasVideo && videoUrl ? getYouTubeVideoId(videoUrl) : null;
  const ytEmbed = hasVideo && videoUrl ? getYouTubeEmbedUrl(videoUrl) : null;
  const showActiveVideo = playing && hasVideo && !!videoUrl;

  let content: JSX.Element;
  if (showActiveVideo && videoUrl) {
    if (lockSeek && ytVideoId) {
      content = <LockedYouTubePlayer videoId={ytVideoId} title={title} onVideoEnded={onVideoEnded} />;
    } else if (ytEmbed) {
      content = (
        <iframe
          src={ytEmbed}
          title={title}
          className="absolute inset-0 w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      );
    } else if (lockSeek) {
      content = (
        <LockedNativeVideoPlayer
          videoUrl={videoUrl}
          thumbnailUrl={resolvedThumbnailUrl}
          title={title}
          onVideoEnded={onVideoEnded}
        />
      );
    } else {
      content = (
        <video
          src={videoUrl}
          poster={resolvedThumbnailUrl}
          controls
          autoPlay
          onEnded={onVideoEnded}
          className="absolute inset-0 w-full h-full object-cover"
        />
      );
    }
  } else {
    content = (
      <>
        <img src={resolvedThumbnailUrl} alt={title} className="w-full h-full object-cover opacity-85" />
        {hasVideo ? (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`Play video: ${title}`}
            className="absolute inset-0 bg-slate-950/35 hover:bg-slate-950/45 transition flex flex-col items-center justify-center text-white cursor-pointer"
          >
            <div className="w-14 h-14 rounded-full bg-white text-slate-900 flex items-center justify-center shadow-xl">
              <Play className="w-6 h-6 ml-0.5" />
            </div>
            <span className="mt-2.5 text-xs font-semibold uppercase tracking-wider bg-slate-950/60 px-3 py-1 rounded-full">
              {t('media.playVideo')}
            </span>
          </button>
        ) : (
          <div className="absolute inset-0 bg-slate-950/30 flex flex-col items-center justify-center text-white pointer-events-none">
            <div className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center">
              <Play className="w-6 h-6 ml-0.5" />
            </div>
            <span className="mt-2.5 text-xs font-semibold uppercase tracking-wider bg-slate-950/50 px-3 py-1 rounded-full">
              {t('media.videoComingSoon')}
            </span>
          </div>
        )}
      </>
    );
  }

  return (
    <div
      className={`relative w-full rounded-2xl overflow-hidden border-2 border-[#111315] ${
        showActiveVideo ? 'bg-black' : 'bg-slate-900'
      } ${className}`}
    >
      {content}
    </div>
  );
}
