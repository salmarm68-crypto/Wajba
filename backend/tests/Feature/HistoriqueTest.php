<?php

namespace Tests\Feature;

use App\Models\Commande;
use App\Models\Serveur;
use App\Models\Table;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** Historique des commandes : pagination, filtres, recherche et export CSV. */
class HistoriqueTest extends TestCase
{
    use RefreshDatabase;

    private function creerCommandes(int $nombre, string $statut = 'payee', ?Table $table = null): void
    {
        $serveur = Serveur::first() ?? $this->creerServeur('historique@test.ma');
        $table ??= Table::create(['numero' => Table::count() + 1, 'capacite' => 4]);

        for ($i = 0; $i < $nombre; $i++) {
            Commande::create([
                'table_id' => $table->id, 'serveur_id' => $serveur->id,
                'statut' => $statut, 'sous_total' => 100, 'tva' => 10, 'total' => 110,
            ]);
        }
    }

    public function test_la_liste_est_paginee_quand_page_est_demandee(): void
    {
        Sanctum::actingAs($this->creerServeur());
        $this->creerCommandes(12);

        $this->getJson('/api/commandes?page=1&par_page=5')
            ->assertOk()
            ->assertJsonCount(5, 'data')
            ->assertJsonPath('meta.total', 12)
            ->assertJsonPath('meta.last_page', 3);

        $this->getJson('/api/commandes?page=3&par_page=5')->assertOk()->assertJsonCount(2, 'data');
    }

    public function test_sans_page_toutes_les_commandes_sont_renvoyees(): void
    {
        Sanctum::actingAs($this->creerServeur());
        $this->creerCommandes(12);

        $this->getJson('/api/commandes')->assertOk()->assertJsonCount(12, 'data')->assertJsonMissingPath('meta');
    }

    public function test_filtre_par_statut_et_recherche_par_numero_de_table(): void
    {
        Sanctum::actingAs($this->creerServeur());
        $this->creerCommandes(3, 'payee');
        $this->creerCommandes(2, 'annulee');
        $table9 = Table::create(['numero' => 9, 'capacite' => 2]);
        $this->creerCommandes(1, 'payee', $table9);

        $this->getJson('/api/commandes?page=1&statut=annulee')->assertOk()->assertJsonPath('meta.total', 2);
        $this->getJson('/api/commandes?page=1&recherche=9')->assertOk()->assertJsonPath('meta.total', 1);
        $this->getJson('/api/commandes?page=1&recherche=Serveur')->assertOk()->assertJsonPath('meta.total', 6);
    }

    public function test_le_gerant_exporte_les_commandes_en_csv(): void
    {
        Sanctum::actingAs($this->creerGerant());
        $this->creerCommandes(2);

        $reponse = $this->get('/api/commandes/export');

        $reponse->assertOk();
        $this->assertStringContainsString('text/csv', $reponse->headers->get('Content-Type'));
        $contenu = $reponse->streamedContent();
        $this->assertStringContainsString('Sous-total', $contenu);
        $this->assertStringContainsString('110,00', $contenu);
        $this->assertCount(3, explode("\n", trim($contenu))); // en-tête + 2 commandes
    }

    public function test_un_serveur_ne_peut_pas_exporter(): void
    {
        Sanctum::actingAs($this->creerServeur());

        $this->getJson('/api/commandes/export')->assertForbidden();
    }
}
