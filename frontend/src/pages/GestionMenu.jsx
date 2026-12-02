import { useTranslation } from "react-i18next";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  basculerDisponibilite,
  creerMenu,
  listerMenus,
  modifierMenu,
  supprimerMenu,
} from "../api/menus";
import { CATEGORIES, mad, messagesErreur } from "../lib/statuts";
import Pastille from "../components/Pastille";
import PhotoPlat from "../components/PhotoPlat";
import { urlImage } from "../lib/images";

const VIDE = {
  id: null,
  nom: "",
  description: "",
  prix: "",
  categorie: "plat",
  image: "",
  photo: null,
  disponible: true,
};

export default function GestionMenu() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [formulaire, setFormulaire] = useState(VIDE);
  const [recherche, setRecherche] = useState("");

  const { data: menus, isLoading, isError } = useQuery({
    queryKey: ["menus"],
    queryFn: listerMenus,
  });

  const rafraichir = () => queryClient.invalidateQueries({ queryKey: ["menus"] });

  const enregistrer = useMutation({
    mutationFn: ({ id, ...donnees }) =>
      id ? modifierMenu({ id, ...donnees }) : creerMenu(donnees),
    onSuccess: () => {
      rafraichir();
      setFormulaire(VIDE);
    },
  });
  const basculer = useMutation({ mutationFn: basculerDisponibilite, onSuccess: rafraichir });
  const supprimer = useMutation({ mutationFn: supprimerMenu, onSuccess: rafraichir });

  const groupes = useMemo(() => {
    const terme = recherche.trim().toLowerCase();
    const liste = (menus ?? []).filter((m) => m.nom.toLowerCase().includes(terme));
    return CATEGORIES.map((c) => ({ ...c, menus: liste.filter((m) => m.categorie === c.cle) }))
      .filter((g) => g.menus.length > 0);
  }, [menus, recherche]);

  const champ = (nom, valeur) => setFormulaire((f) => ({ ...f, [nom]: valeur }));

  const soumettre = (e) => {
    e.preventDefault();
    enregistrer.mutate({
      id: formulaire.id,
      nom: formulaire.nom.trim(),
      description: formulaire.description.trim() || null,
      prix: Number(formulaire.prix),
      categorie: formulaire.categorie,
      image: formulaire.image.trim() || null,
      photo: formulaire.photo,
      disponible: formulaire.disponible,
    });
  };

  const modifier = (menu) => {
    setFormulaire({
      id: menu.id,
      nom: menu.nom,
      description: menu.description ?? "",
      prix: String(menu.prix),
      categorie: menu.categorie,
      image: menu.image ?? "",
      photo: null,
      disponible: menu.disponible,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const confirmerSuppression = (menu) => {
    if (window.confirm(t("Supprimer « {{nom}} » du menu ?", { nom: menu.nom }))) supprimer.mutate(menu.id);
  };

  const erreurs = [enregistrer, basculer, supprimer]
    .filter((m) => m.isError)
    .flatMap((m) => messagesErreur(m.error));

  const saisie = "w-full border border-charbon/20 rounded-md px-3 py-2 bg-transparent";

  return (
    <section>
      <h1 className="font-titre text-3xl font-bold">{t("Gestion du menu")}</h1>
      <p className="text-sm text-charbon/70 mt-1">
        {t("Ajoutez, modifiez ou retirez des plats. Un plat indisponible ne peut plus être commandé.")}
      </p>

      <form
        onSubmit={soumettre}
        className="mt-6 border border-charbon/15 rounded-lg p-4 bg-carte/60 grid sm:grid-cols-2 gap-4"
      >
        <h2 className="font-titre text-xl font-bold sm:col-span-2">
          {formulaire.id ? t("Modifier le plat") : t("Nouveau plat")}
        </h2>

        <div>
          <label htmlFor="nom" className="block text-sm font-medium mb-1">{t("Nom")}</label>
          <input
            id="nom" required maxLength={120} value={formulaire.nom}
            onChange={(e) => champ("nom", e.target.value)} className={saisie}
          />
        </div>

        <div>
          <label htmlFor="prix" className="block text-sm font-medium mb-1">{t("Prix (MAD)")}</label>
          <input
            id="prix" type="number" min="0" step="0.01" required value={formulaire.prix}
            onChange={(e) => champ("prix", e.target.value)} className={saisie}
          />
        </div>

        <div>
          <label htmlFor="categorie" className="block text-sm font-medium mb-1">{t("Catégorie")}</label>
          <select
            id="categorie" value={formulaire.categorie}
            onChange={(e) => champ("categorie", e.target.value)} className={saisie}
          >
            {CATEGORIES.map((c) => (
              <option key={c.cle} value={c.cle}>{t(c.libelle)}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="photo" className="block text-sm font-medium mb-1">
            {t("Photo du plat (facultatif)")}
          </label>
          <input
            id="photo" type="file" accept="image/jpeg,image/png,image/webp"
            key={formulaire.id ?? "nouveau"}
            onChange={(e) => champ("photo", e.target.files?.[0] ?? null)}
            className="w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-safran file:text-sur-safran file:px-3 file:py-2 file:font-medium"
          />
          <p className="text-xs text-charbon/60 mt-1">{t("JPG, PNG ou WebP, 2 Mo maximum.")}</p>
          {(formulaire.photo || formulaire.image) && (
            <div className="flex items-center gap-3 mt-2">
              <img
                src={formulaire.photo ? URL.createObjectURL(formulaire.photo) : urlImage(formulaire.image)}
                alt={t("Aperçu de l'image")}
                className="w-16 h-16 rounded-lg object-cover"
              />
              <button
                type="button"
                onClick={() => setFormulaire((f) => ({ ...f, photo: null, image: "" }))}
                className="text-sm underline text-charbon/70"
              >
                {t("Retirer la photo")}
              </button>
            </div>
          )}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="description" className="block text-sm font-medium mb-1">
            {t("Description")}
          </label>
          <textarea
            id="description" rows={2} value={formulaire.description}
            onChange={(e) => champ("description", e.target.value)} className={saisie}
          />
        </div>

        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input
            type="checkbox" checked={formulaire.disponible}
            onChange={(e) => champ("disponible", e.target.checked)}
          />
          {t("Plat disponible")}
        </label>

        {erreurs.length > 0 && (
          <ul className="text-red-700 text-sm space-y-1 sm:col-span-2">
            {erreurs.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        )}

        <div className="flex gap-3 sm:col-span-2">
          <button
            type="submit" disabled={enregistrer.isPending}
            className="bg-safran text-sur-safran font-medium rounded-md px-4 py-2 hover:brightness-95 disabled:opacity-50"
          >
            {formulaire.id ? t("Enregistrer les modifications") : t("Ajouter le plat")}
          </button>
          {formulaire.id && (
            <button
              type="button" onClick={() => setFormulaire(VIDE)}
              className="border border-charbon/30 rounded-md px-4 py-2 text-sm"
            >
              {t("Annuler")}
            </button>
          )}
        </div>
      </form>

      <input
        type="search" value={recherche} onChange={(e) => setRecherche(e.target.value)}
        placeholder={t("Rechercher un plat")}
        className="w-full border border-charbon/20 rounded-md px-3 py-2 mt-8 mb-6 bg-transparent"
      />

      {isLoading && <p className="text-charbon/70">{t("Chargement…")}</p>}
      {isError && <p className="text-red-700">{t("Impossible de charger le menu.")}</p>}
      {!isLoading && !isError && groupes.length === 0 && (
        <p className="text-charbon/70">{t("Aucun plat.")}</p>
      )}

      {groupes.map((groupe) => (
        <div key={groupe.cle} className="mb-8">
          <h2 className="font-titre text-xl font-bold mb-3">{t(groupe.libelle)}</h2>
          <ul className="space-y-2">
            {groupe.menus.map((menu) => (
              <li
                key={menu.id}
                className="border border-charbon/15 rounded-lg p-3 bg-carte/60 flex flex-wrap items-center justify-between gap-3"
              >
                <div className={`flex items-center gap-3 ${menu.disponible ? "" : "opacity-60"}`}>
                  <PhotoPlat menu={menu} className="w-12 h-12 rounded-lg text-2xl shrink-0" />
                  <div>
                  <p className="font-medium">
                    {menu.nom}
                    {!menu.disponible && (
                      <span className="ml-2">
                        <Pastille ton="rouge">{t("Indisponible")}</Pastille>
                      </span>
                    )}
                  </p>
                  {menu.description && (
                    <p className="text-sm text-charbon/70">{menu.description}</p>
                  )}
                  <p className="text-sm mt-1">{mad(menu.prix)}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 text-sm">
                  <button
                    onClick={() => modifier(menu)}
                    className="border border-charbon/30 rounded-md px-3 py-1.5 hover:bg-charbon/5"
                  >
                    {t("Modifier")}
                  </button>
                  <button
                    onClick={() => basculer.mutate(menu.id)}
                    disabled={basculer.isPending}
                    className="border border-charbon/30 rounded-md px-3 py-1.5 hover:bg-charbon/5 disabled:opacity-50"
                  >
                    {menu.disponible ? t("Rendre indisponible") : t("Rendre disponible")}
                  </button>
                  <button
                    onClick={() => confirmerSuppression(menu)}
                    disabled={supprimer.isPending}
                    className="text-red-800 border border-red-700/30 rounded-md px-3 py-1.5 hover:bg-red-50 disabled:opacity-50"
                  >
                    {t("Supprimer")}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
