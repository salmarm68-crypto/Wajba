<?php

namespace App\Http\Controllers;

use App\Enums\StatutCommande;
use App\Enums\StatutTable;
use App\Models\Commande;
use App\Models\Table;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(): JsonResponse
    {
        $payeesDuJour = Commande::where('statut', StatutCommande::Payee->value)
            ->where('paye_le', '>=', now()->startOfDay());

        $platsPopulaires = DB::table('commande_menu')
            ->join('commandes', 'commandes.id', '=', 'commande_menu.commande_id')
            ->join('menus', 'menus.id', '=', 'commande_menu.menu_id')
            ->where('commandes.statut', '!=', StatutCommande::Annulee->value)
            ->selectRaw('menus.id as menu_id, menus.nom as nom, SUM(commande_menu.quantite) as quantite')
            ->groupBy('menus.id', 'menus.nom')
            ->orderByDesc('quantite')
            ->limit(5)
            ->get();

        return response()->json([
            ...$this->statistiquesSemaine(),
            'chiffre_affaires_du_jour' => (float) (clone $payeesDuJour)->sum('total'),
            'commandes_payees_du_jour' => (clone $payeesDuJour)->count(),
            'commandes_en_cours' => Commande::whereIn('statut', StatutCommande::ouvertes())->count(),
            'tables_occupees' => Table::where('statut', '!=', StatutTable::Libre->value)->count(),
            'tables_total' => Table::count(),
            'plats_populaires' => $platsPopulaires,
        ]);
    }

    /**
     * Statistiques des 7 derniers jours (aujourd'hui compris), sur les commandes payées :
     * chiffre d'affaires par jour, panier moyen, répartition par mode de paiement, meilleurs serveurs.
     *
     * @return array<string, mixed>
     */
    private function statistiquesSemaine(): array
    {
        $debut = now()->subDays(6)->startOfDay();

        $payees = Commande::with('serveur:id,nom')
            ->where('statut', StatutCommande::Payee->value)
            ->where('paye_le', '>=', $debut)
            ->get(['id', 'serveur_id', 'total', 'mode_paiement', 'paye_le']);

        $parJour = [];
        for ($i = 0; $i < 7; $i++) {
            $jour = $debut->copy()->addDays($i)->toDateString();
            $duJour = $payees->filter(fn ($c) => $c->paye_le->toDateString() === $jour);
            $parJour[] = [
                'date' => $jour,
                'commandes' => $duJour->count(),
                'total' => round((float) $duJour->sum('total'), 2),
            ];
        }

        $repartition = $payees->groupBy(fn ($c) => $c->mode_paiement?->value ?? 'inconnu')
            ->map(fn ($groupe, $mode) => [
                'mode' => $mode,
                'commandes' => $groupe->count(),
                'total' => round((float) $groupe->sum('total'), 2),
            ])->values();

        $serveurs = $payees->groupBy('serveur_id')
            ->map(fn ($groupe) => [
                'nom' => $groupe->first()->serveur?->nom,
                'commandes' => $groupe->count(),
                'total' => round((float) $groupe->sum('total'), 2),
            ])->sortByDesc('total')->take(5)->values();

        return [
            'ca_7_jours' => $parJour,
            'panier_moyen_7_jours' => $payees->isEmpty() ? 0.0 : round((float) $payees->avg('total'), 2),
            'repartition_paiement' => $repartition,
            'top_serveurs' => $serveurs,
        ];
    }
}
