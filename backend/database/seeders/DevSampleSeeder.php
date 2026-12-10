<?php

namespace Database\Seeders;

use App\Models\Article;
use App\Models\CaseFile;
use App\Models\CaseFilePart;
use App\Models\CaseFileTimeline;
use App\Models\Category;
use App\Models\ProfileEntry;
use App\Models\Publication;
use App\Models\SiteSetting;
use App\Models\Tag;
use Illuminate\Database\Seeder;

class DevSampleSeeder extends Seeder
{
    /**
     * Seed clearly marked sample data for local development and UI verification.
     */
    public function run(): void
    {
        SiteSetting::set('journalist_name', 'ProDo Reporter (Sample)', 'text');
        SiteSetting::set('positioning_line', 'Investigative & public-interest reporting.', 'text');
        SiteSetting::set('bio', 'Sample development profile for testing public and admin views.', 'text');

        $dailyStar = Publication::firstOrCreate(
            ['slug' => 'the-daily-star'],
            ['name' => 'The Daily Star', 'website_url' => 'https://www.thedailystar.net']
        );

        $investigations = Category::firstOrCreate(
            ['slug' => 'investigations'],
            ['name' => 'Investigations', 'description' => 'In-depth public interest investigations.', 'position' => 1]
        );

        $environment = Category::firstOrCreate(
            ['slug' => 'environment'],
            ['name' => 'Environment', 'description' => 'Climate, rivers, and urban ecology.', 'position' => 2]
        );

        $tagProcurement = Tag::firstOrCreate(['slug' => 'procurement'], ['name' => 'Procurement']);
        $tagWater = Tag::firstOrCreate(['slug' => 'water-quality'], ['name' => 'Water Quality']);

        $article1 = Article::updateOrCreate(
            ['slug' => 'sample-urban-transit-procurement'],
            [
                'type' => 'external',
                'title' => 'Sample Investigation: Urban Transit Procurement Delays',
                'summary' => 'An examination of tender timelines, cost revisions, and oversight gaps across municipal transit contracts.',
                'status' => 'published',
                'published_at' => now()->subDays(12),
                'publication_id' => $dailyStar->id,
                'original_url' => 'https://example.com/sample-transit-procurement',
                'is_featured' => true,
                'featured_order' => 1,
                'reading_minutes' => 6,
            ]
        );
        $article1->categories()->sync([$investigations->id]);
        $article1->tags()->sync([$tagProcurement->id]);

        $article2 = Article::updateOrCreate(
            ['slug' => 'sample-river-basin-monitoring'],
            [
                'type' => 'internal',
                'title' => 'Sample Long Read: Tracking River Basin Water Quality',
                'summary' => 'Field notes and public testing records from three industrial corridors.',
                'body_html' => '<p>This is a sample internal long-read article seeded for local development and layout verification.</p><p>Public water quality records over five years show seasonal spikes in dissolved solids downstream of major industrial clusters.</p>',
                'status' => 'published',
                'published_at' => now()->subDays(4),
                'is_featured' => true,
                'featured_order' => 2,
                'reading_minutes' => 8,
            ]
        );
        $article2->categories()->sync([$environment->id]);
        $article2->tags()->sync([$tagWater->id]);

        $caseFile = CaseFile::updateOrCreate(
            ['slug' => 'sample-municipal-contracts-dossier'],
            [
                'title' => 'Sample Case File: Municipal Infrastructure Contracts',
                'deck' => 'A multi-part review of public procurement records and audit findings.',
                'status' => 'published',
                'case_status' => 'ongoing',
                'period_start' => now()->subMonths(6)->toDateString(),
                'overview_html' => '<p>Sample case file overview used to verify the dossier layout, series parts, and timeline rendering.</p>',
                'methods_html' => '<p>Reviewed public tender filings, annual audit summaries, and municipal budget disclosures.</p>',
                'impact_html' => '<p>Placeholder impact section for local UI testing.</p>',
            ]
        );

        CaseFilePart::updateOrCreate(
            ['case_file_id' => $caseFile->id, 'article_id' => $article1->id],
            ['position' => 1, 'note' => 'Part 1: Initial tender analysis']
        );

        CaseFileTimeline::updateOrCreate(
            ['case_file_id' => $caseFile->id, 'position' => 1],
            ['date' => now()->subMonths(5)->toDateString(), 'text' => 'Initial public tender documents obtained and reviewed.']
        );

        ProfileEntry::updateOrCreate(
            ['kind' => 'career', 'title' => 'Staff Reporter (Sample)', 'organisation' => 'The Daily Star'],
            [
                'start_date' => '2022-01-01',
                'description' => 'Sample career entry for local development.',
                'verified' => true,
                'position' => 1,
            ]
        );
    }
}
