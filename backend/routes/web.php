<?php

use Illuminate\Support\Facades\Route;

/*
| Em produção o front-end React (build do Vite) fica em public/ e o Laravel
| entrega o index.html para qualquer rota que não seja da API (SPA).
| Em desenvolvimento o nginx manda essas rotas direto para o Vite.
*/
Route::get('/{any?}', function () {
    $spa = public_path('index.html');

    abort_unless(file_exists($spa), 404, 'Front-end não compilado.');

    return response()->file($spa, ['Cache-Control' => 'no-cache']);
})->where('any', '^(?!api|sanctum|up).*$');
