<?php

namespace Tests\Feature;

use App\Mail\ContactNotification;
use App\Mail\NewsletterConfirmation;
use App\Models\ContactMessage;
use App\Models\SiteSetting;
use App\Models\Subscriber;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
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
}
