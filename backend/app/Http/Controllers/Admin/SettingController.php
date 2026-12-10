<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SiteSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    public function index(): JsonResponse
    {
        $settings = SiteSetting::allAsArray();

        return response()->json($settings);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'site_name' => 'nullable|string|max:255',
            'site_description' => 'nullable|string|max:500',
            'journalist_name' => 'nullable|string|max:255',
            'positioning_line' => 'nullable|string|max:255',
            'bio' => 'nullable|string',
            'header_tagline' => 'nullable|string|max:255',
            'footer_text' => 'nullable|string|max:255',
            'case_files_intro' => 'nullable|string|max:500',
            'newsletter_heading' => 'nullable|string|max:255',
            'newsletter_copy' => 'nullable|string',
            'newsletter_consent_version' => 'nullable|string|max:20',
            'contact_intro' => 'nullable|string|max:500',
            'contact_notification_email' => 'nullable|email|max:255',
            'accent_color' => ['nullable', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'portrait_media_id' => 'nullable|integer|exists:media,id',
            'show_photography' => 'nullable|boolean',
            'show_achievements' => 'nullable|boolean',
            'show_profile_page' => 'nullable|boolean',
            'seo_site_title' => 'nullable|string|max:255',
            'seo_title_template' => 'nullable|string|max:100',
            'seo_default_description' => 'nullable|string|max:500',
            'seo_keywords' => 'nullable|string|max:500',
            'seo_og_image_id' => 'nullable|integer|exists:media,id',
            'seo_twitter_handle' => 'nullable|string|max:100',
            'seo_canonical_url' => 'nullable|url|max:500',
            'seo_robots_index' => 'nullable|boolean',
            'seo_robots_follow' => 'nullable|boolean',
            'seo_google_verification' => 'nullable|string|max:255',
            'seo_bing_verification' => 'nullable|string|max:255',
            'seo_schema_type' => 'nullable|string|in:Person,NewsMediaOrganization',
            'seo_robots_txt_extra' => 'nullable|string|max:2000',
            'social_links' => 'nullable|array',
            'social_links.*' => 'nullable|string|url|max:500',
            'contact_details' => 'nullable|array',
        ]);

        if (isset($validated['social_links'])) {
            $validated['social_links'] = array_values(array_filter(
                $validated['social_links'],
                fn ($value) => filled($value)
            ));
        }

        foreach ($validated as $key => $value) {
            $type = is_bool($value) ? 'boolean' : (is_array($value) ? 'json' : 'text');
            SiteSetting::set($key, $value, $type);
        }

        $settings = SiteSetting::allAsArray();

        return response()->json($settings);
    }
}
