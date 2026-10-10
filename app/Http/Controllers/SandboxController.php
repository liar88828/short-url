<?php

namespace App\Http\Controllers;

use App\Services\SandboxService;
use Inertia\Inertia;
use Inertia\Response;

class SandboxController extends Controller
{
    public function __construct(
        public SandboxService $sandboxService,
    ) {}

    /**
     * Display the Sandbox API tester page.
     */
    public function index(): Response
    {
        return Inertia::render('sandbox/index', [
            'itemShorts' => $this->sandboxService->getItemShortsForSandbox(),
        ]);
    }
}
