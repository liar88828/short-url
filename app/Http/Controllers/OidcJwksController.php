<?php

namespace App\Http\Controllers;

use App\Services\Oidc\OidcKeys;
use Illuminate\Http\JsonResponse;

class OidcJwksController extends Controller
{
    /**
     * Return the JSON Web Key Set used to verify issued id_tokens.
     */
    public function __invoke(): JsonResponse
    {
        return response()->json(OidcKeys::jwks());
    }
}
