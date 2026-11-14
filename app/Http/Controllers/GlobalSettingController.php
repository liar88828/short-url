<?php

namespace App\Http\Controllers;

use App\Data\Validate\UpdateGlobalSettingData;
use App\Models\GlobalSetting;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class GlobalSettingController extends Controller
{
    /**
     * Show the global gateway settings page.
     */
    public function index(): Response
    {
        return Inertia::render('global-settings/index', [
            'settings' => GlobalSetting::current(),
        ]);
    }

    /**
     * Update global gateway settings.
     */
    public function update(UpdateGlobalSettingData $data): RedirectResponse
    {
        $settings = GlobalSetting::current();
        $settings->update($data->toArray());

        return redirect()->back()->with('success', 'Global settings updated.');
    }
}
