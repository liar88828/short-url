<?php

namespace App\Http\Controllers;

use App\Services\GatewayService;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class GatewayController extends Controller
{
    public function __construct(
        public GatewayService $gatewayService,
    ) {}

    /**
     * Forward the incoming request to the target destination (MasterUrl original_url).
     */
    public function forward(Request $request, string $shortCode, string $subPath = ''): Response
    {
        return $this->gatewayService->forward($request, $shortCode, $subPath);
    }
}
