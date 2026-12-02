<?php

namespace App\Http\Controllers;

use App\Enums\Categorie;
use App\Models\Menu;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class MenuController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $requete = Menu::query()->orderBy('categorie')->orderBy('nom');

        if ($request->filled('categorie')) {
            $requete->where('categorie', $request->query('categorie'));
        }
        if ($request->filled('search')) {
            $requete->where('nom', 'like', '%'.$request->query('search').'%');
        }
        if ($request->has('disponible')) {
            $requete->where('disponible', $request->boolean('disponible'));
        }

        return response()->json($requete->get());
    }

    public function show(Menu $menu): JsonResponse
    {
        return response()->json($menu);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'nom' => ['required', 'string', 'max:120'],
            'description' => ['nullable', 'string'],
            'prix' => ['required', 'numeric', 'min:0'],
            'categorie' => ['required', Rule::enum(Categorie::class)],
            'image' => ['nullable', 'string', 'max:255'],
            'photo' => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'disponible' => ['sometimes', 'boolean'],
        ]);

        $data = $this->avecPhoto($request, $data);

        return response()->json(Menu::create($data)->refresh(), 201);
    }

    public function update(Request $request, Menu $menu): JsonResponse
    {
        $data = $request->validate([
            'nom' => ['sometimes', 'required', 'string', 'max:120'],
            'description' => ['nullable', 'string'],
            'prix' => ['sometimes', 'required', 'numeric', 'min:0'],
            'categorie' => ['sometimes', 'required', Rule::enum(Categorie::class)],
            'image' => ['nullable', 'string', 'max:255'],
            'photo' => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'disponible' => ['sometimes', 'boolean'],
        ]);

        $menu->update($this->avecPhoto($request, $data));

        return response()->json($menu->refresh());
    }

    /** Bascule la disponibilité d'un plat (disponible / indisponible). */
    public function disponibilite(Menu $menu): JsonResponse
    {
        $menu->update(['disponible' => ! $menu->disponible]);

        return response()->json($menu->refresh());
    }

    public function destroy(Menu $menu): Response
    {
        $menu->delete();

        return response()->noContent();
    }

    /**
     * Si une photo est envoyée, elle est enregistrée dans public/uploads/plats
     * et son chemin devient la valeur du champ « image ».
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function avecPhoto(Request $request, array $data): array
    {
        unset($data['photo']);

        if ($request->hasFile('photo')) {
            $fichier = $request->file('photo');
            $nom = Str::uuid().'.'.$fichier->extension();
            $fichier->move(public_path('uploads/plats'), $nom);
            $data['image'] = '/uploads/plats/'.$nom;
        }

        return $data;
    }
}
