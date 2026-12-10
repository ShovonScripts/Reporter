<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\NewsletterConfirmation;
use App\Models\SiteSetting;
use App\Models\Subscriber;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;

class NewsletterController extends Controller
{
    public function subscribe(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email|max:255',
            'source' => 'nullable|string|max:100',
        ]);

        $existing = Subscriber::where('email', $request->email)->first();

        if ($existing) {
            if ($existing->isConfirmed()) {
                throw ValidationException::withMessages([
                    'email' => 'This email is already subscribed.',
                ]);
            }

            $confirmToken = Subscriber::generateToken();
            $existing->update([
                'status' => 'pending',
                'source' => $request->source ?? $existing->source,
                'consent_text_version' => $this->getConsentVersion(),
            ]);
            $existing->setConfirmToken($confirmToken);
            $existing->save();

            $this->sendConfirmationEmail($existing, $confirmToken);

            return response()->json([
                'message' => 'Confirmation email sent. Please check your inbox.',
            ]);
        }

        $subscriber = Subscriber::create([
            'email' => $request->email,
            'status' => 'pending',
            'source' => $request->source ?? 'website',
            'consent_text_version' => $this->getConsentVersion(),
        ]);

        $confirmToken = Subscriber::generateToken();
        $subscriber->setConfirmToken($confirmToken);
        $subscriber->save();

        $this->sendConfirmationEmail($subscriber, $confirmToken);

        return response()->json([
            'message' => 'Confirmation email sent. Please check your inbox to complete your subscription.',
        ]);
    }

    public function confirm(string $token): JsonResponse
    {
        $subscribers = Subscriber::where('status', 'pending')->get();

        $subscriber = null;
        foreach ($subscribers as $s) {
            if ($s->verifyConfirmToken($token)) {
                $subscriber = $s;
                break;
            }
        }

        if (! $subscriber) {
            return response()->json([
                'message' => 'Invalid or expired confirmation link.',
            ], 400);
        }

        $subscriber->update([
            'status' => 'confirmed',
            'confirmed_at' => now(),
            'confirm_token_hash' => null,
        ]);

        $unsubscribeToken = Subscriber::generateToken();
        $subscriber->setUnsubscribeToken($unsubscribeToken);
        $subscriber->save();

        return response()->json([
            'message' => 'You have been successfully subscribed!',
        ]);
    }

    public function unsubscribe(string $token): JsonResponse
    {
        $subscribers = Subscriber::where('status', 'confirmed')->get();

        $subscriber = null;
        foreach ($subscribers as $s) {
            if ($s->verifyUnsubscribeToken($token)) {
                $subscriber = $s;
                break;
            }
        }

        if (! $subscriber) {
            return response()->json([
                'message' => 'Invalid or expired unsubscribe link.',
            ], 400);
        }

        $subscriber->update([
            'status' => 'unsubscribed',
            'unsubscribe_token_hash' => null,
        ]);

        return response()->json([
            'message' => 'You have been unsubscribed.',
        ]);
    }

    private function getConsentVersion(): string
    {
        return SiteSetting::get('newsletter_consent_version', '1.0');
    }

    private function sendConfirmationEmail(Subscriber $subscriber, ?string $token = null): void
    {
        if (! $token) {
            return;
        }

        $confirmUrl = rtrim(config('app.frontend_url'), '/')."/newsletter/confirm/{$token}";

        Mail::to($subscriber->email)
            ->queue(new NewsletterConfirmation($subscriber, $confirmUrl));
    }
}
