<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ProfileEntry;
use App\Models\SiteSetting;
use Illuminate\Http\JsonResponse;

class ProfileController extends Controller
{
    public function show(): JsonResponse
    {
        $settings = SiteSetting::allAsArray();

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
            'social_links' => $settings['social_links'] ?? [],
            'contact_details' => $settings['contact_details'] ?? [],
            'career' => ProfileEntry::verified()->career()->orderBy('position')->get(['id', 'kind', 'title', 'organisation', 'start_date', 'end_date', 'description', 'url', 'position']),
            'education' => ProfileEntry::verified()->education()->orderBy('position')->get(['id', 'kind', 'title', 'organisation', 'start_date', 'end_date', 'description', 'url', 'position']),
            'recognition' => ProfileEntry::verified()->recognition()->orderBy('position')->get(['id', 'kind', 'title', 'organisation', 'start_date', 'end_date', 'description', 'url', 'position']),
        ];

        return response()->json($profile);
    }
}
