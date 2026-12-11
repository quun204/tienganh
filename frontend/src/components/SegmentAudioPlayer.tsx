import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Repeat, RotateCcw, Volume2 } from 'lucide-react';

interface Props {
  audioUrl: string;
  startTime: number;
  endTime: number;
  segmentIndex: number;
  totalSegments: number;
  onPrev: () => void;
  onNext: () => void;
}

const SPEEDS = [0.5, 0.75, 1.0, 1.25];

function formatSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const SegmentAudioPlayer: React.FC<Props> = ({
  audioUrl,
  startTime,
  endTime,
  segmentIndex,
  totalSegments,
  onPrev,
  onNext,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopSegment, setLoopSegment] = useState(true);
  const [speed, setSpeed] = useState(1.0);
  const [currentTime, setCurrentTime] = useState(startTime);
  const [ctrlFlash, setCtrlFlash] = useState(false);

  const ctrlPressedAloneRef = useRef(false);
  const flashTimerRef = useRef<number | null>(null);

  const segmentDuration = Math.max(0.2, endTime - startTime);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    setIsPlaying(false);
    setCurrentTime(startTime);
    if (audio.readyState >= 1) {
      audio.currentTime = startTime;
    }
  }, [startTime, endTime, audioUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  const replaySegment = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = startTime;
    audio.playbackRate = speed;
    audio
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => {});
  }, [startTime, speed]);

  // Global tap-Ctrl-to-replay shortcut (ignores Ctrl+C / Ctrl+V / Ctrl+A / Ctrl+Z combos)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Control') {
        if (!e.repeat) {
          ctrlPressedAloneRef.current = true;
        }
      } else {
        ctrlPressedAloneRef.current = false;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Control' && ctrlPressedAloneRef.current) {
        ctrlPressedAloneRef.current = false;
        replaySegment();
        setCtrlFlash(true);
        if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
        flashTimerRef.current = window.setTimeout(() => setCtrlFlash(false), 380);
      }
    };

    const handleBlur = () => {
      ctrlPressedAloneRef.current = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    };
  }, [replaySegment]);

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const t = audio.currentTime;
    setCurrentTime(t);

    if (t >= endTime - 0.03) {
      if (loopSegment) {
        audio.currentTime = startTime;
        audio.play().catch(() => {});
      } else {
        audio.pause();
        audio.currentTime = startTime;
        setIsPlaying(false);
        setCurrentTime(startTime);
      }
    }
  };

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      if (audio.currentTime < startTime || audio.currentTime >= endTime - 0.05) {
        audio.currentTime = startTime;
      }
      audio.playbackRate = speed;
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    }
  };

  const handleSeekClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const target = startTime + ratio * segmentDuration;
    audio.currentTime = target;
    setCurrentTime(target);
  };

  const progressPct = Math.max(0, Math.min(100, ((currentTime - startTime) / segmentDuration) * 100));

  return (
    <div className="audio-player-box">
      <audio
        ref={audioRef}
        src={audioUrl}
        preload="auto"
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={() => {
          if (audioRef.current) audioRef.current.currentTime = startTime;
        }}
        onEnded={() => setIsPlaying(false)}
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Volume2 size={20} color="#38bdf8" />
          <span style={{ fontWeight: 700, fontSize: 17 }}>
            Đoạn {segmentIndex} / {totalSegments}
          </span>
          <span className="mono" style={{ fontSize: 14, color: '#cbd5e1' }}>
            [{formatSec(startTime)} – {formatSec(endTime)} · {segmentDuration.toFixed(1)}s]
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="audio-chip"
            onClick={onPrev}
            disabled={segmentIndex <= 1}
            style={{ opacity: segmentIndex <= 1 ? 0.4 : 1 }}
          >
            <ChevronLeft size={16} /> Trước
          </button>
          <button
            type="button"
            className="audio-chip"
            onClick={onNext}
            disabled={segmentIndex >= totalSegments}
            style={{ opacity: segmentIndex >= totalSegments ? 0.4 : 1 }}
          >
            Tiếp <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="audio-controls-row" style={{ marginBottom: 14 }}>
        <button type="button" className="audio-play-btn" onClick={togglePlay} title="Phát / Tạm dừng đoạn này">
          {isPlaying ? <Pause size={24} /> : <Play size={24} style={{ marginLeft: 3 }} />}
        </button>

        <button
          type="button"
          className={`audio-chip ${ctrlFlash ? 'active' : ''}`}
          onClick={replaySegment}
          title="Nhấn phím Ctrl bất kỳ lúc nào để đọc lại đoạn này"
        >
          <RotateCcw size={16} /> Nghe lại <kbd className="kbd-key">Ctrl</kbd>
        </button>

        <button
          type="button"
          className={`audio-chip ${loopSegment ? 'active' : ''}`}
          onClick={() => setLoopSegment((v) => !v)}
        >
          <Repeat size={16} /> {loopSegment ? 'Đang lặp đoạn' : 'Tắt lặp'}
        </button>

        <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
          {SPEEDS.map((sp) => (
            <button
              key={sp}
              type="button"
              className={`audio-chip ${speed === sp ? 'active' : ''}`}
              onClick={() => setSpeed(sp)}
            >
              {sp}x
            </button>
          ))}
        </div>
      </div>

      <div className="progress-track" onClick={handleSeekClick} title="Click để tua trong đoạn">
        <div className="progress-fill" style={{ width: `${progressPct}%` }} />
      </div>
    </div>
  );
};
