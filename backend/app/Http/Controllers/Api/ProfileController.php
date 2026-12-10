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

        $seoOgImageId = $settings['seo_og_image_id'] ?? null;
        $seoOgMedia = $seoOgImageId ? Media::find($seoOgImageId) : null;

        $showPhotography = array_key_exists('show_photography', $settings)
            ? filter_var($settings['show_photography'], FILTER_VALIDATE_BOOLEAN)
            : true;
        $showAchievements = array_key_exists('show_achievements', $settings)
            ? filter_var($settings['show_achievements'], FILTER_VALIDATE_BOOLEAN)
            : true;
        $showProfilePage = array_key_exists('show_profile_page', $settings)
            ? filter_var($settings['show_profile_page'], FILTER_VALIDATE_BOOLEAN)
            : true;
        $seoRobotsIndex = array_key_exists('seo_robots_index', $settings)
            ? filter_var($settings['seo_robots_index'], FILTER_VALIDATE_BOOLEAN)
            : true;
        $seoRobotsFollow = array_key_exists('seo_robots_follow', $settings)
            ? filter_var($settings['seo_robots_follow'], FILTER_VALIDATE_BOOLEAN)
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
            'seo_site_title' => $settings['seo_site_title'] ?? '',
            'seo_title_template' => $settings['seo_title_template'] ?? '',
            'seo_default_description' => $settings['seo_default_description'] ?? '',
            'seo_keywords' => $settings['seo_keywords'] ?? '',
            'seo_og_image_url' => $seoOgMedia && $seoOgMedia->canBePublic() ? $seoOgMedia->url : null,
            'seo_twitter_handle' => $settings['seo_twitter_handle'] ?? '',
            'seo_canonical_url' => $settings['seo_canonical_url'] ?? '',
            'seo_robots_index' => $seoRobotsIndex,
            'seo_robots_follow' => $seoRobotsFollow,
            'seo_google_verification' => $settings['seo_google_verification'] ?? '',
            'seo_bing_verification' => $settings['seo_bing_verification'] ?? '',
            'seo_schema_type' => $settings['seo_schema_type'] ?? 'Person',
            'seo_robots_txt_extra' => $settings['seo_robots_txt_extra'] ?? '',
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
