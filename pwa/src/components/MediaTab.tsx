'use client';

import { useEffect, useRef, useState } from 'react';
import { Headphones, Pause, Play, RotateCcw, RotateCw, Video } from 'lucide-react';
import { createDemoAudioBlobUrl } from '@/lib/demoData';
import { resolveMediaBlobUrl } from '@/lib/googleDrive';
import type { MediaTrack } from '@/lib/types';

interface MediaTabProps {
  tracks: MediaTrack[];
  accessToken: string | null;
  isDemoMode: boolean;
  audioPositions: Record<string, number>;
  onSavePosition: (slug: string, seconds: number) => void;
  onLogMinutes: (minutes: number) => void;
}

const SPEEDS = [1, 1.25, 1.5, 2] as const;

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function MediaTab({
  tracks,
  accessToken,
  isDemoMode,
  audioPositions,
  onSavePosition,
  onLogMinutes,
}: MediaTabProps) {
  const mediaRef = useRef<HTMLAudioElement | HTMLVideoElement | null>(null);
  const [activeTrack, setActiveTrack] = useState<MediaTrack | null>(tracks[0] ?? null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (!activeTrack && tracks.length > 0) {
      setActiveTrack(tracks[0]);
    }
  }, [tracks, activeTrack]);

  useEffect(() => {
    let revokedUrl: string | null = null;
    let cancelled = false;

    async function loadTrack() {
      if (!activeTrack) return;
      setLoading(true);
      setError(null);
      setPlaying(false);

      try {
        let url: string;
        if (activeTrack.demoAudio || isDemoMode) {
          url = createDemoAudioBlobUrl();
        } else if (activeTrack.driveFileId) {
          url = await resolveMediaBlobUrl(activeTrack.driveFileId, accessToken);
        } else {
          throw new Error('No audio source available for this track.');
        }

        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }
        revokedUrl = url;
        setBlobUrl(url);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load media track.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadTrack();

    return () => {
      cancelled = true;
      if (revokedUrl) URL.revokeObjectURL(revokedUrl);
    };
  }, [activeTrack, accessToken, isDemoMode]);

  useEffect(() => {
    const el = mediaRef.current;
    if (!el) return;
    el.playbackRate = speed;
  }, [speed, blobUrl]);

  useEffect(() => {
    if (!activeTrack || !('mediaSession' in navigator)) return;

    navigator.mediaSession.metadata = new MediaMetadata({
      title: activeTrack.title,
      artist: 'AgentFlow Study',
      album: activeTrack.moduleId,
    });

    const skipBy = (delta: number) => {
      const el = mediaRef.current;
      if (!el) return;
      el.currentTime = Math.max(0, Math.min(el.duration || 0, el.currentTime + delta));
    };

    navigator.mediaSession.setActionHandler('play', () => {
      mediaRef.current?.play();
    });
    navigator.mediaSession.setActionHandler('pause', () => {
      mediaRef.current?.pause();
    });
    navigator.mediaSession.setActionHandler('seekbackward', () => skipBy(-15));
    navigator.mediaSession.setActionHandler('seekforward', () => skipBy(30));
  }, [activeTrack]);

  const togglePlay = async () => {
    const el = mediaRef.current;
    if (!el || !blobUrl) return;
    if (el.paused) {
      await el.play();
    } else {
      el.pause();
    }
  };

  const skip = (delta: number) => {
    const el = mediaRef.current;
    if (!el) return;
    const next = Math.max(0, Math.min(el.duration || 0, el.currentTime + delta));
    el.currentTime = next;
    setCurrentTime(next);
    if (activeTrack) onSavePosition(activeTrack.slug, next);
  };

  return (
    <div className="space-y-4 px-4 pb-28 pt-2">
      {/* Player card */}
      <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-surface to-card p-5 shadow-xl">
        {activeTrack ? (
          <>
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-accent">
              {activeTrack.mimeType === 'video/mp4' ? (
                <Video className="h-4 w-4" />
              ) : (
                <Headphones className="h-4 w-4" />
              )}
              <span>{activeTrack.moduleId}</span>
            </div>
            <h2 className="mt-1.5 text-lg font-bold text-white">{activeTrack.title}</h2>

            {error && (
              <p className="mt-3 rounded-xl bg-rose-500/15 p-3 text-xs text-rose-300">{error}</p>
            )}

            {blobUrl && activeTrack.mimeType === 'video/mp4' && (
              <video
                ref={mediaRef as React.RefObject<HTMLVideoElement>}
                src={blobUrl}
                playsInline
                controls={false}
                onLoadedMetadata={(e) => {
                  const target = e.currentTarget;
                  setDuration(target.duration || 0);
                  const saved = audioPositions[activeTrack.slug];
                  if (saved && saved < target.duration) {
                    target.currentTime = saved;
                  }
                }}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onPlay={() => setPlaying(true)}
                onPause={(e) => {
                  setPlaying(false);
                  onSavePosition(activeTrack.slug, e.currentTarget.currentTime);
                }}
                onEnded={() => {
                  setPlaying(false);
                  onLogMinutes(3);
                }}
                className="mt-3 w-full rounded-2xl bg-black"
              />
            )}

            {blobUrl && activeTrack.mimeType !== 'video/mp4' && (
              <audio
                ref={mediaRef as React.RefObject<HTMLAudioElement>}
                src={blobUrl}
                onLoadedMetadata={(e) => {
                  const target = e.currentTarget;
                  setDuration(target.duration || 0);
                  const saved = audioPositions[activeTrack.slug];
                  if (saved && saved < target.duration) {
                    target.currentTime = saved;
                  }
                }}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onPlay={() => setPlaying(true)}
                onPause={(e) => {
                  setPlaying(false);
                  onSavePosition(activeTrack.slug, e.currentTarget.currentTime);
                }}
                onEnded={() => {
                  setPlaying(false);
                  onLogMinutes(3);
                }}
              />
            )}

            {/* Scrubber */}
            <div className="mt-4">
              <input
                type="range"
                aria-label="Playback position"
                min={0}
                max={duration || 100}
                value={currentTime}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (mediaRef.current) mediaRef.current.currentTime = val;
                  setCurrentTime(val);
                }}
                className="w-full accent-sky-400"
              />
              <div className="mt-1 flex justify-between text-[11px] text-slate-400">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Transport controls */}
            <div className="mt-4 flex items-center justify-center gap-5">
              <button
                type="button"
                aria-label="Rewind 15 seconds"
                onClick={() => skip(-15)}
                className="flex flex-col items-center rounded-2xl bg-white/5 px-3.5 py-2 text-xs text-slate-200 hover:bg-white/10"
              >
                <RotateCcw className="h-4 w-4" />
                <span className="mt-0.5">-15s</span>
              </button>

              <button
                type="button"
                aria-label={playing ? 'Pause playback' : 'Start playback'}
                disabled={loading || !blobUrl}
                onClick={togglePlay}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-ink shadow-lg hover:bg-sky-300 disabled:opacity-50"
              >
                {playing ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6 ml-0.5" />}
              </button>

              <button
                type="button"
                aria-label="Skip forward 30 seconds"
                onClick={() => skip(30)}
                className="flex flex-col items-center rounded-2xl bg-white/5 px-3.5 py-2 text-xs text-slate-200 hover:bg-white/10"
              >
                <RotateCw className="h-4 w-4" />
                <span className="mt-0.5">+30s</span>
              </button>
            </div>

            {/* Speed selector */}
            <div className="mt-4 flex justify-center gap-2">
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                    speed === s
                      ? 'bg-accent text-ink'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </>
        ) : (
          <p className="text-center text-sm text-slate-400">
            No audio or video tracks found in `_StudyApp/media`.
          </p>
        )}
      </section>

      {/* Track list */}
      <section className="space-y-2">
        <h3 className="px-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Available tracks ({tracks.length})
        </h3>
        {tracks.map((track) => {
          const isCurrent = activeTrack?.id === track.id;
          return (
            <button
              key={track.id}
              type="button"
              onClick={() => setActiveTrack(track)}
              className={`flex w-full items-center justify-between rounded-2xl border p-3.5 text-left transition-colors ${
                isCurrent
                  ? 'border-accent/50 bg-accent/10'
                  : 'border-white/10 bg-card hover:border-white/25'
              }`}
            >
              <div className="min-w-0 pr-3">
                <p className="truncate text-sm font-semibold text-white">{track.title}</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {track.moduleId} • {track.fileName}
                </p>
              </div>
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-slate-200">
                {track.mimeType === 'video/mp4' ? 'MP4' : 'Audio'}
              </span>
            </button>
          );
        })}
      </section>
    </div>
  );
}
