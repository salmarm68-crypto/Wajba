import api from "./client";

export const listerMenus = async () => {
  const { data } = await api.get("/menus");
  return data;
};

// Une photo (fichier) est envoyée en multipart ; sans photo, on envoie du JSON.
const enFormData = (menu) => {
  const formulaire = new FormData();
  Object.entries(menu).forEach(([cle, valeur]) => {
    if (valeur === null || valeur === undefined) formulaire.append(cle, "");
    else if (typeof valeur === "boolean") formulaire.append(cle, valeur ? "1" : "0");
    else formulaire.append(cle, valeur);
  });
  return formulaire;
};

// Réservé au Gérant : { nom, description, prix, categorie, image, photo, disponible }
export const creerMenu = async (menu) => {
  const { data } = await api.post("/menus", menu.photo ? enFormData(menu) : menu);
  return data;
};

export const modifierMenu = async ({ id, ...menu }) => {
  if (menu.photo) {
    const formulaire = enFormData(menu);
    formulaire.append("_method", "PUT"); // PHP ne lit pas un PUT multipart
    const { data } = await api.post(`/menus/${id}`, formulaire);
    return data;
  }
  const { data } = await api.put(`/menus/${id}`, menu);
  return data;
};

// Bascule disponible / indisponible.
export const basculerDisponibilite = async (id) => {
  const { data } = await api.patch(`/menus/${id}/disponibilite`);
  return data;
};

export const supprimerMenu = async (id) => {
  await api.delete(`/menus/${id}`);
};
