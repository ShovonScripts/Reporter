<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Media;
use App\Models\ProfileEntry;
use App\Models\SiteSetting;
use Illuminate\Http\JsonResponse;

class ProfileController extends Controller
{
    public function show(): JsonResponse
    {
        $settings = SiteSetting::allAsArray();
        $portraitMediaId = $settings['portrait_media_id'] ?? null;
        $portraitMedia = $portraitMediaId ? Media::find($portraitMediaId) : null;

        $showPhotography = array_key_exists('show_photography', $settings)
            ? filter_var($settings['show_photography'], FILTER_VALIDATE_BOOLEAN)
            : true;
        $showAchievements = array_key_exists('show_achievements', $settings)
            ? filter_var($settings['show_achievements'], FILTER_VALIDATE_BOOLEAN)
            : true;
        $showProfilePage = array_key_exists('show_profile_page', $settings)
            ? filter_var($settings['show_profile_page'], FILTER_VALIDATE_BOOLEAN)
            : true;

        $profile = [
            'site_name' => $settings['site_name'] ?? '',
            'site_description' => $settings['site_description'] ?? '',
            'journalist_name' => $settings['journalist_name'] ?? '',
            'positioning_line' => $settings['positioning_line'] ?? '',
            'bio' => $settings['bio'] ?? '',
            'header_tagline' => $settings['header_tagline'] ?? '',
            'footer_text' => $settings['footer_text'] ?? '',
            'case_files_intro' => $settings['case_files_intro'] ?? '',
            'newsletter_heading' => $settings['newsletter_heading'] ?? '',
            'newsletter_copy' => $settings['newsletter_copy'] ?? '',
            'contact_intro' => $settings['contact_intro'] ?? '',
            'accent_color' => $settings['accent_color'] ?? '',
            'portrait_url' => $portraitMedia && $portraitMedia->canBePublic() ? $portraitMedia->url : null,
            'show_photography' => $showPhotography,
            'show_achievements' => $showAchievements,
            'show_profile_page' => $showProfilePage,
            'social_links' => $settings['social_links'] ?? [],
            'contact_details' => $settings['contact_details'] ?? [],
            'career' => ProfileEntry::verified()->career()->orderBy('position')->get(['id', 'kind', 'title', 'organisation', 'start_date', 'end_date', 'description', 'url', 'position']),
            'education' => ProfileEntry::verified()->education()->orderBy('position')->get(['id', 'kind', 'title', 'organisation', 'start_date', 'end_date', 'description', 'url', 'position']),
            'recognition' => $showAchievements
                ? ProfileEntry::verified()->recognition()->orderBy('position')->get(['id', 'kind', 'title', 'organisation', 'start_date', 'end_date', 'description', 'url', 'position'])
                : [],
        ];

        return response()->json($profile);
    }
}
