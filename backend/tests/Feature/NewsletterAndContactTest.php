<?php

namespace Tests\Feature;

use App\Mail\ContactNotification;
use App\Mail\NewsletterConfirmation;
use App\Mail\NewsletterIssueMail;
use App\Models\ContactMessage;
use App\Models\SiteSetting;
use App\Models\Subscriber;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class NewsletterAndContactTest extends TestCase
{
    use RefreshDatabase;

    public function test_newsletter_subscribe_and_confirm_flow(): void
    {
        Mail::fake();

        $this->postJson('/api/v1/newsletter/subscribe', [
            'email' => 'reader@example.com',
            'source' => 'homepage',
        ])->assertOk();

        $subscriber = Subscriber::where('email', 'reader@example.com')->first();
        $this->assertNotNull($subscriber);
        $this->assertEquals('pending', $subscriber->status);

        $sentToken = null;
        Mail::assertQueued(NewsletterConfirmation::class, function (NewsletterConfirmation $mail) use (&$sentToken) {
            if ($mail->hasTo('reader@example.com')) {
                $sentToken = basename((string) parse_url($mail->confirmUrl, PHP_URL_PATH));

                return true;
            }

            return false;
        });

        $this->assertNotNull($sentToken);

        $this->getJson("/api/v1/newsletter/confirm/{$sentToken}")
            ->assertOk();

        $subscriber->refresh();
        $this->assertEquals('confirmed', $subscriber->status);

        $this->getJson('/api/v1/newsletter/confirm/invalid-token')
            ->assertStatus(400);
    }

    public function test_contact_form_stores_message_and_respects_honeypot(): void
    {
        Mail::fake();
        SiteSetting::set('contact_notification_email', 'editor@prodo.test', 'email');

        // Honeypot submission pretends to succeed without persisting
        $this->postJson('/api/v1/contact', [
            'name' => 'Bot',
            'email' => 'bot@example.com',
            'message' => 'Spam',
            'honeypot' => 'filled',
        ])->assertOk();

        $this->assertEquals(0, ContactMessage::count());
        Mail::assertNothingQueued();

        // Legitimate submission stores record and queues notification
        $this->postJson('/api/v1/contact', [
            'name' => 'Jane Doe',
            'email' => 'jane@example.com',
            'message' => 'Tip about an upcoming story.',
        ])->assertOk();

        $this->assertEquals(1, ContactMessage::count());
        Mail::assertQueued(ContactNotification::class, function (ContactNotification $mail) {
            return $mail->hasTo('editor@prodo.test') && $mail->email === 'jane@example.com';
        });
    }

    public function test_admin_can_test_send_and_send_newsletter_issue_with_valid_unsubscribe_link(): void
    {
        Mail::fake();

        $admin = User::factory()->create();
        Sanctum::actingAs($admin);

        $subscriber = Subscriber::create([
            'email' => 'confirmed@example.com',
            'status' => 'confirmed',
            'confirmed_at' => now(),
        ]);
        $subscriber->setUnsubscribeToken(Subscriber::generateToken());
        $subscriber->save();

        // Create draft issue
        $createRes = $this->postJson('/api/v1/admin/newsletter-issues', [
            'subject' => 'Weekly Dispatch #1',
            'preview_text' => 'Top stories this week',
            'body_html' => '<p>Hello readers.</p>',
            'status' => 'draft',
        ])->assertStatus(201);

        $issueId = $createRes->json('id');

        // Test send to a non-subscriber email does not create a subscriber record
        $this->postJson("/api/v1/admin/newsletter-issues/{$issueId}/test-send", [
            'test_email' => 'preview@example.com',
        ])->assertOk();

        $this->assertNull(Subscriber::where('email', 'preview@example.com')->first());
        Mail::assertQueued(NewsletterIssueMail::class, fn (NewsletterIssueMail $m) => $m->hasTo('preview@example.com'));

        // Send issue to confirmed subscribers
        $this->postJson("/api/v1/admin/newsletter-issues/{$issueId}/send")
            ->assertOk();

        $unsubscribeUrl = null;
        Mail::assertQueued(NewsletterIssueMail::class, function (NewsletterIssueMail $mail) use (&$unsubscribeUrl) {
            if ($mail->hasTo('confirmed@example.com')) {
                $unsubscribeUrl = $mail->unsubscribeUrl;

                return true;
            }

            return false;
        });

        $this->assertNotNull($unsubscribeUrl);

        // Verify the unsubscribe token in the email actually works
        $token = basename((string) parse_url($unsubscribeUrl, PHP_URL_PATH));
        $this->getJson("/api/v1/newsletter/unsubscribe/{$token}")
            ->assertOk();

        $subscriber->refresh();
        $this->assertEquals('unsubscribed', $subscriber->status);
    }
}
