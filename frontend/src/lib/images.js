// Les images ajoutées depuis l'interface sont servies par l'API (/uploads/...) ;
// les images du jeu de démonstration (/plats/...) sont servies par le frontend.
const ORIGINE_API = (import.meta.env.VITE_API_URL ?? "").replace(/\/api\/?$/, "");

export const urlImage = (chemin) =>
  chemin && chemin.startsWith("/uploads/") ? ORIGINE_API + chemin : chemin;
