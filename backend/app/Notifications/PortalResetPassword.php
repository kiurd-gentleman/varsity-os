<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

/**
 * A plain reset-password email carrying an already-built URL. The stock
 * Illuminate\Auth\Notifications\ResetPassword notification resolves its URL
 * through a single static ResetPassword::createUrlUsing() closure — fine
 * with one guard, but Fortify (admin) registers its own such closure, and a
 * second guard-specific closure would just overwrite it. Building the URL
 * up front per portal (see Partner\User / Student\User) sidesteps that.
 */
class PortalResetPassword extends Notification
{
    use Queueable;

    public function __construct(private readonly string $url) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('Reset Password Notification')
            ->line('You are receiving this email because we received a password reset request for your account.')
            ->action('Reset Password', $this->url)
            ->line('This password reset link will expire in 60 minutes.')
            ->line('If you did not request a password reset, no further action is required.');
    }
}
