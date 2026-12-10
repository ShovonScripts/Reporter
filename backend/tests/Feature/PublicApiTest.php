<?php

namespace Tests\Feature;

use App\Models\Article;
use App\Models\Category;
use App\Models\Publication;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_metadata_endpoints_return_ok(): void
    {
        $this->getJson('/api/v1/profile')->assertOk();
        $this->getJson('/api/v1/categories')->assertOk();
        $this->getJson('/api/v1/tags')->assertOk();
        $this->getJson('/api/v1/publications')->assertOk();
        $this->getJson('/api/v1/case-files')->assertOk();
    }

    public function test_articles_endpoint_returns_only_published_articles(): void
    {
        $publication = Publication::create([
            'name' => 'The Daily Star',
            'slug' => 'the-daily-star',
        ]);

        $category = Category::create([
            'name' => 'Investigations',
            'slug' => 'investigations',
        ]);

        $published = Article::create([
            'type' => 'external',
            'title' => 'Published Investigation',
            'slug' => 'published-investigation',
            'summary' => 'Public summary.',
            'status' => 'published',
            'published_at' => now()->subDay(),
            'publication_id' => $publication->id,
            'original_url' => 'https://example.com/published',
        ]);
        $published->categories()->attach($category->id);

        Article::create([
            'type' => 'internal',
            'title' => 'Secret Draft',
            'slug' => 'secret-draft',
            'summary' => 'Draft summary.',
            'status' => 'draft',
        ]);

        $response = $this->getJson('/api/v1/articles');
        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'published-investigation');

        $this->getJson('/api/v1/articles/published-investigation')
            ->assertOk()
            ->assertJsonPath('title', 'Published Investigation');

        $this->getJson('/api/v1/articles/secret-draft')
            ->assertStatus(404);
    }

    public function test_search_endpoint_finds_published_articles_and_handles_empty_query(): void
    {
        $publication = Publication::create([
            'name' => 'The Daily Star',
            'slug' => 'the-daily-star',
        ]);

        Article::create([
            'type' => 'external',
            'title' => 'River Pollution Report',
            'slug' => 'river-pollution-report',
            'summary' => 'Industrial runoff analysis.',
            'status' => 'published',
            'published_at' => now()->subDay(),
            'publication_id' => $publication->id,
            'original_url' => 'https://example.com/river',
        ]);

        $this->getJson('/api/v1/search')
            ->assertOk()
            ->assertExactJson(['articles' => [], 'case_files' => []]);

        $this->getJson('/api/v1/search?q=River')
            ->assertOk()
            ->assertJsonCount(1, 'articles')
            ->assertJsonPath('articles.0.slug', 'river-pollution-report');
    }
}
