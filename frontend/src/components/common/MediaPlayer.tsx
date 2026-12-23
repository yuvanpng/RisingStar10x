import { useEffect, useRef, useState } from 'react';
import { Lock, Pause, Play } from 'lucide-react';
import type { MediaType } from '../../types';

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
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement,
    options: {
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
    }
  } catch {
    return null;
  }
  return null;
}

function getYouTubeEmbedUrl(url: string): string | null {
  const id = getYouTubeVideoId(url);
  return id ? `https://www.youtube.com/embed/${id}?autoplay=1` : null;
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

function LockedYouTubePlayer({
  videoId,
  title,
  onVideoEnded
}: {
  videoId: string;
  title: string;
  onVideoEnded?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const lastAllowedTimeRef = useRef(0);
  const isPlayingRef = useRef(true);
  const onVideoEndedRef = useRef(onVideoEnded);
  onVideoEndedRef.current = onVideoEnded;
  const hasEndedRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [hasEnded, setHasEnded] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    lastAllowedTimeRef.current = 0;

    loadYouTubeIframeApi(() => {
      if (cancelled || !containerRef.current || !window.YT?.Player) return;

      const host = document.createElement('div');
      host.className = 'w-full h-full';
      containerRef.current.innerHTML = '';
      containerRef.current.appendChild(host);

      const player = new window.YT.Player(host, {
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
            player.playVideo();
          },
          onStateChange: (event) => {
            if (cancelled || !window.YT?.PlayerState) return;
            if (event.data === window.YT.PlayerState.PLAYING) {
              isPlayingRef.current = true;
              hasEndedRef.current = false;
              setIsPlaying(true);
              setHasEnded(false);
            } else if (event.data === window.YT.PlayerState.PAUSED) {
              isPlayingRef.current = false;
              setIsPlaying(false);
            } else if (event.data === window.YT.PlayerState.ENDED) {
              isPlayingRef.current = false;
              hasEndedRef.current = true;
              lastAllowedTimeRef.current = 0;
              setIsPlaying(false);
              setHasEnded(true);
              onVideoEndedRef.current?.();
            }
          }
        }
      });

      playerRef.current = player;
    });

    const guardInterval = window.setInterval(() => {
      const player = playerRef.current;
      if (!player || typeof player.getCurrentTime !== 'function') return;
      if (hasEndedRef.current || !isPlayingRef.current) return;
      const current = player.getCurrentTime();
      if (!Number.isFinite(current)) return;

      const diff = current - lastAllowedTimeRef.current;
      if (diff > 2.5 || diff < -1.0) {
        player.seekTo(lastAllowedTimeRef.current, true);
      } else {
        lastAllowedTimeRef.current = current;
      }
    }, 500);

    return () => {
      cancelled = true;
      window.clearInterval(guardInterval);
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
        lastAllowedTimeRef.current = 0;
        hasEndedRef.current = false;
        setHasEnded(false);
        player.seekTo(0, true);
      }
      player.playVideo();
    }
  };

  return (
    <div className="relative w-full h-full bg-black select-none">
      <div
        ref={containerRef}
        aria-label={title}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />
      <div
        onClick={togglePlayPause}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            togglePlayPause();
          }
        }}
        aria-label={isPlaying ? `Pause ${title}` : `Play ${title}`}
        className="absolute inset-0 z-10 cursor-pointer flex items-end justify-between p-3 bg-gradient-to-t from-black/55 via-transparent to-transparent"
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            togglePlayPause();
          }}
          disabled={!ready}
          className="inline-flex items-center gap-2 rounded-full bg-white/95 hover:bg-white text-[#111315] px-4 py-2 text-xs font-bold shadow-lg transition disabled:opacity-60"
        >
          {isPlaying ? (
            <>
              <Pause className="w-3.5 h-3.5 fill-current" /> Pause
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" /> {hasEnded ? 'Watch Again' : 'Play'}
            </>
          )}
        </button>

        <span className="inline-flex items-center gap-1 rounded-full bg-black/70 text-white/90 px-2.5 py-1 text-[10px] font-semibold backdrop-blur-sm">
          <Lock className="w-3 h-3 text-lime-300" /> Seek Locked
        </span>
      </div>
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
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastAllowedTimeRef = useRef(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [hasEnded, setHasEnded] = useState(false);

  const togglePlayPause = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      if (hasEnded) {
        lastAllowedTimeRef.current = 0;
        video.currentTime = 0;
        setHasEnded(false);
      }
      void video.play();
    } else {
      video.pause();
    }
  };

  return (
    <div className="relative w-full h-full bg-black select-none">
      <video
        ref={videoRef}
        src={videoUrl}
        poster={thumbnailUrl}
        autoPlay
        playsInline
        onContextMenu={(e) => e.preventDefault()}
        onPlay={() => {
          setIsPlaying(true);
          setHasEnded(false);
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          lastAllowedTimeRef.current = 0;
          setIsPlaying(false);
          setHasEnded(true);
          onVideoEnded?.();
        }}
        onTimeUpdate={() => {
          const video = videoRef.current;
          if (!video) return;
          if (Math.abs(video.currentTime - lastAllowedTimeRef.current) <= 1.5) {
            lastAllowedTimeRef.current = video.currentTime;
          }
        }}
        onSeeking={() => {
          const video = videoRef.current;
          if (!video) return;
          if (Math.abs(video.currentTime - lastAllowedTimeRef.current) > 1.5) {
            video.currentTime = lastAllowedTimeRef.current;
          }
        }}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />
      <div
        onClick={togglePlayPause}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            togglePlayPause();
          }
        }}
        aria-label={isPlaying ? `Pause ${title}` : `Play ${title}`}
        className="absolute inset-0 z-10 cursor-pointer flex items-end justify-between p-3 bg-gradient-to-t from-black/55 via-transparent to-transparent"
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            togglePlayPause();
          }}
          className="inline-flex items-center gap-2 rounded-full bg-white/95 hover:bg-white text-[#111315] px-4 py-2 text-xs font-bold shadow-lg transition"
        >
          {isPlaying ? (
            <>
              <Pause className="w-3.5 h-3.5 fill-current" /> Pause
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" /> {hasEnded ? 'Watch Again' : 'Play'}
            </>
          )}
        </button>

        <span className="inline-flex items-center gap-1 rounded-full bg-black/70 text-white/90 px-2.5 py-1 text-[10px] font-semibold backdrop-blur-sm">
          <Lock className="w-3 h-3 text-lime-300" /> Seek Locked
        </span>
      </div>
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
  const [playing, setPlaying] = useState(false);
  const hasVideo = mediaType === 'VIDEO' && !!videoUrl?.trim();
  const ytVideoId = hasVideo && videoUrl ? getYouTubeVideoId(videoUrl) : null;
  const ytEmbed = hasVideo && videoUrl ? getYouTubeEmbedUrl(videoUrl) : null;

  if (playing && hasVideo && videoUrl) {
    if (lockSeek && ytVideoId) {
      return (
        <div className={`relative w-full rounded-2xl overflow-hidden bg-black ${className}`}>
          <LockedYouTubePlayer videoId={ytVideoId} title={title} onVideoEnded={onVideoEnded} />
        </div>
      );
    }

    if (ytEmbed) {
      return (
        <div className={`relative w-full rounded-2xl overflow-hidden bg-black ${className}`}>
          <iframe
            src={ytEmbed}
            title={title}
            className="absolute inset-0 w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      );
    }

    if (lockSeek) {
      return (
        <div className={`relative w-full rounded-2xl overflow-hidden bg-black ${className}`}>
          <LockedNativeVideoPlayer
            videoUrl={videoUrl}
            thumbnailUrl={thumbnailUrl}
            title={title}
            onVideoEnded={onVideoEnded}
          />
        </div>
      );
    }

    return (
      <div className={`relative w-full rounded-2xl overflow-hidden bg-black ${className}`}>
        <video
          src={videoUrl}
          poster={thumbnailUrl}
          controls
          autoPlay
          onEnded={onVideoEnded}
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className={`relative rounded-2xl overflow-hidden bg-slate-900 ${className}`}>
      <img src={thumbnailUrl} alt={title} className="w-full h-full object-cover opacity-85" />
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
            Play Video
          </span>
        </button>
      ) : (
        <div className="absolute inset-0 bg-slate-950/30 flex flex-col items-center justify-center text-white pointer-events-none">
          <div className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center">
            <Play className="w-6 h-6 ml-0.5" />
          </div>
          <span className="mt-2.5 text-xs font-semibold uppercase tracking-wider bg-slate-950/50 px-3 py-1 rounded-full">
            Video coming soon
          </span>
        </div>
      )}
    </div>
  );
}
