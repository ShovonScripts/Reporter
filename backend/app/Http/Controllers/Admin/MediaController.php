<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Media;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Intervention\Image\Drivers\Gd\Driver;
use Intervention\Image\ImageManager;

class MediaController extends Controller
{
    private ImageManager $imageManager;

    public function __construct()
    {
        $this->imageManager = new ImageManager(new Driver);
    }

    public function index(Request $request): JsonResponse
    {
        $query = Media::orderBy('created_at', 'desc');

        if ($request->filled('q')) {
            $query->where(function ($q) use ($request) {
                $q->where('path', 'like', "%{$request->q}%")
                    ->orWhere('alt_text', 'like', "%{$request->q}%")
                    ->orWhere('credit', 'like', "%{$request->q}%");
            });
        }

        $perPage = min($request->integer('per_page', 30), 100);
        $media = $query->paginate($perPage);

        return response()->json($media);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'file' => 'required|file|max:10240|mimes:jpg,jpeg,png,gif,webp,avif,svg,pdf',
            'alt_text' => 'nullable|string|max:500',
            'credit' => 'nullable|string|max:255',
            'caption' => 'nullable|string',
            'rights_confirmed' => 'boolean',
            'rights_note' => 'nullable|string',
        ]);

        $file = $request->file('file');
        $extension = strtolower($file->getClientOriginalExtension());
        $mime = $file->getMimeType() ?: 'application/octet-stream';

        // Generate secure filename
        $filename = Str::random(32).'.'.$extension;
        $path = 'uploads/'.date('Y/m').'/'.$filename;

        // Store original file
        Storage::disk('public')->put($path, file_get_contents($file->getRealPath()));

        $width = null;
        $height = null;

        if (str_starts_with($mime, 'image/') && $extension !== 'svg') {
            [$width, $height] = $this->processImageVariants($path, $extension);
        }

        $media = Media::create([
            'path' => $path,
            'mime' => $mime,
            'width' => $width,
            'height' => $height,
            'alt_text' => $request->alt_text,
            'credit' => $request->credit,
            'caption' => $request->caption,
            'rights_confirmed' => $request->boolean('rights_confirmed', false),
            'rights_note' => $request->rights_note,
        ]);

        return response()->json($media, 201);
    }

    public function show(int $id): JsonResponse
    {
        $media = Media::findOrFail($id);

        return response()->json($media);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $media = Media::findOrFail($id);

        $request->validate([
            'alt_text' => 'nullable|string|max:500',
            'credit' => 'nullable|string|max:255',
            'caption' => 'nullable|string',
            'rights_confirmed' => 'boolean',
            'rights_note' => 'nullable|string',
        ]);

        $media->update($request->only(['alt_text', 'credit', 'caption', 'rights_confirmed', 'rights_note']));

        return response()->json($media);
    }

    public function resize(Request $request, int $id): JsonResponse
    {
        $media = Media::findOrFail($id);
        $extension = strtolower(pathinfo($media->path, PATHINFO_EXTENSION));

        if (! $media->isImage() || $extension === 'svg') {
            return response()->json([
                'message' => 'Only raster images (JPG, PNG, WebP, GIF, AVIF) can be resized.',
            ], 422);
        }

        $validated = $request->validate([
            'width' => 'nullable|integer|min:32|max:4000|required_without:height',
            'height' => 'nullable|integer|min:32|max:4000|required_without:width',
            'mode' => ['nullable', Rule::in(['fit', 'cover', 'stretch'])],
        ]);

        $sourcePath = Storage::disk('public')->path($media->path);
        if (! file_exists($sourcePath)) {
            return response()->json(['message' => 'Source image file not found on disk.'], 404);
        }

        $mode = $validated['mode'] ?? 'fit';
        $targetWidth = $validated['width'] ?? null;
        $targetHeight = $validated['height'] ?? null;

        $image = $this->imageManager->read($sourcePath);

        if ($mode === 'cover' && $targetWidth && $targetHeight) {
            $image->cover($targetWidth, $targetHeight);
        } elseif ($mode === 'stretch' && $targetWidth && $targetHeight) {
            $image->resize($targetWidth, $targetHeight);
        } else {
            $image->scale(width: $targetWidth, height: $targetHeight);
        }

        // Remove old responsive variants before regenerating
        $this->deleteDerivedVariants($media->path);

        // Save resized image back to original path
        $image->save($sourcePath);

        [$newWidth, $newHeight] = $this->processImageVariants($media->path, $extension);

        $media->update([
            'width' => $newWidth ?? $image->width(),
            'height' => $newHeight ?? $image->height(),
        ]);

        return response()->json($media->fresh());
    }

    public function destroy(int $id): JsonResponse
    {
        $media = Media::findOrFail($id);

        $this->deleteDerivedVariants($media->path);
        Storage::disk('public')->delete($media->path);

        $media->delete();

        return response()->json(['message' => 'Media deleted.']);
    }

    public function confirmRights(Request $request, int $id): JsonResponse
    {
        $media = Media::findOrFail($id);

        $request->validate([
            'rights_confirmed' => 'required|boolean',
            'rights_note' => 'nullable|string',
        ]);

        $media->update([
            'rights_confirmed' => $request->rights_confirmed,
            'rights_note' => $request->rights_note,
        ]);

        return response()->json($media);
    }

    /**
     * Generate WebP, AVIF, and responsive WebP variants for an image.
     *
     * @return array{0: int|null, 1: int|null}
     */
    private function processImageVariants(string $path, string $extension): array
    {
        $width = null;
        $height = null;

        try {
            $sourcePath = Storage::disk('public')->path($path);
            $image = $this->imageManager->read($sourcePath);

            $width = $image->width();
            $height = $image->height();

            // Generate WebP variant
            try {
                $webpPath = Str::replaceLast('.'.$extension, '.webp', $path);
                Storage::disk('public')->put($webpPath, (string) $image->toWebp(85));
            } catch (\Throwable $e) {
                \Log::warning('WebP generation failed', ['path' => $path, 'error' => $e->getMessage()]);
            }

            // Generate AVIF variant (not supported by every GD build)
            try {
                $avifPath = Str::replaceLast('.'.$extension, '.avif', $path);
                Storage::disk('public')->put($avifPath, (string) $image->toAvif(75));
            } catch (\Throwable $e) {
                \Log::warning('AVIF generation failed', ['path' => $path, 'error' => $e->getMessage()]);
            }

            // Generate responsive WebP sizes from a fresh copy of the source
            foreach ([400, 800, 1200, 1600] as $size) {
                if ($width > $size) {
                    try {
                        $resizedPath = Str::replaceLast('.'.$extension, "-{$size}w.webp", $path);
                        $resized = $this->imageManager->read($sourcePath)->scaleDown($size);
                        Storage::disk('public')->put($resizedPath, (string) $resized->toWebp(85));
                    } catch (\Throwable $e) {
                        \Log::warning('Responsive image generation failed', [
                            'path' => $path,
                            'size' => $size,
                            'error' => $e->getMessage(),
                        ]);
                    }
                }
            }
        } catch (\Throwable $e) {
            \Log::warning('Image processing failed', ['path' => $path, 'error' => $e->getMessage()]);
        }

        return [$width, $height];
    }

    private function deleteDerivedVariants(string $basePath): void
    {
        $extension = pathinfo($basePath, PATHINFO_EXTENSION);
        $baseWithoutExt = Str::replaceLast('.'.$extension, '', $basePath);

        $filesToDelete = [
            $baseWithoutExt.'.webp',
            $baseWithoutExt.'.avif',
        ];

        foreach ([400, 800, 1200, 1600] as $size) {
            $filesToDelete[] = $baseWithoutExt."-{$size}w.{$extension}";
            $filesToDelete[] = $baseWithoutExt."-{$size}w.webp";
        }

        foreach ($filesToDelete as $filePath) {
            Storage::disk('public')->delete($filePath);
        }
    }
}
