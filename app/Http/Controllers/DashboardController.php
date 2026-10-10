<?php

namespace App\Http\Controllers;

use App\Services\DashboardService;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        public DashboardService $dashboardService
    ) {}

    /**
     * Display the API Gateway analytics & health dashboard.
     */
    public function index(): Response
    {
        return Inertia::render('dashboard', $this->dashboardService->getDashboardData());
    }
}
