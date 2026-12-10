<?php

namespace Tests\Feature;

use App\Models\Article;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SeoManagerTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_update_global_seo_settings_and_public_profile_reflects_them(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $this->putJson('/api/v1/admin/settings', [
            'seo_site_title' => 'Emrul Hasan Bappi — Investigative Archive',
            'seo_title_template' => '%s | Bappi',
            'seo_default_description' => 'Covering Human Rights, Crime & Justice.',
            'seo_keywords' => 'human rights, crime, justice',
            'seo_canonical_url' => 'https://emrulbappi.com',
            'seo_robots_index' => false,
            'seo_robots_follow' => true,
            'seo_schema_type' => 'Person',
        ])->assertOk();

        $this->getJson('/api/v1/profile')
            ->assertOk()
            ->assertJsonPath('seo_site_title', 'Emrul Hasan Bappi — Investigative Archive')
            ->assertJsonPath('seo_title_template', '%s | Bappi')
            ->assertJsonPath('seo_robots_index', false)
            ->assertJsonPath('seo_robots_follow', true)
            ->assertJsonPath('seo_schema_type', 'Person');
    }

    public function test_admin_can_audit_quick_edit_and_autofill_content_seo(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $article = Article::create([
            'type' => 'external',
            'title' => 'Landmark Court Verdict on Custodial Death',
            'slug' => 'landmark-court-verdict',
            'summary' => 'A detailed report on the High Court ruling.',
            'status' => 'published',
        ]);

        $this->getJson('/api/v1/admin/seo/audit')
            ->assertOk()
            ->assertJsonPath('summary.total_items', 1)
            ->assertJsonPath('summary.missing_title_count', 1)
            ->assertJsonPath('data.0.id', $article->id);

        $this->postJson('/api/v1/admin/seo/auto-fill')
            ->assertOk()
            ->assertJsonPath('updated_count', 1);

        $article->refresh();
        $this->assertSame('Landmark Court Verdict on Custodial Death', $article->seo_title);
        $this->assertSame('A detailed report on the High Court ruling.', $article->seo_description);

        $this->patchJson("/api/v1/admin/seo/items/article/{$article->id}", [
            'seo_title' => 'Custom SEO Title',
            'seo_description' => 'Custom SEO Description',
        ])->assertOk()
            ->assertJsonPath('seo_title', 'Custom SEO Title')
            ->assertJsonPath('seo_description', 'Custom SEO Description');
    }
}
