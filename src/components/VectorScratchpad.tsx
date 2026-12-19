import { useEffect, useRef, useState, useCallback } from 'react';
import { Undo2, Eraser, Trash2, PenTool } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

interface NormPoint {
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
}

interface Stroke {
  points: NormPoint[];
  color: string;
  width: number;
  eraser?: boolean;
}

const PEN_COLORS = [
  { id: 'petrol', value: '#166970', label: 'بترولي' },
  { id: 'gold', value: '#b58f1a', label: 'ذهبي' },
  { id: 'red', value: '#dc2626', label: 'أحمر' },
  { id: 'ink', value: '#0f172a', label: 'داكن' },
];

/**
 * Normalized Vector History Scratchpad — survives iPad rotation, resize,
 * and virtual keyboard events without ever erasing student handwriting.
 */
export function VectorScratchpad({ height = 240 }: { height?: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const clearNonce = useAppStore((s) => s.scratchpadClearNonce);

  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [color, setColor] = useState(PEN_COLORS[0].value);
  const [eraser, setEraser] = useState(false);
  const drawingRef = useRef<Stroke | null>(null);

  const redraw = useCallback((list: Stroke[], active?: Stroke | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const drawStroke = (st: Stroke) => {
      if (st.points.length < 2) return;
      ctx.save();
      ctx.beginPath();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (st.eraser) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineWidth = 18 * (window.devicePixelRatio || 1);
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = st.color;
        ctx.lineWidth = st.width * (window.devicePixelRatio || 1);
      }
      st.points.forEach((p, idx) => {
        const px = p.x * w;
        const py = p.y * h;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    };

    list.forEach(drawStroke);
    if (active) drawStroke(active);
  }, []);

  const syncSize = useCallback(() => {
    const canvas = canvasRef.current;
    const box = containerRef.current;
    if (!canvas || !box) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = box.getBoundingClientRect();
    const targetW = Math.max(100, Math.round(rect.width * dpr));
    const targetH = Math.max(100, Math.round(height * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      redraw(strokes, drawingRef.current);
    }
  }, [height, redraw, strokes]);

  useEffect(() => {
    syncSize();
    const ro = new ResizeObserver(syncSize);
    if (containerRef.current) ro.observe(containerRef.current);
    window.addEventListener('orientationchange', syncSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('orientationchange', syncSize);
    };
  }, [syncSize]);

  useEffect(() => {
    redraw(strokes, drawingRef.current);
  }, [strokes, redraw]);

  // Clear automatically when kiosk privacy watchdog resets session
  useEffect(() => {
    if (clearNonce > 0) {
      setStrokes([]);
      drawingRef.current = null;
      redraw([]);
    }
  }, [clearNonce, redraw]);

  const getNormPoint = (e: React.PointerEvent<HTMLCanvasElement>): NormPoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = getNormPoint(e);
    drawingRef.current = { points: [p], color, width: 2.6, eraser };
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    drawingRef.current.points.push(getNormPoint(e));
    redraw(strokes, drawingRef.current);
  };

  const handleUp = () => {
    if (!drawingRef.current) return;
    const finished = drawingRef.current;
    drawingRef.current = null;
    if (finished.points.length > 1) {
      setStrokes((prev) => [...prev, finished]);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0e1b1e] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-50 dark:bg-[#122428] border-b border-slate-200 dark:border-slate-700">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#0f5257] dark:text-[#7fd4db]">
          <PenTool className="w-4 h-4" />
          <span>مسودة الحل اليدوي</span>
        </div>
        <div className="flex items-center gap-1.5">
          {PEN_COLORS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setColor(c.value);
                setEraser(false);
              }}
              aria-label={`قلم ${c.label}`}
              className={`w-7 h-7 rounded-full border-2 transition-transform ${
                !eraser && color === c.value ? 'scale-110 border-[#d4af37]' : 'border-white dark:border-slate-700'
              }`}
              style={{ backgroundColor: c.value }}
            />
          ))}
          <button
            type="button"
            onClick={() => setEraser((v) => !v)}
            className={`min-h-[36px] px-2.5 rounded-lg text-xs font-bold flex items-center gap-1 border transition-colors ${
              eraser
                ? 'bg-[#166970] text-white border-[#166970]'
                : 'bg-white dark:bg-[#0e1b1e] text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" />
            ممحاة
          </button>
          <button
            type="button"
            onClick={() => setStrokes((s) => s.slice(0, -1))}
            disabled={strokes.length === 0}
            aria-label="تراجع"
            className="min-h-[36px] px-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0e1b1e] text-slate-700 dark:text-slate-200 disabled:opacity-40"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setStrokes([])}
            disabled={strokes.length === 0}
            aria-label="مسح المسودة"
            className="min-h-[36px] px-2 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 disabled:opacity-40"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div
        ref={containerRef}
        className="relative w-full touch-none bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#1f3b40_1px,transparent_1px)] [background-size:18px_18px]"
        style={{ height }}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerCancel={handleUp}
          className="w-full h-full cursor-crosshair block"
        />
        {strokes.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400 dark:text-slate-500">
            ارسم أو اكتب خطواتك هنا — محفوظة عند تدوير الآيباد
          </div>
        )}
      </div>
    </div>
  );
}
