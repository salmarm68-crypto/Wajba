import { useTranslation } from "react-i18next";
import { useState } from "react";
import { Link } from "react-router-dom";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { exporterCommandes, listerHistorique } from "../api/commandes";
import { useAuth } from "../context/AuthContext";
import { STATUTS_COMMANDE, mad, messagesErreur } from "../lib/statuts";
import { localeDates } from "../i18n";
import BadgeStatut from "../components/BadgeStatut";

const PAR_PAGE = 10;

const dateHeure = (iso) =>
  iso
    ? new Date(iso).toLocaleString(localeDates(), {
        day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
      })
    : "";

export default function Historique() {
  const { t } = useTranslation();
  const { serveur } = useAuth();
  const [recherche, setRecherche] = useState("");
  const [statut, setStatut] = useState("");
  const [date, setDate] = useState("");
  const [page, setPage] = useState(1);

  const filtres = {
    ...(recherche.trim() && { recherche: recherche.trim() }),
    ...(statut && { statut }),
    ...(date && { date }),
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ["commandes", "historique", filtres, page],
    queryFn: () => listerHistorique({ ...filtres, page, par_page: PAR_PAGE }),
    placeholderData: keepPreviousData,
  });

  const exporter = useMutation({ mutationFn: () => exporterCommandes(filtres) });

  const commandes = data?.data ?? [];
  const derniere = data?.meta?.last_page ?? 1;

  const changer = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  const saisie = "border border-charbon/20 rounded-md px-3 py-2 bg-transparent text-sm";

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-titre text-3xl font-bold">{t("Historique des commandes")}</h1>
          <p className="text-sm text-charbon/70 mt-1">
            {t("Toutes les commandes, de la plus récente à la plus ancienne.")}
          </p>
        </div>
        {serveur.role === "gerant" && (
          <button
            onClick={() => exporter.mutate()}
            disabled={exporter.isPending}
            className="border border-charbon/30 rounded-md px-4 py-2 text-sm hover:bg-charbon/5 disabled:opacity-50"
          >
            {exporter.isPending ? t("Export…") : t("Exporter en CSV (Excel)")}
          </button>
        )}
      </div>

      {exporter.isError && (
        <p className="text-red-700 text-sm mt-3">{messagesErreur(exporter.error)[0]}</p>
      )}

      <div className="flex flex-wrap gap-3 mt-6">
        <input
          type="search" value={recherche} onChange={changer(setRecherche)}
          placeholder={t("N° de commande, de table ou serveur")}
          aria-label={t("Rechercher une commande")}
          className={`${saisie} flex-1 min-w-56`}
        />
        <select value={statut} onChange={changer(setStatut)} aria-label={t("Statut")} className={saisie}>
          <option value="">{t("Tous les statuts")}</option>
          {Object.entries(STATUTS_COMMANDE).map(([cle, libelle]) => (
            <option key={cle} value={cle}>{t(libelle)}</option>
          ))}
        </select>
        <input
          type="date" value={date} onChange={changer(setDate)} aria-label={t("Date")} className={saisie}
        />
      </div>

      {isLoading && <p className="text-charbon/70 mt-6">{t("Chargement…")}</p>}
      {isError && <p className="text-red-700 mt-6">{t("Impossible de charger les commandes.")}</p>}
      {!isLoading && !isError && commandes.length === 0 && (
        <p className="text-charbon/70 mt-6">{t("Aucune commande.")}</p>
      )}

      {commandes.length > 0 && (
        <div className="mt-6 overflow-x-auto border border-charbon/15 rounded-lg bg-carte/60">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-charbon/60 border-b border-charbon/15">
                <th className="px-4 py-3 font-medium">N°</th>
                <th className="px-4 py-3 font-medium">{t("Table")}</th>
                <th className="px-4 py-3 font-medium">{t("Serveur")}</th>
                <th className="px-4 py-3 font-medium">{t("Statut")}</th>
                <th className="px-4 py-3 font-medium text-right">{t("Total")}</th>
                <th className="px-4 py-3 font-medium">{t("Date")}</th>
              </tr>
            </thead>
            <tbody>
              {commandes.map((c) => (
                <tr key={c.id} className="border-b border-charbon/10 last:border-0 hover:bg-charbon/5">
                  <td className="px-4 py-3">
                    <Link to={`/commandes/${c.id}`} className="underline">{c.id}</Link>
                  </td>
                  <td className="px-4 py-3">{c.table?.numero}</td>
                  <td className="px-4 py-3">{c.serveur?.nom}</td>
                  <td className="px-4 py-3"><BadgeStatut statut={c.statut} /></td>
                  <td className="px-4 py-3 text-right">{mad(c.total)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{dateHeure(c.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {derniere > 1 && (
        <div className="flex items-center justify-between gap-3 mt-4 text-sm">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1}
            className="border border-charbon/30 rounded-md px-4 py-2 hover:bg-charbon/5 disabled:opacity-40"
          >
            {t("Précédent")}
          </button>
          <p className="text-charbon/70">
            {t("Page {{page}} sur {{total}}", { page, total: derniere })}
            {data?.meta?.total != null && ` · ${data.meta.total} ${t("commandes")}`}
          </p>
          <button
            onClick={() => setPage((p) => Math.min(derniere, p + 1))} disabled={page >= derniere}
            className="border border-charbon/30 rounded-md px-4 py-2 hover:bg-charbon/5 disabled:opacity-40"
          >
            {t("Suivant")}
          </button>
        </div>
      )}
    </section>
  );
}
