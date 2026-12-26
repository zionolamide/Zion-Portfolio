<?php
declare(strict_types=1);

/**
 * Zion Portfolio — media sync
 * Usage:
 *   php database/sync-assets.php              (placeholders + legacy import + hidden-draft scan)
 *   php database/sync-assets.php --scan-only  (only index loose files under assets/*)
 *   php database/sync-assets.php --force      (re-copy / re-generate curated files)
 *
 * - Generates tall placeholder preview SVGs for seeded live websites (replace later in /admin).
 * - Copies + compresses selected legacy photos/designs into assets/{pictures,graphics}.
 * - Copies every other legacy image into assets/{graphics,previews,va} with deterministic names.
 * - Scans assets/{pictures,graphics,va,previews} and inserts unindexed images as hidden drafts.
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("CLI only.\n");
}

@ini_set('memory_limit', '1024M');
@set_time_limit(0);

require_once dirname(__DIR__) . '/config/bootstrap.php';
require_once dirname(__DIR__) . '/config/media.php';

$pdo = db();
$args = $argv ?? [];
$scanOnly = in_array('--scan-only', $args, true);
$force = in_array('--force', $args, true);

ensure_asset_dirs();

/* --------------------------------------------------------------------------
 * Tall placeholder website previews (SVG — crisp, tiny, easy to replace)
 * ----------------------------------------------------------------------- */

function preview_svg(array $p): string
{
    $esc = static fn (string $value): string => htmlspecialchars($value, ENT_QUOTES | ENT_XML1, 'UTF-8');
    $accent = $p['accent'];
    $soft = $p['soft'];
    $warm = $p['warm'];
    $ink = '#111318';
    $muted = '#5A6070';
    $line = '#E6E7EF';

    $brand = $esc($p['brand']);
    $domain = $esc($p['domain']);
    $kicker = $esc($p['kicker']);
    $cta = $esc($p['cta']);
    $h1 = $esc($p['headline'][0]);
    $h2 = $esc($p['headline'][1]);

    $subLines = explode("\n", wordwrap($p['sub'], 46, "\n", true));
    $subSvg = '';
    foreach (array_slice($subLines, 0, 3) as $index => $lineText) {
        $y = 440 + ($index * 28);
        $subSvg .= '<text x="64" y="' . $y . '" font-size="19" fill="' . $muted . '">' . $esc($lineText) . '</text>';
    }

    $featureCards = '';
    $features = array_values($p['features']);
    foreach ($features as $index => $feature) {
        $x = 64 + ($index * 280);
        $iconX = $x + 36;
        $titleX = $x + 70;
        $barX = $x + 24;
        $barWide = $x + 214;
        $barNarrow = $x + 164;
        $featureCards .= <<<SVG
    <g>
      <rect x="{$x}" y="930" width="272" height="146" rx="20" fill="#FFFFFF" stroke="{$line}" filter="url(#softShadow)"/>
      <circle cx="{$iconX}" cy="966" r="20" fill="{$soft}"/>
      <circle cx="{$iconX}" cy="966" r="7" fill="{$accent}"/>
      <text x="{$titleX}" y="972" font-size="18" font-weight="700" fill="{$ink}">{$esc($feature)}</text>
      <rect x="{$barX}" y="1002" width="190" height="10" rx="5" fill="{$line}"/>
      <rect x="{$barX}" y="1024" width="140" height="10" rx="5" fill="{$line}"/>
    </g>
SVG;
    }

    $bulletSvg = '';
    $bullets = [
        'Responsive on every screen',
        'Clear, easy-to-follow journeys',
        'Fast, accessible and reliable',
    ];
    foreach ($bullets as $index => $bullet) {
        $y = 1240 + ($index * 46);
        $bulletSvg .= '<circle cx="500" cy="' . ($y - 5) . '" r="7" fill="' . $accent . '"/>'
            . '<text x="522" y="' . $y . '" font-size="18" fill="' . $ink . '">' . $esc($bullet) . '</text>';
    }

    $ctaWidth = max(120, 42 + (strlen($p['cta']) * 11));

    return <<<SVG
<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="960" height="1680" viewBox="0 0 960 1680" font-family="'Plus Jakarta Sans', 'Inter', Arial, sans-serif">
  <defs>
    <linearGradient id="heroGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="{$soft}"/>
      <stop offset="1" stop-color="#FFFFFF"/>
    </linearGradient>
    <linearGradient id="warmGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="{$warm}"/>
      <stop offset="1" stop-color="{$soft}"/>
    </linearGradient>
    <linearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="{$accent}"/>
      <stop offset="1" stop-color="{$warm}"/>
    </linearGradient>
    <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="10" stdDeviation="16" flood-color="#111318" flood-opacity="0.08"/>
    </filter>
  </defs>

  <rect width="960" height="1680" fill="#FFFFFF"/>

  <!-- top navigation -->
  <rect x="0" y="0" width="960" height="88" fill="#FFFFFF"/>
  <line x1="0" y1="88" x2="960" y2="88" stroke="{$line}"/>
  <circle cx="78" cy="44" r="18" fill="{$accent}"/>
  <text x="78" y="51" text-anchor="middle" font-size="18" font-weight="800" fill="#FFFFFF">Z</text>
  <text x="108" y="51" font-size="21" font-weight="800" fill="{$ink}">{$brand}</text>
  <text x="548" y="50" font-size="15" font-weight="600" fill="{$muted}">Home</text>
  <text x="612" y="50" font-size="15" font-weight="600" fill="{$muted}">Work</text>
  <text x="676" y="50" font-size="15" font-weight="600" fill="{$muted}">About</text>
  <rect x="770" y="24" width="128" height="40" rx="20" fill="{$ink}"/>
  <text x="834" y="49" text-anchor="middle" font-size="14" font-weight="700" fill="#FFFFFF">{$domain}</text>

  <!-- hero -->
  <rect x="0" y="89" width="960" height="760" fill="url(#heroGrad)"/>
  <circle cx="836" cy="252" r="190" fill="{$accent}" opacity="0.10"/>
  <circle cx="836" cy="252" r="120" fill="{$accent}" opacity="0.08" stroke="{$accent}" stroke-opacity="0.25" stroke-width="2"/>
  <rect x="64" y="150" width="228" height="38" rx="19" fill="#FFFFFF" stroke="{$line}"/>
  <circle cx="86" cy="169" r="5" fill="{$accent}"/>
  <text x="100" y="174" font-size="15" font-weight="700" fill="{$accent}">{$kicker}</text>
  <text x="64" y="288" font-size="62" font-weight="800" fill="{$ink}">{$h1}</text>
  <text x="64" y="360" font-size="62" font-weight="800" fill="{$ink}">{$h2}</text>
  {$subSvg}
  <rect x="64" y="520" width="190" height="56" rx="28" fill="{$accent}"/>
  <text x="159" y="555" text-anchor="middle" font-size="17" font-weight="700" fill="#FFFFFF">{$cta}</text>
  <rect x="270" y="520" width="164" height="56" rx="28" fill="#FFFFFF" stroke="{$line}"/>
  <text x="352" y="555" text-anchor="middle" font-size="17" font-weight="700" fill="{$ink}">Learn more</text>
  <text x="64" y="632" font-size="15" font-weight="600" fill="{$muted}">{$domain}</text>

  <!-- floating hero card -->
  <g transform="rotate(4 744 500)" filter="url(#softShadow)">
    <rect x="598" y="330" width="294" height="356" rx="26" fill="#FFFFFF" stroke="{$line}"/>
    <rect x="620" y="352" width="250" height="150" rx="18" fill="url(#warmGrad)"/>
    <circle cx="684" cy="414" r="28" fill="{$accent}" opacity="0.85"/>
    <rect x="620" y="522" width="150" height="14" rx="7" fill="{$ink}" opacity="0.85"/>
    <rect x="620" y="548" width="210" height="10" rx="5" fill="{$line}"/>
    <rect x="620" y="570" width="170" height="10" rx="5" fill="{$line}"/>
    <rect x="620" y="610" width="112" height="38" rx="19" fill="{$accent}"/>
    <rect x="744" y="610" width="126" height="38" rx="19" fill="{$soft}"/>
  </g>

  <!-- features -->
  <text x="64" y="904" font-size="30" font-weight="800" fill="{$ink}">What's inside</text>
  {$featureCards}

  <!-- showcase -->
  <rect x="64" y="1120" width="380" height="300" rx="24" fill="url(#warmGrad)"/>
  <circle cx="254" cy="1270" r="86" fill="{$accent}" opacity="0.85"/>
  <circle cx="254" cy="1270" r="112" fill="none" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="2"/>
  <rect x="100" y="1352" width="120" height="30" rx="15" fill="#FFFFFF" opacity="0.9"/>
  <text x="492" y="1178" font-size="34" font-weight="800" fill="{$ink}">Built to make things easier</text>
  <rect x="492" y="1200" width="300" height="10" rx="5" fill="{$line}"/>
  {$bulletSvg}
  <text x="492" y="1408" font-size="18" font-weight="700" fill="{$accent}">Visit the live project →</text>

  <!-- CTA strip -->
  <rect x="64" y="1470" width="832" height="112" rx="26" fill="{$ink}"/>
  <text x="104" y="1526" font-size="26" font-weight="800" fill="#FFFFFF">Ready to see it live?</text>
  <text x="104" y="1558" font-size="15" fill="#A9ADBB">{$domain}</text>
  <rect x="650" y="1498" width="{$ctaWidth}" height="56" rx="28" fill="{$accent}"/>
  <text x="650" y="1533" text-anchor="start" dx="24" font-size="17" font-weight="700" fill="#FFFFFF">{$cta}</text>

  <!-- footer -->
  <text x="64" y="1632" font-size="20" font-weight="800" fill="{$ink}">{$brand}</text>
  <text x="896" y="1632" text-anchor="end" font-size="14" fill="{$muted}">Responsive · Fast · Accessible</text>
</svg>
SVG;
}

$previewDefs = [
    'assets/previews/king-david-wed-esther.svg' => [
        'brand' => 'KD & Esther',
        'domain' => 'king-david-wed-esther.vercel.app',
        'kicker' => 'Wedding RSVP & Guest Management',
        'headline' => ['Our big day,', 'one RSVP away.'],
        'sub' => "A simple RSVP and guest-management experience for King David & Esther's celebration.",
        'accent' => '#6D4AFF',
        'soft' => '#EFEAFF',
        'warm' => '#F6D9C9',
        'features' => ['RSVP confirmation', 'Guest management', 'Live updates'],
        'cta' => 'RSVP now',
    ],
    'assets/previews/jobverify-ai.svg' => [
        'brand' => 'JobVerify AI',
        'domain' => 'github.com/zionolamide',
        'kicker' => 'React + Claude API',
        'headline' => ['Check before', 'you apply.'],
        'sub' => 'A job-verification web app built with React and the Claude API for AI-assisted research.',
        'accent' => '#2563EB',
        'soft' => '#E8F0FF',
        'warm' => '#D7F0F4',
        'features' => ['AI-assisted research', 'Claude API', 'React interface'],
        'cta' => 'View code',
    ],
    'assets/previews/brand-for-you.svg' => [
        'brand' => 'Brand For You',
        'domain' => 'brandforyou.in',
        'kicker' => 'Brand & digital solutions',
        'headline' => ['Brands that', 'work for you.'],
        'sub' => 'A conversion-focused website for Brand For You, serving clients across India.',
        'accent' => '#7C3AED',
        'soft' => '#F1E9FF',
        'warm' => '#FFE3D1',
        'features' => ['Service pages', 'Brand showcase', 'Clear enquiry flow'],
        'cta' => 'Explore',
    ],
    'assets/previews/schoozy-infotech.svg' => [
        'brand' => 'Schoozy Infotech',
        'domain' => 'schoozy.in',
        'kicker' => 'Education technology',
        'headline' => ['Learning,', 'simplified.'],
        'sub' => 'Corporate website for Schoozy Infotech — clear service pages and a mobile-first layout.',
        'accent' => '#0D9488',
        'soft' => '#E3F7F4',
        'warm' => '#FFF0CC',
        'features' => ['Programme pages', 'Mobile-first', 'Enquiry form'],
        'cta' => 'View site',
    ],
    'assets/previews/the-pant-project.svg' => [
        'brand' => 'The Pant Project',
        'domain' => 'pantproject.com',
        'kicker' => 'Made-to-measure trousers',
        'headline' => ['Trousers that', 'fit perfectly.'],
        'sub' => 'E-commerce storefront for a made-to-measure trousers brand, focused on smooth shopping.',
        'accent' => '#B45309',
        'soft' => '#FDF1E3',
        'warm' => '#F3E4D2',
        'features' => ['Product discovery', 'Size guidance', 'Smooth checkout'],
        'cta' => 'Shop now',
    ],
];

function optimize_image(string $source, string $destination, int $maxDim = 1600, int $quality = 82): array
{
    if (!is_file($source)) {
        return ['ok' => false, 'message' => 'source missing'];
    }
    $info = @getimagesize($source);
    if ($info === false) {
        return ['ok' => false, 'message' => 'unreadable image'];
    }
    $width = (int) $info[0];
    $height = (int) $info[1];
    if ($width < 1 || $height < 1) {
        return ['ok' => false, 'message' => 'invalid dimensions'];
    }
    if (($width * $height) > 45000000) {
        return ['ok' => false, 'message' => "too large ({$width}x{$height})"];
    }

    $type = $info[2];
    $sourceImage = match ($type) {
        IMAGETYPE_JPEG => @imagecreatefromjpeg($source),
        IMAGETYPE_PNG => @imagecreatefrompng($source),
        IMAGETYPE_WEBP => function_exists('imagecreatefromwebp') ? @imagecreatefromwebp($source) : false,
        default => false,
    };
    if (!$sourceImage) {
        return ['ok' => false, 'message' => 'could not decode'];
    }

    $scale = min(1.0, $maxDim / max($width, $height));
    $newWidth = max(1, (int) round($width * $scale));
    $newHeight = max(1, (int) round($height * $scale));

    $destinationImage = imagecreatetruecolor($newWidth, $newHeight);
    if (!$destinationImage) {
        imagedestroy($sourceImage);
        return ['ok' => false, 'message' => 'could not allocate image'];
    }

    $outExt = strtolower(pathinfo($destination, PATHINFO_EXTENSION));
    if ($outExt === 'jpg' || $outExt === 'jpeg') {
        $white = imagecolorallocate($destinationImage, 255, 255, 255);
        imagefill($destinationImage, 0, 0, $white);
        $outExt = 'jpg';
    } else {
        imagealphablending($destinationImage, false);
        imagesavealpha($destinationImage, true);
        $transparent = imagecolorallocatealpha($destinationImage, 0, 0, 0, 127);
        imagefill($destinationImage, 0, 0, $transparent);
        $outExt = 'png';
    }

    imagecopyresampled(
        $destinationImage,
        $sourceImage,
        0,
        0,
        0,
        0,
        $newWidth,
        $newHeight,
        $width,
        $height
    );

    $dir = dirname($destination);
    if (!is_dir($dir) && !@mkdir($dir, 0755, true) && !is_dir($dir)) {
        imagedestroy($destinationImage);
        imagedestroy($sourceImage);
        return ['ok' => false, 'message' => 'could not create folder'];
    }

    $saved = match ($outExt) {
        'jpg' => imagejpeg($destinationImage, $destination, $quality),
        'png' => imagepng($destinationImage, $destination, 7),
        'webp' => imagewebp($destinationImage, $destination, $quality),
        default => false,
    };

    imagedestroy($destinationImage);
    imagedestroy($sourceImage);

    if (!$saved || !is_file($destination)) {
        @unlink($destination);
        return ['ok' => false, 'message' => 'could not save'];
    }
    @chmod($destination, 0644);
    return ['ok' => true, 'message' => ''];
}

function slugify_local(string $text): string
{
    $text = strtolower($text);
    $text = preg_replace('/[^a-z0-9]+/', '-', $text) ?? '';
    $text = trim($text, '-');
    return $text === '' ? 'asset' : substr($text, 0, 60);
}

$generated = 0;
$copied = 0;
$skippedLarge = 0;
$errors = 0;

if (!$scanOnly) {
    /* 1. Placeholder previews for seeded live sites */
    foreach ($previewDefs as $relative => $data) {
        $full = APP_ROOT . '/' . $relative;
        if ($force || !is_file($full)) {
            if (!is_dir(dirname($full))) {
                @mkdir(dirname($full), 0755, true);
            }
            file_put_contents($full, preview_svg($data));
            $generated++;
        }
    }
    echo "Placeholder previews generated: {$generated}\n";

    /* 2. Curated legacy photos + selected design samples */
    $curated = [
        'pictures/Profile picture.png' => ['assets/pictures/timehin-zion-portrait.jpg', 1200],
        'pictures/ALW_2964.jpg' => ['assets/pictures/timehin-zion-standing.jpg', 1400],
        'pictures/ALW_2974.jpg' => ['assets/pictures/timehin-zion-seated.jpg', 1400],
        'pictures/ALW_2976.jpg' => ['assets/pictures/timehin-zion-about.jpg', 1400],
        'projects/Graphic design projects_/food menu.jpg' => ['assets/graphics/food-palace-menu.jpg', 1600],
        'projects/Graphic design projects_/d&g-front.jpg' => ['assets/graphics/dg-consult-logo.jpg', 1600],
        'projects/Graphic design projects_/my-Design/Design-06.jpg' => ['assets/graphics/keynest-realty-flyer.jpg', 1600],
        'projects/Projects_/Logo-Design/Blue and Black Modern Digital Technology Logo.jpg' => ['assets/graphics/techmorph-logo.jpg', 1200],
        'projects/Projects_/Logo-Design/Black and Gold Classy and Refined Luxury Spa Skincare Logo.jpg' => ['assets/graphics/luxeskin-logo.jpg', 1200],
        'projects/Projects_/Logo-Design/Red and Orange Modern Restaurant Logo.jpg' => ['assets/graphics/ingoude-kitchen-logo.jpg', 1200],
    ];

    foreach ($curated as $relativeSource => [$relativeDest, $maxDim]) {
        $source = APP_ROOT . '/' . $relativeSource;
        $destination = APP_ROOT . '/' . $relativeDest;
        if (!is_file($source)) {
            echo "  ! missing legacy source: {$relativeSource}\n";
            continue;
        }
        if (!$force && is_file($destination)) {
            continue;
        }
        $result = optimize_image($source, $destination, $maxDim, 84);
        if ($result['ok']) {
            $copied++;
        } else {
            echo "  ! could not import {$relativeSource}: {$result['message']}\n";
            $errors++;
        }
    }
    echo "Curated photos/designs imported: {$copied}\n";

    /* 3. Every other legacy image -> assets (hidden drafts later) */
    $manifestPath = APP_ROOT . '/database/media-manifest.json';
    $manifest = ['imported' => [], 'skipped' => []];
    if (is_file($manifestPath)) {
        $decoded = json_decode((string) file_get_contents($manifestPath), true);
        if (is_array($decoded)) {
            $manifest['imported'] = is_array($decoded['imported'] ?? null) ? $decoded['imported'] : [];
            $manifest['skipped'] = is_array($decoded['skipped'] ?? null) ? $decoded['skipped'] : [];
        }
    }

    $usedDestinations = array_flip(array_values($manifest['imported']));
    $legacyFiles = [];

    foreach (['pictures', 'projects'] as $legacyRoot) {
        $baseDir = APP_ROOT . '/' . $legacyRoot;
        if (!is_dir($baseDir)) {
            continue;
        }
        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($baseDir, FilesystemIterator::SKIP_DOTS)
        );
        foreach ($iterator as $fileInfo) {
            if (!$fileInfo->isFile()) {
                continue;
            }
            $absolute = str_replace('\\', '/', $fileInfo->getPathname());
            $applicationRoot = str_replace('\\', '/', APP_ROOT);
            $relative = ltrim(substr($absolute, strlen($applicationRoot)), '/');
            $ext = strtolower(pathinfo($relative, PATHINFO_EXTENSION));
            if (!in_array($ext, ['jpg', 'jpeg', 'png', 'webp'], true)) {
                continue;
            }
            $legacyFiles[] = $relative;
        }
    }
    sort($legacyFiles, SORT_NATURAL | SORT_FLAG_CASE);

    $curatedSources = array_fill_keys(array_keys($curated), true);
    $importedNow = 0;

    foreach ($legacyFiles as $relativeSource) {
        if (isset($curatedSources[$relativeSource])) {
            continue;
        }

        $alreadyImported = $manifest['imported'][$relativeSource] ?? null;
        if (is_string($alreadyImported) && is_file(APP_ROOT . '/' . $alreadyImported)) {
            continue;
        }
        if (isset($manifest['skipped'][$relativeSource]) && !$force) {
            $skippedLarge++;
            continue;
        }

        if (str_starts_with($relativeSource, 'pictures/')) {
            $folder = 'pictures';
        } elseif (str_contains($relativeSource, 'Graphic design projects_/') || str_contains($relativeSource, 'Logo-Design/')) {
            $folder = 'graphics';
        } elseif (str_contains($relativeSource, 'Virtual assistant works/')) {
            $folder = 'va';
        } else {
            $folder = 'previews';
        }

        $sourceExt = strtolower(pathinfo($relativeSource, PATHINFO_EXTENSION));
        $outExt = $sourceExt === 'png' ? 'png' : 'jpg';
        $baseSlug = slugify_local(pathinfo($relativeSource, PATHINFO_FILENAME));

        $relativeDest = $alreadyImported;
        if (!is_string($relativeDest)) {
            $relativeDest = "assets/{$folder}/{$baseSlug}.{$outExt}";
            $suffix = 2;
            while (isset($usedDestinations[$relativeDest]) || is_file(APP_ROOT . '/' . $relativeDest)) {
                $relativeDest = "assets/{$folder}/{$baseSlug}-{$suffix}.{$outExt}";
                $suffix++;
            }
        }

        $result = optimize_image(APP_ROOT . '/' . $relativeSource, APP_ROOT . '/' . $relativeDest, 1600, 82);
        if ($result['ok']) {
            $manifest['imported'][$relativeSource] = $relativeDest;
            $usedDestinations[$relativeDest] = true;
            $importedNow++;
            if ($importedNow % 15 === 0) {
                echo "  ... imported {$importedNow} legacy images\n";
                file_put_contents($manifestPath, json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
            }
        } else {
            $manifest['skipped'][$relativeSource] = $result['message'];
            $skippedLarge++;
            echo "  - skipped {$relativeSource}: {$result['message']}\n";
        }
    }

    file_put_contents($manifestPath, json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
    echo "Other legacy images imported: {$importedNow} (skipped too-large/unreadable: {$skippedLarge})\n";
}

/* 4. Index any loose image under assets/* as a hidden draft */
$scan = scan_assets_for_drafts($pdo);
echo "Asset scan — new hidden drafts: {$scan['inserted']}, already indexed/skipped: {$scan['skipped']}\n";

if ($errors > 0) {
    echo "Completed with {$errors} error(s).\n";
}
