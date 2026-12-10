<?php

namespace Tests\Feature;

use App\Models\Publication;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminArticleTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_publish_and_feature_article_with_revalidation(): void
    {
        config([
            'services.nextjs.revalidate_url' => 'https://frontend.test/api/revalidate',
            'services.nextjs.revalidate_secret' => 'test-secret',
        ]);
        Http::fake([
            'https://frontend.test/api/revalidate' => Http::response(['revalidated' => true], 200),
        ]);

        $admin = User::factory()->create();
        Sanctum::actingAs($admin);

        $publication = Publication::create([
            'name' => 'The Daily Star',
            'slug' => 'the-daily-star',
        ]);

        // Create draft external article
        $createResponse = $this->postJson('/api/v1/admin/articles', [
            'type' => 'external',
            'title' => 'Port Logistics Investigation',
            'summary' => 'A deep dive into port delays.',
            'status' => 'draft',
            'publication_id' => $publication->id,
            'original_url' => 'https://example.com/port-logistics',
        ]);

        $createResponse->assertStatus(201)
            ->assertJsonPath('slug', 'port-logistics-investigation')
            ->assertJsonPath('status', 'draft');

        $articleId = $createResponse->json('id');

        // Publish article
        $this->postJson("/api/v1/admin/articles/{$articleId}/publish")
            ->assertOk()
            ->assertJsonPath('status', 'published');

        // Feature article
        $this->postJson("/api/v1/admin/articles/{$articleId}/feature", [
            'is_featured' => true,
            'featured_order' => 1,
        ])->assertOk()
            ->assertJsonPath('is_featured', true);

        Http::assertSentCount(2);
    }
}
