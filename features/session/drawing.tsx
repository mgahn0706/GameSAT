import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Eraser, Hand, PenLine, Undo2 } from 'lucide-react';
import { Button } from '@/shared/components/ui/button';
import type { Region } from '../catalog';

type Tool = 'hand' | 'pen' | 'eraser';
type Point = [number, number];
type Stroke = { page: number; erase: boolean; width: number; points: Point[] };

export function useDrawing(examId: string, started?: number) {
  const [tool, setTool] = useState<Tool>('hand');
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [failed, setFailed] = useState(false);
  const key = 'gamesat:ink:' + examId;

  useEffect(() => {
    if (!started) return;
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) || 'null');
      setStrokes(saved?.started === started ? saved.strokes : []);
    } catch {
      setFailed(true);
    }
  }, [key, started]);

  function save(next: Stroke[]) {
    setStrokes(next);
    try {
      sessionStorage.setItem(key, JSON.stringify({ started, strokes: next }));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  return { tool, setTool, strokes, save, failed };
}

type Drawing = ReturnType<typeof useDrawing>;

const tools = [
  { name: 'hand', label: '스크롤', Icon: Hand },
  { name: 'pen', label: '펜', Icon: PenLine },
  { name: 'eraser', label: '지우개', Icon: Eraser },
] as const;

export function DrawingTools({ drawing }: { drawing: Drawing }) {
  const { tool, setTool, strokes, save } = drawing;
  return (
    <div role="group" aria-label="시험지 필기" className="drawing-tools">
      {tools.map(({ name, label, Icon }) => (
        <Button
          key={name}
          size="icon"
          title={label}
          aria-label={label}
          aria-pressed={tool === name}
          variant={tool === name ? 'secondary' : 'ghost'}
          onClick={() => setTool(tool === name ? 'hand' : name)}
        >
          <Icon />
        </Button>
      ))}
      <Button
        variant="ghost"
        size="icon"
        aria-label="마지막 필기 취소"
        title="마지막 필기 취소"
        disabled={!strokes.length}
        onClick={() => save(strokes.slice(0, -1))}
      >
        <Undo2 />
      </Button>
    </div>
  );
}

// Store coordinates relative to the complete PDF page, even when drawing on a crop.
function paint(ctx: CanvasRenderingContext2D, stroke: Stroke, region: Region, from = 0) {
  const [, x, y, w, h] = region;
  const sx = ctx.canvas.width / w;
  const sy = ctx.canvas.height / h;
  ctx.globalCompositeOperation = stroke.erase ? 'destination-out' : 'source-over';
  ctx.strokeStyle = '#34206d';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = stroke.width * sx;
  ctx.beginPath();
  const first = stroke.points[from];
  ctx.moveTo((first[0] - x) * sx, (first[1] - y) * sy);
  for (let i = from + 1; i < stroke.points.length; i++) {
    const [px, py] = stroke.points[i];
    ctx.lineTo((px - x) * sx, (py - y) * sy);
  }
  if (stroke.points.length === 1) ctx.lineTo((first[0] - x) * sx + 0.01, (first[1] - y) * sy);
  ctx.stroke();
}

export function InkLayer({
  drawing,
  page,
  region,
}: {
  drawing: Drawing;
  page: number;
  region?: Region;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const active = useRef<{ id: number; stroke: Stroke } | null>(null);
  const { tool, strokes, save } = drawing;
  const bounds: Region = region ?? [page, 0, 0, 1, 1];

  useEffect(() => {
    const canvas = ref.current!;
    const observer = new ResizeObserver(() => {
      const scale = Math.min(
        devicePixelRatio,
        2,
        3600 / Math.max(canvas.clientWidth, canvas.clientHeight),
      );
      const width = Math.round(canvas.clientWidth * scale);
      const height = Math.round(canvas.clientHeight * scale);
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, width, height);
      for (const stroke of strokes) if (stroke.page === page) paint(ctx, stroke, bounds);
      if (active.current) paint(ctx, active.current.stroke, bounds);
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [strokes, page, region]);

  function append(e: PointerEvent<HTMLCanvasElement>) {
    if (active.current?.id !== e.pointerId) return;
    const { stroke } = active.current;
    const rect = e.currentTarget.getBoundingClientRect();
    const [, x, y, w, h] = bounds;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    if (px < 0 || px > 1 || py < 0 || py > 1) return;
    const round = (n: number) => Math.round(n * 100000) / 100000;
    stroke.points.push([round(x + px * w), round(y + py * h)]);
    paint(e.currentTarget.getContext('2d')!, stroke, bounds, Math.max(0, stroke.points.length - 2));
  }
  function end(e: PointerEvent<HTMLCanvasElement>) {
    if (active.current?.id !== e.pointerId) return;
    const { stroke } = active.current;
    active.current = null;
    if (stroke.points.length) save([...strokes, stroke]);
  }
  return (
    <canvas
      ref={ref}
      className="ink-layer"
      data-tool={tool}
      aria-hidden="true"
      onPointerDown={(e) => {
        if (tool === 'hand' || active.current || !e.isPrimary || e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const erase = tool === 'eraser';
        const width = ((erase ? 22 : 2.4) * bounds[3]) / e.currentTarget.clientWidth;
        active.current = { id: e.pointerId, stroke: { page, erase, width, points: [] } };
        append(e);
      }}
      onPointerMove={append}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
    />
  );
}
