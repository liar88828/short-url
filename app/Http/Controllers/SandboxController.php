<?php

namespace App\Http\Controllers;

use App\Models\ItemShort;
use Inertia\Inertia;
use Inertia\Response;

class SandboxController extends Controller
{
    /**
     * Display the Sandbox API tester page.
     */
    public function index(): Response
    {
        $items = ItemShort::with([
            'masterUrl:id,original_name,original_url',
            'schemaPayloads',
        ])
            ->latest()
            ->get();

        $items->makeVisible(['short_token']);

        return Inertia::render('sandbox/index', [
            'itemShorts' => $items,
        ]);
    }
}
