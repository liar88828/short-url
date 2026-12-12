<?php

namespace App\Http\Controllers;

use App\Services\ObservabilityLogsService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ObservabilityLogsController extends Controller
{
    public function __construct(
        public ObservabilityLogsService $logsService,
    ) {}

    /**
     * Display system, gateway, and SSO logs.
     */
    public function index(Request $request): Response
    {
        $files = $this->logsService->listLogFiles();
        $defaultFile = $files[0]['name'] ?? 'laravel.log';

        $tab = $request->string('tab', 'system')->toString();
        if (! in_array($tab, ['system', 'gateway', 'sso'], true)) {
            $tab = 'system';
        }

        $selectedFile = $request->string('file', $defaultFile)->toString();
        if ($files !== [] && ! collect($files)->contains('name', $selectedFile)) {
            $selectedFile = $defaultFile;
        }

        $level = $request->string('level', 'all')->toString();
        $search = $request->string('search', '')->toString();
        $status = $request->string('status', 'all')->toString();
        $page = max(1, $request->integer('page', 1));

        $systemLogs = $tab === 'system'
            ? $this->logsService->getSystemLogs($selectedFile, $level, $search, $page)
            : null;

        $gatewayLogs = $tab === 'gateway'
            ? $this->logsService->getGatewayLogs($search, $status)
            : null;

        $ssoLogs = $tab === 'sso'
            ? $this->logsService->getSsoLogs($search, $status)
            : null;

        return Inertia::render('observability/logs/index', [
            'tab' => $tab,
            'files' => $files,
            'selectedFile' => $selectedFile,
            'systemLogs' => $systemLogs,
            'gatewayLogs' => $gatewayLogs,
            'ssoLogs' => $ssoLogs,
            'filters' => [
                'level' => $level,
                'search' => $search,
                'status' => $status,
            ],
        ]);
    }

    /**
     * Clear (truncate) a selected application log file.
     */
    public function clear(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'file' => ['required', 'string', 'max:255'],
        ]);

        $cleared = $this->logsService->clearLogFile($validated['file']);

        return back()->with(
            $cleared ? 'success' : 'error',
            $cleared ? "Log file {$validated['file']} berhasil dikosongkan." : 'File log tidak ditemukan.',
        );
    }
}
