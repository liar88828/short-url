<?php

namespace App\Http\Controllers;

use App\Data\Validate\StoreShortUrlData;
use App\Data\Validate\UpdateShortUrlData;
use App\Models\ShortUrl;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class ShortUrlController extends Controller
{
    /**
     * Display a listing of short URLs.
     */
    public function index(): Response
    {
        $shortUrls = ShortUrl::latest()->paginate(15);

        // @ignore-FindLayout
        return Inertia::render('short-urls/index', [
            'shortUrls' => $shortUrls,
        ]);
    }

    /**
     * Show the form for creating a new short URL.
     */
    public function create(): Response
    {
        // @ignore-FindLayout
        return Inertia::render('short-urls/create');
    }

    /**
     * Store a newly created short URL in storage.
     */
    public function store(StoreShortUrlData $data): RedirectResponse
    {
        ShortUrl::create($data->toArray());

        return redirect()->route('short-urls.index')
            ->with('success', 'Short URL created successfully.');
    }

    /**
     * Show the form for editing the specified short URL.
     */
    public function edit(ShortUrl $shortUrl): Response
    {
        // @ignore-FindLayout
        return Inertia::render('short-urls/edit', [
            'shortUrl' => $shortUrl->makeVisible(['url_token', 'api_token']),
        ]);
    }

    /**
     * Update the specified short URL in storage.
     */
    public function update(UpdateShortUrlData $data, ShortUrl $shortUrl): RedirectResponse
    {
        $shortUrl->update($data->toArray());

        return redirect()->route('short-urls.index')
            ->with('success', 'Short URL updated successfully.');
    }

    /**
     * Remove the specified short URL from storage.
     */
    public function destroy(ShortUrl $shortUrl): RedirectResponse
    {
        $shortUrl->delete();

        return redirect()->route('short-urls.index')
            ->with('success', 'Short URL deleted successfully.');
    }
}
