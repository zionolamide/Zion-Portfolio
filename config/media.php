<?php
declare(strict_types=1);

/**
 * Media helpers: safe public URLs, validated image uploads with compression,
 * and the asset scanner that turns loose files into hidden drafts.
 */

const MEDIA_FOLDERS = ['pictures', 'graphics', 'va', 'previews'];

function media_url(?string $relativePath): ?string
{
    $path = trim((string) $relativePath);
    if ($path === '') {
        return null;
    }
    if (!preg_match('~^assets/(pictures|graphics|va|previews)/[A-Za-z0-9][A-Za-z0-9._-]*\.(?:jpe?g|png|webp|gif|svg)$~i', $path)) {
        return null;
    }
    if (!is_file(APP_ROOT . '/' . $path)) {
        return null;
    }
    return url('media.php?f=' . rawurlencode($path));
}

function ensure_asset_dirs(): void
{
    foreach (MEDIA_FOLDERS as $folder) {
        $dir = APP_ROOT . '/assets/' . $folder;
        if (!is_dir($dir)) {
            @mkdir($dir, 0755, true);
        }
    }
}

/**
 * Validate, resize and re-encode an uploaded image into assets/<folder>/.
 * Returns the relative path (e.g. assets/graphics/foo-abcd1234.jpg) or null
 * when no file was supplied. $error is populated on failure.
 */
function upload_image(array $file, string $folder, ?string &$error = null, ?int $maxMb = null): ?string
{
    $error = null;

    if (!in_array($folder, MEDIA_FOLDERS, true)) {
        $error = 'Invalid upload folder.';
        return null;
    }

    $err = $file['error'] ?? UPLOAD_ERR_NO_FILE;
    if ($err === UPLOAD_ERR_NO_FILE) {
        return null;
    }
    if ($err !== UPLOAD_ERR_OK) {
        $messages = [
            UPLOAD_ERR_INI_SIZE => 'The image is larger than the server upload limit.',
            UPLOAD_ERR_FORM_SIZE => 'The image is too large.',
            UPLOAD_ERR_PARTIAL => 'The upload was interrupted. Please try again.',
            UPLOAD_ERR_NO_TMP_DIR => 'The server upload temp folder is missing.',
            UPLOAD_ERR_CANT_WRITE => 'The server could not save the upload.',
            UPLOAD_ERR_EXTENSION => 'The upload was blocked by a server extension.',
        ];
        $error = $messages[$err] ?? 'Upload failed. Please try again.';
        return null;
    }

    $tmp = (string) ($file['tmp_name'] ?? '');
    if ($tmp === '' || !is_uploaded_file($tmp)) {
        $error = 'Invalid upload.';
        return null;
    }

    $maxMb = $maxMb ?? max(1, (int) env('MAX_UPLOAD_MB', 8));
    $maxBytes = $maxMb * 1024 * 1024;
    $size = (int) ($file['size'] ?? 0);
    if ($size <= 0 || $size > $maxBytes) {
        $error = 'Image must be smaller than ' . $maxMb . ' MB.';
        return null;
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $mime = (string) $finfo->file($tmp);
    $mimeMap = [
        'image/jpeg' => 'jpg',
        'image/pjpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];
    if (!isset($mimeMap[$mime])) {
        $error = 'Only JPG, PNG and WebP images are allowed.';
        return null;
    }
    $outExt = $mimeMap[$mime];

    $originalExt = strtolower(pathinfo((string) ($file['name'] ?? ''), PATHINFO_EXTENSION));
    $extFamilies = [
        'jpg' => ['jpg', 'jpeg'],
        'png' => ['png'],
        'webp' => ['webp'],
    ];
    if (!in_array($originalExt, $extFamilies[$outExt], true)) {
        $error = 'The file extension does not match the image type.';
        return null;
    }

    $info = @getimagesize($tmp);
    if ($info === false) {
        $error = 'The uploaded file is not a valid image.';
        return null;
    }
    $typeMap = [
        IMAGETYPE_JPEG => 'jpg',
        IMAGETYPE_PNG => 'png',
        IMAGETYPE_WEBP => 'webp',
    ];
    if (!isset($typeMap[$info[2]]) || $typeMap[$info[2]] !== $outExt) {
        $error = 'Image type mismatch.';
        return null;
    }

    $width = (int) $info[0];
    $height = (int) $info[1];
    if ($width < 1 || $height < 1 || max($width, $height) > 12000 || ($width * $height) > 60000000) {
        $error = 'Image dimensions are too large. Please resize it and try again.';
        return null;
    }

    if ($outExt === 'webp' && !function_exists('imagecreatefromwebp')) {
        $error = 'WebP support is not available on this server. Please upload a JPG or PNG.';
        return null;
    }

    $source = match ($outExt) {
        'jpg' => @imagecreatefromjpeg($tmp),
        'png' => @imagecreatefrompng($tmp),
        'webp' => @imagecreatefromwebp($tmp),
    };
    if (!$source) {
        $error = 'Could not read the image. Please try another file.';
        return null;
    }

    $maxDim = 1920;
    $scale = min(1.0, $maxDim / max($width, $height));
    $newWidth = max(1, (int) round($width * $scale));
    $newHeight = max(1, (int) round($height * $scale));

    $destImage = imagecreatetruecolor($newWidth, $newHeight);
    if (!$destImage) {
        imagedestroy($source);
        $error = 'Could not process the image.';
        return null;
    }

    if ($outExt === 'jpg') {
        $white = imagecolorallocate($destImage, 255, 255, 255);
        imagefill($destImage, 0, 0, $white);
    } else {
        imagealphablending($destImage, false);
        imagesavealpha($destImage, true);
        $transparent = imagecolorallocatealpha($destImage, 0, 0, 0, 127);
        imagefill($destImage, 0, 0, $transparent);
    }

    imagecopyresampled(
        $destImage,
        $source,
        0,
        0,
        0,
        0,
        $newWidth,
        $newHeight,
        $width,
        $height
    );

    $dir = APP_ROOT . '/assets/' . $folder;
    if (!is_dir($dir) && !@mkdir($dir, 0755, true) && !is_dir($dir)) {
        imagedestroy($destImage);
        imagedestroy($source);
        $error = 'Could not create the upload folder.';
        return null;
    }

    $baseName = pathinfo((string) ($file['name'] ?? 'image'), PATHINFO_FILENAME);
    $baseName = strtolower((string) preg_replace('/[^A-Za-z0-9]+/', '-', $baseName));
    $baseName = trim(substr($baseName, 0, 48), '-');
    if ($baseName === '') {
        $baseName = 'image';
    }

    $filename = $baseName . '-' . bin2hex(random_bytes(4)) . '.' . $outExt;
    $destination = $dir . '/' . $filename;

    $saved = match ($outExt) {
        'jpg' => imagejpeg($destImage, $destination, 82),
        'png' => imagepng($destImage, $destination, 7),
        'webp' => imagewebp($destImage, $destination, 82),
    };

    imagedestroy($destImage);
    imagedestroy($source);

    if (!$saved || !is_file($destination)) {
        @unlink($destination);
        $error = 'Could not save the image.';
        return null;
    }

    @chmod($destination, 0644);
    return 'assets/' . $folder . '/' . $filename;
}

function humanize_asset_name(string $filename, string $fallbackLabel): string
{
    $base = pathinfo($filename, PATHINFO_FILENAME);
    $cleaned = preg_replace('/[_-]?[a-f0-9]{10,}/i', '', $base) ?? $base;
    $cleaned = trim((string) preg_replace('/[\s_-]+/', ' ', $cleaned));
    if ($cleaned === '' || preg_match('/^[\d\s]+$/', $cleaned)) {
        $cleaned = $fallbackLabel . ' ' . $base;
    }
    $cleaned = ucwords(strtolower($cleaned));
    return mb_substr($cleaned, 0, 170);
}

/**
 * Scan assets/{pictures,graphics,va,previews} and insert any image that is
 * not yet in the database as a hidden draft (is_visible = 0).
 *
 * @return array{inserted:int,skipped:int}
 */
function scan_assets_for_drafts(PDO $pdo): array
{
    ensure_asset_dirs();

    $map = [
        'pictures' => ['category' => 'graphics', 'label' => 'Photo'],
        'graphics' => ['category' => 'graphics', 'label' => 'Graphic'],
        'va' => ['category' => 'va', 'label' => 'VA work'],
        'previews' => ['category' => 'web', 'label' => 'Preview'],
    ];
    $allowedExt = ['jpg', 'jpeg', 'png', 'webp', 'gif'];

    $profileRow = $pdo->query('SELECT hero_image, about_image FROM profile WHERE id = 1')->fetch() ?: [];
    $skipPaths = [];
    foreach (['hero_image', 'about_image'] as $key) {
        $path = trim((string) ($profileRow[$key] ?? ''));
        if ($path !== '') {
            $skipPaths[$path] = true;
        }
    }

    $existing = [];
    $rows = $pdo->query('SELECT media_path FROM portfolio_items WHERE media_path IS NOT NULL AND media_path <> ""')->fetchAll(PDO::FETCH_COLUMN);
    foreach ($rows as $path) {
        $existing[(string) $path] = true;
    }

    $insert = $pdo->prepare(
        'INSERT INTO portfolio_items
            (seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order)
         VALUES
            (NULL, :title, :category, :description, NULL, :media_path, :tags, 0, 0, 0, :sort_order)'
    );

    $inserted = 0;
    $skipped = 0;

    foreach ($map as $folder => $meta) {
        $dir = APP_ROOT . '/assets/' . $folder;
        if (!is_dir($dir)) {
            continue;
        }
        $entries = scandir($dir);
        if ($entries === false) {
            continue;
        }
        sort($entries, SORT_NATURAL | SORT_FLAG_CASE);

        foreach ($entries as $entry) {
            if ($entry === '' || $entry[0] === '.') {
                continue;
            }
            $full = $dir . '/' . $entry;
            if (!is_file($full)) {
                continue;
            }
            $ext = strtolower(pathinfo($entry, PATHINFO_EXTENSION));
            if (!in_array($ext, $allowedExt, true)) {
                continue;
            }
            $relative = 'assets/' . $folder . '/' . $entry;

            if (isset($existing[$relative]) || isset($skipPaths[$relative])) {
                $skipped++;
                continue;
            }

            $insert->execute([
                ':title' => humanize_asset_name($entry, $meta['label']),
                ':category' => $meta['category'],
                ':description' => 'Auto-indexed from ' . $relative . ' — hidden draft until published.',
                ':media_path' => $relative,
                ':tags' => $folder . ', draft',
                ':sort_order' => 1000 + $inserted,
            ]);

            $existing[$relative] = true;
            $inserted++;
        }
    }

    return ['inserted' => $inserted, 'skipped' => $skipped];
}
