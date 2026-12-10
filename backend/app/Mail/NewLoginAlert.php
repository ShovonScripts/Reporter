<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class NewLoginAlert extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $userName,
        public string $ipAddress,
        public string $userAgent,
        public string $loggedInAt,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Security alert: New sign-in to your admin account',
        );
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'emails.auth.new-login',
            with: [
                'userName' => $this->userName,
                'ipAddress' => $this->ipAddress,
                'userAgent' => $this->userAgent,
                'loggedInAt' => $this->loggedInAt,
            ],
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
