<?php
declare(strict_types=1);

/**
 * Media gate — serves images from assets/{pictures,graphics,va,previews} only
 * when they belong to the public profile, a visible portfolio item, or the
 * signed-in admin (for previews of hidden drafts / fresh uploads).
 */

require_once __DIR__ . '/config/bootstrap.php';
require_once __DIR__ . '/config/media.php';

$requested = isset($_GET['f']) && is_string($_GET['f']) ? $_GET['f'] : '';
$requested = ltrim(str_replace('\\', '/', $requested), '/');

if ($requested === ''
    || !preg_match('~^assets/(pictures|graphics|va|previews)/[A-Za-z0-9][A-Za-z0-9._-]*\.(?:jpe?g|png|webp|gif|svg)$~i', $requested)
) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    exit('Not found');
}

$realFile = realpath(APP_ROOT . '/' . $requested);
$assetsRoot = realpath(APP_ROOT . '/assets');

if ($realFile === false || $assetsRoot === false
    || stripos($realFile, $assetsRoot . DIRECTORY_SEPARATOR) !== 0
    || !is_file($realFile)
) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    exit('Not found');
}

$allowed = false;
$isPublic = false;

try {
    $pdo = db();

    $profileStmt = $pdo->prepare('SELECT COUNT(*) FROM profile WHERE id = 1 AND (hero_image = ? OR about_image = ?)');
    $profileStmt->execute([$requested, $requested]);
    if ((int) $profileStmt->fetchColumn() > 0) {
        $allowed = true;
        $isPublic = true;
    }

    if (!$allowed) {
        $itemStmt = $pdo->prepare('SELECT is_visible FROM portfolio_items WHERE media_path = ? LIMIT 1');
        $itemStmt->execute([$requested]);
        $item = $itemStmt->fetch();
        if ($item !== false) {
            if ((int) $item['is_visible'] === 1) {
                $allowed = true;
                $isPublic = true;
            } elseif (is_admin_logged_in()) {
                $allowed = true;
            }
        }
    }

    if (!$allowed && is_admin_logged_in()) {
        $allowed = true;
    }
} catch (Throwable $exception) {
    error_log('Media gate failed: ' . $exception->getMessage());
    http_response_code(500);
    exit;
}

if (!$allowed) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    exit('Not found');
}

$mimeMap = [
    'jpg' => 'image/jpeg',
    'jpeg' => 'image/jpeg',
    'png' => 'image/png',
    'webp' => 'image/webp',
    'gif' => 'image/gif',
    'svg' => 'image/svg+xml',
];
$extension = strtolower(pathinfo($realFile, PATHINFO_EXTENSION));
$mime = $mimeMap[$extension] ?? 'application/octet-stream';
$size = (int) filesize($realFile);
$modified = (int) filemtime($realFile);
$etag = '"' . md5($requested . '|' . $modified . '|' . $size) . '"';
$lastModified = gmdate('D, d M Y H:i:s', $modified) . ' GMT';

header('Content-Type: ' . $mime);
header('X-Content-Type-Options: nosniff');
header('ETag: ' . $etag);
header('Last-Modified: ' . $lastModified);
header('Cache-Control: ' . ($isPublic ? 'public, max-age=86400' : 'private, no-store, max-age=0'));

if (isset($_SERVER['HTTP_IF_NONE_MATCH']) && trim((string) $_SERVER['HTTP_IF_NONE_MATCH']) === $etag) {
    http_response_code(304);
    exit;
}

header('Content-Length: ' . $size);

if (strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET')) !== 'HEAD') {
    readfile($realFile);
}
exit;
