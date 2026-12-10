<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class MediaTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_upload_resize_update_and_delete_image(): void
    {
        Storage::fake('public');

        $admin = User::factory()->create();
        Sanctum::actingAs($admin);

        // 1. Upload 1000x800 PNG
        $file = UploadedFile::fake()->image('sample.png', 1000, 800);
        $uploadRes = $this->post('/api/v1/admin/media', [
            'file' => $file,
            'alt_text' => 'Initial alt',
            'rights_confirmed' => true,
        ], ['Accept' => 'application/json']);

        $uploadRes->assertStatus(201)
            ->assertJsonPath('width', 1000)
            ->assertJsonPath('height', 800)
            ->assertJsonPath('rights_confirmed', true);

        $id = $uploadRes->json('id');
        $path = $uploadRes->json('path');
        Storage::disk('public')->assertExists($path);

        // 2. Resize with cover mode to 400x300
        $resizeRes = $this->postJson("/api/v1/admin/media/{$id}/resize", [
            'width' => 400,
            'height' => 300,
            'mode' => 'cover',
        ]);

        $resizeRes->assertOk()
            ->assertJsonPath('width', 400)
            ->assertJsonPath('height', 300);

        // 3. Update metadata
        $this->putJson("/api/v1/admin/media/{$id}", [
            'alt_text' => 'Updated alt text',
            'credit' => 'Staff Photographer',
            'rights_confirmed' => true,
        ])->assertOk()
            ->assertJsonPath('alt_text', 'Updated alt text')
            ->assertJsonPath('credit', 'Staff Photographer');

        // 4. Delete media and verify file removed
        $this->deleteJson("/api/v1/admin/media/{$id}")
            ->assertOk();

        Storage::disk('public')->assertMissing($path);
    }
}
