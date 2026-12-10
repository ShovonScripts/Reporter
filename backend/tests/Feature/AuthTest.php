<?php

namespace Tests\Feature;

use App\Mail\NewLoginAlert;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_protected_admin_routes_require_authentication(): void
    {
        $this->getJson('/api/v1/admin/auth/user')->assertStatus(401);
        $this->getJson('/api/v1/admin/articles')->assertStatus(401);
    }

    public function test_admin_can_login_and_logout(): void
    {
        $user = User::factory()->create([
            'email' => 'admin@prodo.test',
            'password' => Hash::make('secret-pass'),
        ]);

        $response = $this->withHeaders(['Referer' => 'http://localhost:3000'])
            ->postJson('/api/v1/admin/auth/login', [
                'email' => 'admin@prodo.test',
                'password' => 'secret-pass',
            ]);

        $response->assertOk()
            ->assertJsonPath('user.email', 'admin@prodo.test')
            ->assertJsonPath('user.two_factor_enabled', false);

        $this->withHeaders(['Referer' => 'http://localhost:3000'])
            ->actingAs($user)
            ->postJson('/api/v1/admin/auth/logout')
            ->assertOk();
    }

    public function test_invalid_credentials_return_validation_error(): void
    {
        User::factory()->create([
            'email' => 'admin@prodo.test',
            'password' => Hash::make('secret-pass'),
        ]);

        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'admin@prodo.test',
            'password' => 'wrong-pass',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['email']);
    }

    public function test_login_from_new_ip_sends_security_alert_email(): void
    {
        Mail::fake();

        User::factory()->create([
            'email' => 'admin@prodo.test',
            'password' => Hash::make('secret-pass'),
        ]);

        // First login records initial IP without sending an alert
        $this->withHeaders(['Referer' => 'http://localhost:3000'])
            ->withServerVariables(['REMOTE_ADDR' => '10.0.0.1'])
            ->postJson('/api/v1/admin/auth/login', [
                'email' => 'admin@prodo.test',
                'password' => 'secret-pass',
            ])->assertOk();

        Mail::assertNothingQueued();

        // Second login from a different IP triggers NewLoginAlert
        $this->withHeaders(['Referer' => 'http://localhost:3000'])
            ->withServerVariables(['REMOTE_ADDR' => '10.0.0.2'])
            ->postJson('/api/v1/admin/auth/login', [
                'email' => 'admin@prodo.test',
                'password' => 'secret-pass',
            ])->assertOk();

        Mail::assertQueued(NewLoginAlert::class, function (NewLoginAlert $mail) {
            return $mail->hasTo('admin@prodo.test') && $mail->ipAddress === '10.0.0.2';
        });
    }

    public function test_two_factor_challenge_and_recovery_code_login(): void
    {
        $user = User::factory()->create([
            'email' => 'admin@prodo.test',
            'password' => Hash::make('secret-pass'),
        ]);
        $user->enableTwoFactor('JBSWY3DPEHPK3PXP', ['RECOVERY-1', 'RECOVERY-2']);

        // Missing 2FA code returns 428 Precondition Required
        $this->postJson('/api/v1/admin/auth/login', [
            'email' => 'admin@prodo.test',
            'password' => 'secret-pass',
        ])->assertStatus(428)
            ->assertJsonPath('two_factor_required', true);

        // Valid recovery code logs in and consumes the code
        $this->withHeaders(['Referer' => 'http://localhost:3000'])
            ->postJson('/api/v1/admin/auth/login', [
                'email' => 'admin@prodo.test',
                'password' => 'secret-pass',
                'two_factor_code' => 'RECOVERY-1',
            ])->assertOk()
            ->assertJsonPath('user.two_factor_enabled', true);

        $user->refresh();
        $this->assertNotContains('RECOVERY-1', $user->two_factor_recovery_codes);
        $this->assertContains('RECOVERY-2', $user->two_factor_recovery_codes);
    }
}
