<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\ProfileEntry;
use App\Models\Publication;
use App\Models\SiteSetting;
use Illuminate\Database\Seeder;

class EmrulHasanBappiSeeder extends Seeder
{
    /**
     * Configure site identity, categories, and verified profile for Emrul Hasan Bappi.
     */
    public function run(): void
    {
        SiteSetting::set('site_name', 'Emrul Hasan Bappi', 'text');
        SiteSetting::set('site_description', 'Emrul Hasan Bappi — Reporter at The Daily Star covering Human Rights, Crime & Justice in Bangladesh.', 'text');
        SiteSetting::set('journalist_name', 'Emrul Hasan Bappi', 'text');
        SiteSetting::set('positioning_line', 'Reporter at The Daily Star covering Human Rights, Crime & Justice.', 'text');
        SiteSetting::set('header_tagline', 'Human Rights, Crime & Justice', 'text');
        SiteSetting::set('bio', 'Emrul Hasan Bappi is a journalist at The Daily Star in Bangladesh, reporting on human rights, crime, courts, and justice.', 'text');
        SiteSetting::set('footer_text', 'Independent journalism archive.', 'text');
        SiteSetting::set('case_files_intro', 'Curated dossiers tracking major court proceedings, investigations, and justice cases.', 'text');
        SiteSetting::set('newsletter_heading', 'Dispatches newsletter', 'text');
        SiteSetting::set('newsletter_copy', 'Receive new investigations, court dispatches, and long-form reporting directly in your inbox.', 'text');
        SiteSetting::set('contact_intro', 'For story tips, legal updates, corrections, or collaboration inquiries.', 'text');

        Publication::firstOrCreate(
            ['slug' => 'the-daily-star'],
            ['name' => 'The Daily Star', 'website_url' => 'https://www.thedailystar.net']
        );

        $categories = [
            ['slug' => 'human-rights', 'name' => 'Human Rights', 'description' => 'Human rights reporting and victim justice.', 'position' => 1],
            ['slug' => 'crime-and-justice', 'name' => 'Crime & Justice', 'description' => 'Crime reporting, law enforcement, and accountability.', 'position' => 2],
            ['slug' => 'courts-and-law', 'name' => 'Courts & Law', 'description' => 'Tribunals, verdicts, and legal proceedings.', 'position' => 3],
            ['slug' => 'investigations', 'name' => 'Investigations', 'description' => 'In-depth public interest investigations.', 'position' => 4],
        ];

        foreach ($categories as $cat) {
            Category::updateOrCreate(
                ['slug' => $cat['slug']],
                [
                    'name' => $cat['name'],
                    'description' => $cat['description'],
                    'position' => $cat['position'],
                ]
            );
        }

        // Replace any dev sample career entry with verified Daily Star role
        ProfileEntry::where('title', 'Staff Reporter (Sample)')->delete();

        ProfileEntry::updateOrCreate(
            ['kind' => 'career', 'title' => 'Reporter', 'organisation' => 'The Daily Star'],
            [
                'description' => 'Covering Human Rights, Crime & Justice.',
                'url' => 'https://www.thedailystar.net/author/emrul-hasan-bappi',
                'verified' => true,
                'position' => 1,
            ]
        );
    }
}
