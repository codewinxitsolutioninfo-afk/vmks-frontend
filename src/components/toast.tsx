"use client";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

const Ctx = createContext<(msg: string, kind?: "error") => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msgs, setMsgs] = useState<{ id: number; text: string; kind?: "error" }[]>([]);
  const show = useCallback((text: string, kind?: "error") => {
    const id = Date.now() + Math.random();
    setMsgs((m) => [...m, { id, text, kind }]);
    setTimeout(() => setMsgs((m) => m.filter((x) => x.id !== id)), kind ? 6000 : 2800);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <div className="pointer-events-none fixed bottom-24 lg:bottom-6 left-1/2 z-[60] flex -translate-x-1/2 flex-col gap-2" aria-live="polite">
        {msgs.map((m) => (
          <div key={m.id} className={`flex items-center gap-2 rounded-xl px-4 py-3 font-semibold text-white shadow-lg ${m.kind ? "bg-red-700" : "bg-brand-800"}`}>
            {m.kind ? <AlertTriangle className="size-5" /> : <CheckCircle2 className="size-5" />} {m.text}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
export const useToast = () => useContext(Ctx);
