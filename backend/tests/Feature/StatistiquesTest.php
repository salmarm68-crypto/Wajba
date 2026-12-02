<?php

namespace Tests\Feature;

use App\Models\Commande;
use App\Models\Serveur;
use App\Models\Table;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** Statistiques du tableau de bord sur les 7 derniers jours. */
class StatistiquesTest extends TestCase
{
    use RefreshDatabase;

    private function payee(Serveur $serveur, float $total, string $mode, int $joursEnArriere): void
    {
        $table = Table::first() ?? Table::create(['numero' => 1, 'capacite' => 4]);
        Commande::create([
            'table_id' => $table->id, 'serveur_id' => $serveur->id, 'statut' => 'payee',
            'sous_total' => $total, 'total' => $total, 'mode_paiement' => $mode,
            'paye_le' => now()->subDays($joursEnArriere),
        ]);
    }

    public function test_les_statistiques_des_7_jours_sont_calculees(): void
    {
        $gerant = $this->creerGerant();
        $serveur = $this->creerServeur();
        $this->payee($serveur, 100, 'especes', 0);
        $this->payee($serveur, 200, 'carte', 0);
        $this->payee($gerant, 600, 'carte', 3);
        $this->payee($serveur, 999, 'carte', 10); // hors des 7 derniers jours

        Sanctum::actingAs($gerant);
        $reponse = $this->getJson('/api/dashboard')->assertOk();

        $this->assertCount(7, $reponse->json('ca_7_jours'));
        $this->assertSame(now()->toDateString(), $reponse->json('ca_7_jours.6.date'));
        $this->assertEqualsWithDelta(300.0, $reponse->json('ca_7_jours.6.total'), 0.001);
        $this->assertEqualsWithDelta(600.0, $reponse->json('ca_7_jours.3.total'), 0.001);
        $this->assertEqualsWithDelta(300.0, $reponse->json('panier_moyen_7_jours'), 0.001);

        $carte = collect($reponse->json('repartition_paiement'))->firstWhere('mode', 'carte');
        $this->assertSame(2, $carte['commandes']);
        $this->assertEqualsWithDelta(800.0, $carte['total'], 0.001);

        $this->assertSame('Gérant Test', $reponse->json('top_serveurs.0.nom'));
        $this->assertSame('Serveur Test', $reponse->json('top_serveurs.1.nom'));
    }

    public function test_sans_vente_les_statistiques_sont_a_zero(): void
    {
        Sanctum::actingAs($this->creerGerant());

        $reponse = $this->getJson('/api/dashboard')->assertOk();

        $this->assertCount(7, $reponse->json('ca_7_jours'));
        $this->assertSame(0.0, (float) $reponse->json('panier_moyen_7_jours'));
        $this->assertSame([], $reponse->json('repartition_paiement'));
        $this->assertSame([], $reponse->json('top_serveurs'));
    }
}
