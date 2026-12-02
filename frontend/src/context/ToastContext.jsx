import { createContext, useCallback, useContext, useState } from "react";

const ToastContext = createContext(() => {});

const COULEURS = {
  succes: "border-olive/40",
  info: "border-safran",
};

// Notifications temporaires affichées en bas à droite de l'écran.
export function ToastProvider({ children }) {
  const [messages, setMessages] = useState([]);

  const notifier = useCallback((texte, ton = "info") => {
    const id = crypto.randomUUID();
    setMessages((courants) => [...courants.slice(-3), { id, texte, ton }]);
    setTimeout(() => setMessages((courants) => courants.filter((m) => m.id !== id)), 5000);
  }, []);

  return (
    <ToastContext.Provider value={notifier}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="no-print fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-[min(22rem,calc(100vw-2rem))]"
      >
        {messages.map((m) => (
          <p
            key={m.id}
            className={`rounded-lg border-l-4 bg-carte shadow-lg px-4 py-3 text-sm ${COULEURS[m.ton] ?? COULEURS.info}`}
          >
            {m.texte}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useNotifier = () => useContext(ToastContext);
