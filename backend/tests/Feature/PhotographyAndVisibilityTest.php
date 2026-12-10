<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\ProfileEntry;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PhotographyAndVisibilityTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_manage_photographs_and_toggle_visibility(): void
    {
        $admin = User::factory()->create();
        Sanctum::actingAs($admin);

        $media = Media::create([
            'path' => 'uploads/test/photo.webp',
            'mime' => 'image/webp',
            'width' => 800,
            'height' => 600,
            'rights_confirmed' => true,
        ]);

        // Create photograph
        $createRes = $this->postJson('/api/v1/admin/photographs', [
            'media_id' => $media->id,
            'title' => 'Dhaka Courtroom Morning',
            'caption' => 'Outside the metropolitan sessions court.',
            'location' => 'Dhaka',
            'is_published' => true,
        ]);

        $createRes->assertStatus(201)
            ->assertJsonPath('title', 'Dhaka Courtroom Morning');

        // Public API returns photograph when enabled
        $this->getJson('/api/v1/photographs')
            ->assertOk()
            ->assertJsonPath('enabled', true)
            ->assertJsonCount(1, 'data');

        // Toggle Photography OFF
        $this->putJson('/api/v1/admin/settings', [
            'show_photography' => false,
        ])->assertOk();

        $this->getJson('/api/v1/photographs')
            ->assertOk()
            ->assertJsonPath('enabled', false)
            ->assertJsonCount(0, 'data');

        $this->getJson('/api/v1/profile')
            ->assertOk()
            ->assertJsonPath('show_photography', false);
    }

    public function test_admin_can_toggle_achievements_and_profile_page_visibility(): void
    {
        $admin = User::factory()->create();
        Sanctum::actingAs($admin);

        ProfileEntry::create([
            'kind' => 'recognition',
            'title' => 'Investigative Reporting Award',
            'organisation' => 'Press Institute',
            'verified' => true,
            'position' => 1,
        ]);

        // Initially visible
        $this->getJson('/api/v1/profile')
            ->assertOk()
            ->assertJsonPath('show_achievements', true)
            ->assertJsonPath('show_profile_page', true)
            ->assertJsonCount(1, 'recognition');

        // Hide achievements and profile page
        $this->putJson('/api/v1/admin/settings', [
            'show_achievements' => false,
            'show_profile_page' => false,
        ])->assertOk();

        $this->getJson('/api/v1/profile')
            ->assertOk()
            ->assertJsonPath('show_achievements', false)
            ->assertJsonPath('show_profile_page', false)
            ->assertJsonCount(0, 'recognition');
    }
}
