import { useState } from "react";
import { urlImage } from "../lib/images";

/**
 * Photo d'un plat. La taille et l'arrondi viennent de `className`
 * (ex. « h-36 w-full » ou « w-10 h-10 rounded-lg »).
 * Sans photo (ou si le fichier est introuvable), un fond neutre avec des couverts est affiché.
 */
export default function PhotoPlat({ menu, className = "" }) {
  const [echec, setEchec] = useState(null);
  const source = urlImage(menu.image);

  if (source && echec !== source) {
    return (
      <img
        src={source}
        alt={menu.nom}
        loading="lazy"
        onError={() => setEchec(source)}
        className={`object-cover ${className}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center bg-charbon/[0.06] text-charbon/30 ${className}`}
    >
      <svg viewBox="0 0 24 24" className="w-[38%] max-w-14 h-auto" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10" />
        <path d="M17 3c-2 1.5-3 4-3 7 0 1.5 1 2.5 3 2.5V21" />
      </svg>
    </div>
  );
}
