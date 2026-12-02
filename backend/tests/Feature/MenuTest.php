<?php

namespace Tests\Feature;

use App\Models\Menu;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/** CRUD du menu (Gérant). */
class MenuTest extends TestCase
{
    use RefreshDatabase;

    public function test_cycle_complet_create_read_update_delete(): void
    {
        Sanctum::actingAs($this->creerGerant());

        $id = $this->postJson('/api/menus', [
            'nom' => 'Tajine de poulet', 'prix' => 90, 'categorie' => 'plat',
        ])->assertCreated()->json('id');

        $this->getJson('/api/menus')->assertOk()->assertJsonCount(1);

        $this->putJson("/api/menus/$id", ['prix' => 95])
            ->assertOk()->assertJsonPath('prix', '95.00');

        $this->patchJson("/api/menus/$id/disponibilite")
            ->assertOk()->assertJsonPath('disponible', false);

        $this->deleteJson("/api/menus/$id")->assertNoContent();
        $this->assertSoftDeleted('menus', ['id' => $id]);
    }

    public function test_l_image_du_plat_est_enregistree_et_modifiable(): void
    {
        Sanctum::actingAs($this->creerGerant());

        $id = $this->postJson('/api/menus', [
            'nom' => 'Tajine de poulet', 'prix' => 90, 'categorie' => 'plat',
            'image' => '/plats/tajine-poulet.jpg',
        ])->assertCreated()->assertJsonPath('image', '/plats/tajine-poulet.jpg')->json('id');

        $this->putJson("/api/menus/$id", ['image' => null])
            ->assertOk()->assertJsonPath('image', null);
    }

    public function test_une_photo_envoyee_est_enregistree_pour_le_plat(): void
    {
        Sanctum::actingAs($this->creerGerant());
        $png = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==');

        $reponse = $this->post('/api/menus', [
            'nom' => 'Tajine de poulet', 'prix' => 90, 'categorie' => 'plat',
            'photo' => UploadedFile::fake()->createWithContent('plat.png', $png),
        ], ['Accept' => 'application/json'])->assertCreated();

        $chemin = $reponse->json('image');
        $this->assertStringStartsWith('/uploads/plats/', $chemin);
        $this->assertFileExists(public_path($chemin));
        @unlink(public_path($chemin));
    }

    public function test_un_fichier_qui_n_est_pas_une_image_est_refuse(): void
    {
        Sanctum::actingAs($this->creerGerant());

        $this->post('/api/menus', [
            'nom' => 'X', 'prix' => 10, 'categorie' => 'plat',
            'photo' => UploadedFile::fake()->createWithContent('plat.txt', 'pas une image'),
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()->assertJsonValidationErrors('photo');
    }

    public function test_la_categorie_doit_etre_valide(): void
    {
        Sanctum::actingAs($this->creerGerant());

        $this->postJson('/api/menus', ['nom' => 'X', 'prix' => 10, 'categorie' => 'inconnue'])
            ->assertUnprocessable()->assertJsonValidationErrors('categorie');
    }

    public function test_recherche_et_filtre_par_categorie(): void
    {
        Sanctum::actingAs($this->creerServeur());
        Menu::create(['nom' => 'Harira', 'prix' => 30, 'categorie' => 'entree']);
        Menu::create(['nom' => 'Couscous', 'prix' => 140, 'categorie' => 'plat']);

        $this->getJson('/api/menus?categorie=plat')->assertOk()->assertJsonCount(1);
        $this->getJson('/api/menus?search=Har')->assertOk()->assertJsonCount(1);
    }
}
