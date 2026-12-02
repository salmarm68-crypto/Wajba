import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { listerCommandes } from "../api/commandes";
import { useAuth } from "../context/AuthContext";
import { useNotifier } from "../context/ToastContext";

/**
 * Surveille les commandes ouvertes (toutes les 8 secondes) et prévient l'utilisateur :
 * - une commande prise par un autre serveur arrive en cuisine ;
 * - une commande passe au statut « prête ».
 * Ne produit aucun affichage : les messages passent par les notifications (toasts).
 */
export default function NotificationsCommandes() {
  const { t } = useTranslation();
  const { serveur } = useAuth();
  const notifier = useNotifier();
  const precedents = useRef(null); // id de commande -> statut au passage précédent

  const { data } = useQuery({
    queryKey: ["commandes", "notifications"],
    queryFn: () => listerCommandes({ statut: "en_cours" }),
    refetchInterval: 8000,
  });

  useEffect(() => {
    if (!data) return;

    if (precedents.current) {
      data.forEach((commande) => {
        const avant = precedents.current.get(commande.id);
        const numero = commande.table?.numero;
        if (avant === undefined && commande.serveur?.id !== serveur?.id) {
          notifier(t("Nouvelle commande · Table {{numero}}", { numero }));
        } else if (avant !== undefined && avant !== commande.statut && commande.statut === "prete") {
          notifier(t("Commande prête · Table {{numero}}", { numero }), "succes");
        }
      });
    }

    precedents.current = new Map(data.map((c) => [c.id, c.statut]));
  }, [data, notifier, serveur?.id, t]);

  return null;
}
