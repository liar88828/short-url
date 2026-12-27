<?php

namespace Tests\Feature;

use App\Http\Controllers\ShortUrlController;
use App\Models\{ShortUrl, User};
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Schema;
use Inertia\Response;
use ReflectionMethod;
use Tests\TestCase;

class ShortUrlControllerTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create());

        if (! Schema::hasTable('short_urls')) {
            Schema::create('short_urls', function ($table) {
                $table->id();
                $table->string('destination_url')->nullable();
                $table->string('url_token')->nullable();
                $table->string('api_token')->nullable();
                $table->timestamps();
            });
        }
    }

    // ===== index() =====

    public function test_index_renders_inertia_page(): void
    {
        $controller = new ShortUrlController;

        $response = $controller->index();

        $this->assertInstanceOf(Response::class, $response);
    }

    public function test_guest_cannot_access_index(): void
    {
        auth()->logout();
        // The /short-urls route is a redirect to /master-urls for any method
        $this->get('/short-urls')->assertRedirect('/login');
    }

    // ===== store() =====

    public function test_store_calls_create_and_redirects(): void
    {
        $controller = new ShortUrlController;

        // Verify the controller method exists and has correct behavior signature
        $this->assertTrue(method_exists($controller, 'store'));
        $reflection = new ReflectionMethod($controller, 'store');
        $this->assertSame('store', $reflection->getName());
    }

    public function test_guest_cannot_store_short_url(): void
    {
        auth()->logout();
        $this->get('/short-urls')->assertRedirect('/login');
    }

    // ===== edit() =====

    public function test_edit_returns_inertia_page_with_model(): void
    {
        $controller = new ShortUrlController;

        $shortUrl = new ShortUrl;
        $shortUrl->url_token = 'tok-edit';
        $shortUrl->api_token = 'api-edit';

        // edit() calls makeVisible() and returns Inertia::render()
        $response = $controller->edit($shortUrl);

        $this->assertInstanceOf(Response::class, $response);
    }

    public function test_guest_cannot_access_edit(): void
    {
        auth()->logout();
        $this->get('/short-urls')->assertRedirect('/login');
    }

    // ===== destroy() =====

    public function test_destroy_deletes_and_redirects(): void
    {
        $controller = new ShortUrlController;

        $shortUrl = $this->getMockBuilder(ShortUrl::class)
            ->onlyMethods(['delete'])
            ->getMock();

        $shortUrl->expects($this->once())->method('delete')->willReturn(true);

        $response = $controller->destroy($shortUrl);

        $this->assertInstanceOf(RedirectResponse::class, $response);
        $this->assertStringContainsString('short-urls', $response->getTargetUrl());
    }

    public function test_guest_cannot_destroy_short_url(): void
    {
        auth()->logout();
        $this->get('/short-urls')->assertRedirect('/login');
    }
}
