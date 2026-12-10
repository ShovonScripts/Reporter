<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Photograph extends Model
{
    protected $fillable = [
        'media_id',
        'title',
        'caption',
        'location',
        'taken_at',
        'is_published',
        'position',
    ];

    protected $casts = [
        'taken_at' => 'date',
        'is_published' => 'boolean',
        'position' => 'integer',
    ];

    public function media(): BelongsTo
    {
        return $this->belongsTo(Media::class);
    }

    public function scopePublished($query)
    {
        return $query->where('is_published', true);
    }
}
