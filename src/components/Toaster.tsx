import { useEffect, useState } from 'react';
import { CheckCircle2, Info, AlertTriangle } from 'lucide-react';

export type ToastKind = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}

let seq = 0;

export function toast(message: string, kind: ToastKind = 'success'): void {
  window.dispatchEvent(
    new CustomEvent('slidecraft:toast', { detail: { id: ++seq, message, kind } }),
  );
}

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    const onToast = (e: Event) => {
      const detail = (e as CustomEvent).detail as ToastItem;
      setItems((prev) => [...prev.slice(-2), detail]);
      window.setTimeout(() => {
        setItems((prev) => prev.filter((t) => t.id !== detail.id));
      }, 3400);
    };
    window.addEventListener('slidecraft:toast', onToast);
    return () => window.removeEventListener('slidecraft:toast', onToast);
  }, []);

  return (
    <div className="toaster" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`toast ${t.kind === 'error' ? 'is-error' : t.kind === 'info' ? 'is-info' : ''}`}>
          {t.kind === 'error' ? (
            <AlertTriangle size={16} />
          ) : t.kind === 'info' ? (
            <Info size={16} />
          ) : (
            <CheckCircle2 size={16} />
          )}
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
