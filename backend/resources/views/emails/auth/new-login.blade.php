<x-mail::message>
# New Admin Sign-In Detected

Hello {{ $userName }},

A sign-in to your ProDo Reporter admin account was detected from a new IP address.

- **IP Address:** {{ $ipAddress }}
- **User Agent:** {{ $userAgent }}
- **Time (UTC):** {{ $loggedInAt }}

If this was you, no action is needed. If you do not recognize this activity, rotate your password and recovery codes immediately.
</x-mail::message>
