import React, { useEffect, useRef, useState } from "react";

interface AudioBeatSyncProps {
  mediaRef?: React.RefObject<HTMLMediaElement | null>;
}

export default function AudioBeatSync({ mediaRef }: AudioBeatSyncProps) {
  const [active, setActive] = useState(false);
  const [mode, setMode] = useState<"off" | "media" | "mic">("off");
  const [error, setError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sourceRef = useRef<AudioNode | null>(null);

  const stopBeat = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect();
      } catch {
        // ignore if already disconnected
      }
      sourceRef.current = null;
    }
    document.documentElement.style.setProperty("--beat", "0");
    document.documentElement.removeAttribute("data-beat-active");
    setActive(false);
    setMode("off");
  };

  const startAnalysisLoop = (analyser: AnalyserNode) => {
    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    let smoothBeat = 0;

    const tick = () => {
      analyser.getByteFrequencyData(dataArray);
      let sum = 0;
      const bassBins = Math.min(20, dataArray.length);
      for (let i = 0; i < bassBins; i++) {
        sum += dataArray[i];
      }
      const avg = sum / bassBins / 255;
      smoothBeat = smoothBeat * 0.78 + avg * 0.22;

      document.documentElement.style.setProperty("--beat", smoothBeat.toFixed(3));
      rafRef.current = requestAnimationFrame(tick);
    };

    document.documentElement.setAttribute("data-beat-active", "true");
    rafRef.current = requestAnimationFrame(tick);
  };

  const startMicSync = async () => {
    setError(null);
    stopBeat();
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = audioCtxRef.current || new AudioCtx();
      audioCtxRef.current = ctx;

      if (ctx.state === "suspended") {
        await ctx.resume();
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;

      source.connect(analyser);
      sourceRef.current = source;
      analyserRef.current = analyser;

      setActive(true);
      setMode("mic");
      startAnalysisLoop(analyser);
    } catch {
      setError("Mic permission denied");
      stopBeat();
    }
  };

  const startMediaSync = async () => {
    if (!mediaRef?.current) return;
    setError(null);
    stopBeat();
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = audioCtxRef.current || new AudioCtx();
      audioCtxRef.current = ctx;

      if (ctx.state === "suspended") {
        await ctx.resume();
      }

      const source = ctx.createMediaElementSource(mediaRef.current);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;

      source.connect(analyser);
      analyser.connect(ctx.destination);

      sourceRef.current = source;
      analyserRef.current = analyser;

      setActive(true);
      setMode("media");
      startAnalysisLoop(analyser);
    } catch {
      setError("Unable to sync audio element");
      stopBeat();
    }
  };

  useEffect(() => {
    return () => {
      stopBeat();
    };
  }, []);

  return (
    <div className="beat-sync-control">
      {!active ? (
        <div className="beat-sync-buttons">
          {mediaRef?.current && (
            <button type="button" onClick={startMediaSync} className="beat-btn">
              Beat Sync (Player)
            </button>
          )}
          <button type="button" onClick={startMicSync} className="beat-btn">
              Beat Sync (Mic)
          </button>
        </div>
      ) : (
        <button type="button" onClick={stopBeat} className="beat-btn beat-btn-active">
          Stop Sync ({mode === "mic" ? "Mic" : "Player"})
        </button>
      )}
      {error && <span className="beat-error">{error}</span>}
    </div>
  );
}
