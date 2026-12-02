import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { lireTableauDeBord } from "../api/dashboard";
import { mad } from "../lib/statuts";
import { localeDates } from "../i18n";

function Indicateur({ titre, valeur, detail }) {
  const { t } = useTranslation();
  return (
    <div className="border border-charbon/15 rounded-lg p-5 bg-carte/60">
      <p className="text-sm text-charbon/70">{t(titre)}</p>
      <p className="font-titre text-3xl font-bold mt-2">{valeur}</p>
      {detail && <p className="text-sm text-charbon/60 mt-1">{t(detail)}</p>}
    </div>
  );
}

export default function TableauDeBord() {
  const { t } = useTranslation();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["dashboard"],
    queryFn: lireTableauDeBord,
    refetchInterval: 30000,
  });

  const aujourdhui = new Date().toLocaleDateString(localeDates(), {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const plats = data?.plats_populaires ?? [];
  const jours = data?.ca_7_jours ?? [];
  const caMax = Math.max(1, ...jours.map((j) => j.total));
  const caSemaine = jours.reduce((somme, j) => somme + j.total, 0);
  const commandesSemaine = jours.reduce((somme, j) => somme + j.commandes, 0);
  const paiements = data?.repartition_paiement ?? [];
  const totalPaiements = paiements.reduce((somme, p) => somme + p.total, 0);
  const serveurs = data?.top_serveurs ?? [];
  const serveurMax = Math.max(1, ...serveurs.map((s) => s.total));
  const jourCourt = (iso) =>
    new Date(`${iso}T12:00:00`).toLocaleDateString(localeDates(), { weekday: "short", day: "numeric" });
  const maximum = Math.max(1, ...plats.map((p) => Number(p.quantite)));

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h1 className="font-titre text-3xl font-bold">{t("Tableau de bord")}</h1>
        <p className="text-sm text-charbon/70 capitalize">{aujourdhui}</p>
      </div>

      {isLoading && <p className="text-charbon/70 mt-8">{t("Chargement…")}</p>}
      {isError && <p className="text-red-700 mt-8">{t("Impossible de charger le tableau de bord.")}</p>}

      {data && (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
            <Indicateur
              titre="Chiffre d'affaires du jour"
              valeur={mad(data.chiffre_affaires_du_jour)}
              detail="Commandes payées aujourd'hui"
            />
            <Indicateur
              titre="Commandes payées"
              valeur={data.commandes_payees_du_jour}
              detail="Aujourd'hui"
            />
            <Indicateur
              titre="Commandes en cours"
              valeur={data.commandes_en_cours}
              detail="Non payées et non annulées"
            />
            <Indicateur
              titre="Tables occupées"
              valeur={`${data.tables_occupees} / ${data.tables_total}`}
              detail="En service ou addition demandée"
            />
          </div>

          <h2 className="font-titre text-xl font-bold mt-10 mb-1">{t("Statistiques des 7 derniers jours")}</h2>
          <p className="text-sm text-charbon/60 mb-4">{t("Sur les commandes payées, aujourd'hui compris.")}</p>

          <div className="grid sm:grid-cols-3 gap-4">
            <Indicateur titre="Chiffre d'affaires" valeur={mad(caSemaine)} detail={`${commandesSemaine} ${t("commandes payées")}`} />
            <Indicateur titre="Panier moyen" valeur={mad(data.panier_moyen_7_jours)} detail="Par commande payée" />
            <Indicateur
              titre="Meilleur jour"
              valeur={caSemaine > 0 ? jourCourt(jours.reduce((a, b) => (b.total > a.total ? b : a)).date) : "—"}
              detail={caSemaine > 0 ? mad(caMax) : "Aucune vente"}
            />
          </div>

          <div className="grid lg:grid-cols-2 gap-6 mt-6">
            <div className="border border-charbon/15 rounded-lg p-5 bg-carte/60">
              <h3 className="font-medium mb-4">{t("Chiffre d'affaires par jour")}</h3>
              <div className="flex items-end gap-2 h-44" role="img" aria-label={t("Chiffre d'affaires par jour")}>
                {jours.map((j) => (
                  <div key={j.date} className="flex-1 flex flex-col items-center justify-end h-full min-w-0">
                    <span className="text-[11px] text-charbon/60 mb-1 truncate max-w-full">
                      {j.total > 0 ? Math.round(j.total) : ""}
                    </span>
                    <div
                      title={`${mad(j.total)} · ${j.commandes} ${t("commandes")}`}
                      className="w-full rounded-t bg-safran"
                      style={{ height: `${Math.max((j.total / caMax) * 100, j.total > 0 ? 3 : 0)}%` }}
                    />
                  </div>
                ))}
              </div>
              <div className="flex gap-2 mt-2">
                {jours.map((j) => (
                  <span key={j.date} className="flex-1 text-center text-[11px] text-charbon/60 capitalize truncate">
                    {jourCourt(j.date)}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              <div className="border border-charbon/15 rounded-lg p-5 bg-carte/60">
                <h3 className="font-medium mb-4">{t("Modes de paiement")}</h3>
                {paiements.length === 0 ? (
                  <p className="text-sm text-charbon/70">{t("Aucune vente pour le moment.")}</p>
                ) : (
                  <ul className="space-y-3">
                    {paiements.map((p) => (
                      <li key={p.mode}>
                        <div className="flex justify-between text-sm">
                          <span>{t(p.mode === "carte" ? "Carte" : p.mode === "especes" ? "Espèces" : p.mode)}</span>
                          <span className="text-charbon/70">
                            {mad(p.total)} · {Math.round((p.total / totalPaiements) * 100)} %
                          </span>
                        </div>
                        <div className="h-2 rounded bg-charbon/10 mt-1">
                          <div className="h-2 rounded bg-safran" style={{ width: `${(p.total / totalPaiements) * 100}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="border border-charbon/15 rounded-lg p-5 bg-carte/60">
                <h3 className="font-medium mb-4">{t("Chiffre d'affaires par serveur")}</h3>
                {serveurs.length === 0 ? (
                  <p className="text-sm text-charbon/70">{t("Aucune vente pour le moment.")}</p>
                ) : (
                  <ul className="space-y-3">
                    {serveurs.map((s) => (
                      <li key={s.nom}>
                        <div className="flex justify-between text-sm">
                          <span>{s.nom}</span>
                          <span className="text-charbon/70">{mad(s.total)} · {s.commandes} {t("commandes")}</span>
                        </div>
                        <div className="h-2 rounded bg-charbon/10 mt-1">
                          <div className="h-2 rounded bg-safran" style={{ width: `${(s.total / serveurMax) * 100}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>

          <h2 className="font-titre text-xl font-bold mt-10 mb-4">{t("Plats les plus vendus")}</h2>

          {plats.length === 0 ? (
            <p className="text-charbon/70">{t("Aucune vente pour le moment.")}</p>
          ) : (
            <ol className="space-y-3 max-w-2xl">
              {plats.map((plat, index) => (
                <li key={plat.menu_id}>
                  <div className="flex items-baseline justify-between gap-4 text-sm">
                    <span className="font-medium">
                      {index + 1}. {plat.nom}
                    </span>
                    <span className="text-charbon/70">{Number(plat.quantite)} vendus</span>
                  </div>
                  <div className="h-2 rounded bg-charbon/10 mt-1">
                    <div
                      className="h-2 rounded bg-safran"
                      style={{ width: `${(Number(plat.quantite) / maximum) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  );
}
