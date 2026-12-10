<?php

namespace App\Console\Commands;

use App\Models\Article;
use App\Models\CaseFile;
use App\Models\CaseFilePart;
use App\Models\CaseFileTimeline;
use Illuminate\Console\Command;

class BuildCaseFiles extends Command
{
    protected $signature = 'casefiles:build';

    protected $description = 'Group recurring published investigations into curated Case Files';

    public function handle(): int
    {
        // Remove dev sample case file if still present
        CaseFile::where('slug', 'sample-municipal-contracts-dossier')->delete();

        $definitions = [
            [
                'slug' => 'sagar-runi-murder-investigation',
                'title' => 'Sagar-Runi Murder Investigation',
                'deck' => 'Tracking repeated probe deadlines, court hearings, and the 15-year wait for justice for journalist couple Sagar Sarowar and Meherun Runi.',
                'case_status' => 'ongoing',
                'overview_html' => '<p>This dossier compiles The Daily Star reporting on the investigation into the murders of journalists Sagar Sarowar and Meherun Runi, including court deadline extensions and statements from the victims’ families.</p>',
                'keywords' => ['sagar', 'runi'],
            ],
            [
                'slug' => 'july-uprising-legal-cases',
                'title' => 'July Uprising & Post-2024 Cases',
                'deck' => 'Courtroom dispatches and investigation tracking on cases filed in the aftermath of the 2024 July mass uprising.',
                'case_status' => 'ongoing',
                'overview_html' => '<p>A running record of investigations, bail proceedings, and trial progress in cases linked to the 2024 July uprising and campus violence.</p>',
                'keywords' => ['july uprising', 'uprising', 'shamim molla', 'shirin sharmin'],
            ],
            [
                'slug' => 'blogger-murder-trials',
                'title' => 'Stalled Blogger Murder Trials',
                'deck' => 'Monitoring witness absences, tribunal delays, and decade-long proceedings in high-profile blogger murder cases.',
                'case_status' => 'ongoing',
                'overview_html' => '<p>Reporting on courtroom delays and prosecution witness challenges across trials for the murders of bloggers and writers.</p>',
                'keywords' => ['blogger', 'oyasiqur', 'niloy', 'nazimuddin', 'avijit', 'dipan'],
            ],
            [
                'slug' => 'tonu-murder-investigation',
                'title' => 'Tonu Murder Investigation',
                'deck' => 'Follow-up dispatches on arrests, PBI custody, and remand proceedings in the Sohagi Jahan Tonu murder case.',
                'case_status' => 'ongoing',
                'overview_html' => '<p>Collected reporting on developments, arrests, and court remand hearings in the Sohagi Jahan Tonu murder investigation.</p>',
                'keywords' => ['tonu'],
            ],
            [
                'slug' => 'courts-tribunals-and-bail-access',
                'title' => 'Courts, Tribunals & Bail Access',
                'deck' => 'Reporting on judicial administration, e-bail rollouts, speedy trial tribunals, and courtroom bottlenecks.',
                'case_status' => 'ongoing',
                'overview_html' => '<p>Dispatches examining how Bangladesh’s courts and tribunals handle caseloads, e-bail systems, and access to justice.</p>',
                'keywords' => ['e-bail', 'speedy tribunal', 'justice in shifts', 'bar election'],
            ],
        ];

        $createdCount = 0;

        foreach ($definitions as $def) {
            $keywords = $def['keywords'];
            $articles = Article::published()
                ->where(function ($q) use ($keywords) {
                    foreach ($keywords as $kw) {
                        $q->orWhere('title', 'like', "%{$kw}%")
                            ->orWhere('summary', 'like', "%{$kw}%");
                    }
                })
                ->orderBy('published_at', 'asc')
                ->get();

            if ($articles->isEmpty()) {
                continue;
            }

            $earliest = $articles->first()->published_at;
            $latest = $articles->last()->published_at;
            $featuredMediaId = $articles->reverse()->first(fn ($a) => $a->featured_media_id !== null)?->featured_media_id;

            $caseFile = CaseFile::updateOrCreate(
                ['slug' => $def['slug']],
                [
                    'title' => $def['title'],
                    'deck' => $def['deck'],
                    'status' => 'published',
                    'case_status' => $def['case_status'],
                    'period_start' => $earliest?->toDateString(),
                    'period_end' => $latest?->toDateString(),
                    'overview_html' => $def['overview_html'],
                    'featured_media_id' => $featuredMediaId,
                ]
            );

            // Sync parts & timeline cleanly
            $caseFile->parts()->delete();
            $caseFile->timeline()->delete();

            foreach ($articles->values() as $idx => $article) {
                CaseFilePart::create([
                    'case_file_id' => $caseFile->id,
                    'article_id' => $article->id,
                    'position' => $idx + 1,
                    'note' => $article->summary,
                ]);

                if ($article->published_at) {
                    CaseFileTimeline::create([
                        'case_file_id' => $caseFile->id,
                        'date' => $article->published_at->toDateString(),
                        'text' => $article->title,
                        'position' => $idx + 1,
                    ]);
                }
            }

            $createdCount++;
            $this->line("  [case-file] {$def['title']} ({$articles->count()} articles)");
        }

        $this->info("Done. Built {$createdCount} Case Files.");

        return self::SUCCESS;
    }
}
