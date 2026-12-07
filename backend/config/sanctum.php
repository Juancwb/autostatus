<?php

use Laravel\Sanctum\Sanctum;

return [

    // Domínios do front-end + o próprio domínio do APP_URL (produção).
    'stateful' => array_filter(array_merge(
        explode(',', env('SANCTUM_STATEFUL_DOMAINS', 'localhost,127.0.0.1,::1')),
        [ltrim(Sanctum::currentApplicationUrlWithPort(), ',')]
    )),

    'guard' => ['web'],

    'expiration' => 1440,

    'token_prefix' => env('SANCTUM_TOKEN_PREFIX', ''),

    'middleware' => [
        'authenticate_session' => Laravel\Sanctum\Http\Middleware\AuthenticateSession::class,
        'encrypt_cookies' => \Illuminate\Cookie\Middleware\EncryptCookies::class,
        'validate_csrf_token' => \Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class,
    ],

];
