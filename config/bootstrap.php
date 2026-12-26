<?php
declare(strict_types=1);

/**
 * Zion Portfolio — application bootstrap
 * Loads .env, starts a hardened session, sends security headers,
 * exposes PDO + small helper functions used by both the site and admin.
 */

define('APP_ROOT', dirname(__DIR__));

function load_env_file(string $path): array
{
    if (!is_file($path)) {
        return [];
    }
    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if ($lines === false) {
        return [];
    }
    $data = [];
    foreach ($lines as $line) {
        $line = trim($line);
        if ($line === '' || $line[0] === '#' || $line[0] === ';') {
            continue;
        }
        if (str_starts_with($line, 'export ')) {
            $line = trim(substr($line, 7));
        }
        $pos = strpos($line, '=');
        if ($pos === false) {
            continue;
        }
        $key = trim(substr($line, 0, $pos));
        $val = trim(substr($line, $pos + 1));
        if ($key === '') {
            continue;
        }
        if (strlen($val) >= 2) {
            $first = $val[0];
            $last = $val[strlen($val) - 1];
            if (($first === '"' && $last === '"') || ($first === "'" && $last === "'")) {
                $val = substr($val, 1, -1);
            }
        }
        $data[$key] = $val;
    }
    return $data;
}

$GLOBALS['APP_ENV_VARS'] = load_env_file(APP_ROOT . '/.env');

function env(string $key, mixed $default = null): mixed
{
    if (array_key_exists($key, $_ENV)) {
        return $_ENV[$key];
    }
    if (array_key_exists($key, $GLOBALS['APP_ENV_VARS'] ?? [])) {
        return $GLOBALS['APP_ENV_VARS'][$key];
    }
    $value = getenv($key);
    if ($value !== false) {
        return $value;
    }
    return $default;
}

define('APP_ENV', (string) env('APP_ENV', 'production'));
define('APP_DEBUG', filter_var(env('APP_DEBUG', false), FILTER_VALIDATE_BOOLEAN));
define('APP_TIMEZONE', (string) env('APP_TIMEZONE', 'Africa/Lagos'));

error_reporting(E_ALL);
ini_set('display_errors', APP_DEBUG ? '1' : '0');
ini_set('log_errors', '1');
date_default_timezone_set(APP_TIMEZONE);

function e(?string $value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function is_https(): bool
{
    if (!empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off') {
        return true;
    }
    if (!empty($_SERVER['SERVER_PORT']) && (int) $_SERVER['SERVER_PORT'] === 443) {
        return true;
    }
    if (!empty($_SERVER['HTTP_X_FORWARDED_PROTO']) && strtolower((string) $_SERVER['HTTP_X_FORWARDED_PROTO']) === 'https') {
        return true;
    }
    return false;
}

function base_path(): string
{
    static $base = null;
    if ($base !== null) {
        return $base;
    }

    $override = trim((string) env('APP_BASE_PATH', ''));
    if ($override !== '') {
        $base = '/' . trim(str_replace('\\', '/', $override), '/');
        return $base;
    }

    $base = '';
    if (PHP_SAPI !== 'cli' && !empty($_SERVER['DOCUMENT_ROOT'])) {
        $doc = realpath((string) $_SERVER['DOCUMENT_ROOT']);
        $root = realpath(APP_ROOT);
        if ($doc !== false && $root !== false) {
            $docNorm = rtrim(str_replace('\\', '/', $doc), '/');
            $rootNorm = rtrim(str_replace('\\', '/', $root), '/');
            if (stripos($rootNorm . '/', $docNorm . '/') === 0) {
                $rel = trim(substr($rootNorm, strlen($docNorm)), '/');
                $base = $rel === '' ? '' : '/' . $rel;
            }
        }
    }
    return $base;
}

function url(string $path = ''): string
{
    $base = base_path();
    $path = ltrim($path, '/');
    if ($path === '') {
        return $base === '' ? '/' : $base . '/';
    }
    return $base . '/' . $path;
}

function full_url(string $path = ''): string
{
    $appUrl = rtrim((string) env('APP_URL', ''), '/');
    if ($appUrl !== '') {
        $path = ltrim($path, '/');
        return $path === '' ? $appUrl . '/' : $appUrl . '/' . $path;
    }
    $scheme = is_https() ? 'https' : 'http';
    $host = (string) ($_SERVER['HTTP_HOST'] ?? 'localhost');
    return $scheme . '://' . $host . url($path);
}

function redirect(string $path): never
{
    header('Location: ' . url($path));
    exit;
}

function send_security_headers(): void
{
    if (headers_sent()) {
        return;
    }
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()');
    header('Cross-Origin-Opener-Policy: same-origin');
    header(
        "Content-Security-Policy: default-src 'self'; base-uri 'self'; form-action 'self'; "
        . "frame-ancestors 'none'; object-src 'none'; img-src 'self' data:; "
        . "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
        . "font-src https://fonts.gstatic.com; script-src 'self'; connect-src 'self'"
    );
    if (is_https() && APP_ENV === 'production') {
        header('Strict-Transport-Security: max-age=31536000; includeSubDomains');
    }
}

function start_secure_session(): void
{
    if (PHP_SAPI === 'cli' || session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $path = base_path();
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => $path === '' ? '/' : $path,
        'domain' => '',
        'secure' => is_https(),
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.gc_maxlifetime', '7200');
    session_name('zion_portfolio_session');
    session_start();
}

if (PHP_SAPI !== 'cli') {
    send_security_headers();
    start_secure_session();
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $host = (string) env('DB_HOST', '127.0.0.1');
    $port = (string) env('DB_PORT', '3306');
    $name = (string) env('DB_NAME', 'zion_portfolio');
    $user = (string) env('DB_USER', 'root');
    $pass = (string) env('DB_PASS', '');

    try {
        $pdo = new PDO(
            "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4",
            $user,
            $pass,
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
                PDO::ATTR_STRINGIFY_FETCHES => false,
            ]
        );
    } catch (PDOException $exception) {
        error_log('Database connection failed: ' . $exception->getMessage());
        if (PHP_SAPI === 'cli') {
            fwrite(STDERR, 'Database connection failed: ' . $exception->getMessage() . PHP_EOL);
            exit(1);
        }
        http_response_code(503);
        header('Content-Type: text/html; charset=utf-8');
        if (APP_DEBUG) {
            echo '<!doctype html><meta charset="utf-8"><title>Database error</title>'
                . '<h1>Database connection failed</h1><pre>' . e($exception->getMessage()) . '</pre>';
        } else {
            echo '<!doctype html><meta charset="utf-8"><title>Service unavailable</title>'
                . '<h1>Service temporarily unavailable</h1><p>Please try again shortly.</p>';
        }
        exit;
    }

    return $pdo;
}

/* --------------------------------------------------------------------------
 * Request helpers
 * ----------------------------------------------------------------------- */

function is_post(): bool
{
    return strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET')) === 'POST';
}

function post_str(string $key, string $default = ''): string
{
    $value = $_POST[$key] ?? $default;
    return is_string($value) ? trim($value) : $default;
}

function post_int(string $key, int $default = 0): int
{
    $value = $_POST[$key] ?? $default;
    return is_numeric($value) ? (int) $value : $default;
}

function client_ip(): string
{
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
    return filter_var($ip, FILTER_VALIDATE_IP) ? $ip : '0.0.0.0';
}

/* --------------------------------------------------------------------------
 * CSRF + flash messages
 * ----------------------------------------------------------------------- */

function csrf_token(): string
{
    if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function csrf_field(): string
{
    return '<input type="hidden" name="csrf_token" value="' . e(csrf_token()) . '">';
}

function verify_csrf(?string $token = null): bool
{
    if ($token === null) {
        $token = $_POST['csrf_token'] ?? '';
    }
    if (!is_string($token) || $token === '') {
        return false;
    }
    $expected = $_SESSION['csrf_token'] ?? '';
    return is_string($expected) && $expected !== '' && hash_equals($expected, $token);
}

function require_csrf(): void
{
    if (!verify_csrf()) {
        http_response_code(403);
        header('Content-Type: text/plain; charset=utf-8');
        exit('Invalid security token. Please go back, refresh the page and try again.');
    }
}

function flash(string $type, string $message): void
{
    $_SESSION['flash'][] = ['type' => $type, 'message' => $message];
}

function get_flashes(): array
{
    $items = $_SESSION['flash'] ?? [];
    unset($_SESSION['flash']);
    return is_array($items) ? $items : [];
}

/* --------------------------------------------------------------------------
 * Auth (single admin)
 * ----------------------------------------------------------------------- */

function find_admin(): ?array
{
    static $loaded = false;
    static $admin = null;
    if ($loaded) {
        return $admin;
    }
    $loaded = true;

    $id = $_SESSION['admin_id'] ?? null;
    if (!$id) {
        return null;
    }
    try {
        $stmt = db()->prepare('SELECT id, email, password_hash, last_login_at FROM admins WHERE id = ? LIMIT 1');
        $stmt->execute([(int) $id]);
        $row = $stmt->fetch();
        $admin = $row ?: null;
    } catch (Throwable $exception) {
        error_log('Admin lookup failed: ' . $exception->getMessage());
        $admin = null;
    }
    return $admin;
}

function is_admin_logged_in(): bool
{
    return find_admin() !== null;
}

function admin_login_session(array $admin): void
{
    session_regenerate_id(true);
    $_SESSION['admin_id'] = (int) $admin['id'];
    $_SESSION['admin_email'] = (string) $admin['email'];
    $_SESSION['last_activity'] = time();
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

function require_login(): void
{
    if (!find_admin()) {
        redirect('admin/login.php');
    }
    $last = (int) ($_SESSION['last_activity'] ?? 0);
    if ($last > 0 && time() - $last > 7200) {
        unset($_SESSION['admin_id'], $_SESSION['admin_email'], $_SESSION['last_activity']);
        session_regenerate_id(true);
        flash('info', 'Your session timed out. Please sign in again.');
        redirect('admin/login.php');
    }
    $_SESSION['last_activity'] = time();
}

/* --------------------------------------------------------------------------
 * URL + content helpers
 * ----------------------------------------------------------------------- */

function normalize_url(string $url): string
{
    $url = trim($url);
    if ($url === '') {
        return '';
    }
    if (!preg_match('~^[a-z][a-z0-9+.-]*://~i', $url)) {
        $url = 'https://' . ltrim($url, '/');
    }
    return $url;
}

function safe_url(?string $url): ?string
{
    $url = trim((string) $url);
    if ($url === '' || preg_match('/[\x00-\x1F\x7F\s]/', $url)) {
        return null;
    }
    $parts = parse_url($url);
    if (!$parts || empty($parts['scheme']) || empty($parts['host'])) {
        return null;
    }
    if (!in_array(strtolower((string) $parts['scheme']), ['http', 'https'], true)) {
        return null;
    }
    $host = rtrim(strtolower((string) $parts['host']), '.');
    if ($host === '') {
        return null;
    }
    $bareHost = trim($host, '[]');
    $isIp = filter_var($bareHost, FILTER_VALIDATE_IP) !== false;
    $isHostname = filter_var($host, FILTER_VALIDATE_DOMAIN, FILTER_FLAG_HOSTNAME) !== false;
    if (!$isIp && !$isHostname) {
        return null;
    }
    return $url;
}

function link_domain(string $url): string
{
    $host = parse_url($url, PHP_URL_HOST);
    if (!is_string($host) || $host === '') {
        return '';
    }
    return preg_replace('/^www\./i', '', strtolower($host)) ?: $host;
}

/**
 * @return array{name:string,slug:string}
 */
function link_platform(string $url): array
{
    $host = link_domain($url);
    if ($host === 'youtu.be' || str_contains($host, 'youtube.')) {
        return ['name' => 'YouTube', 'slug' => 'youtube'];
    }
    if (str_contains($host, 'facebook.')) {
        return ['name' => 'Facebook', 'slug' => 'facebook'];
    }
    if (str_contains($host, 'instagram.')) {
        return ['name' => 'Instagram', 'slug' => 'instagram'];
    }
    if ($host === 'x.com' || str_contains($host, 'twitter.')) {
        return ['name' => 'X (Twitter)', 'slug' => 'x'];
    }
    if (str_contains($host, 'linkedin.')) {
        return ['name' => 'LinkedIn', 'slug' => 'linkedin'];
    }
    return ['name' => 'Website', 'slug' => 'web'];
}

/**
 * @return array<string,string>
 */
function portfolio_categories(): array
{
    return [
        'web' => 'Website / Web app',
        'github' => 'GitHub / Code',
        'graphics' => 'Graphic design',
        'video_social' => 'Video & social media',
        'va' => 'Virtual assistance',
        'writing' => 'Writing',
    ];
}

function category_label(string $category): string
{
    $categories = portfolio_categories();
    return $categories[$category] ?? ucfirst($category);
}

/**
 * Maps a DB category to one of the public filter groups.
 */
function filter_group(string $category): string
{
    return match ($category) {
        'web', 'github' => 'web',
        'graphics' => 'graphics',
        'video_social' => 'video-social',
        'va', 'writing' => 'va-writing',
        default => 'web',
    };
}

/**
 * @return array<string,array{label:string,short:string}>
 */
function filter_definitions(): array
{
    return [
        'all' => ['label' => 'All work', 'short' => 'All'],
        'web' => ['label' => 'Web Development', 'short' => 'Web Development'],
        'graphics' => ['label' => 'Digital Design', 'short' => 'Digital Design'],
        'video-social' => ['label' => 'Video & Social', 'short' => 'Video & Social'],
        'va-writing' => ['label' => 'VA & Writing', 'short' => 'VA & Writing'],
    ];
}

/**
 * Split a newline-separated textarea into clean unique lines.
 *
 * @return array<int,string>
 */
function split_lines(string $text): array
{
    $parts = preg_split('/\r\n|\r|\n/', $text) ?: [];
    $clean = [];
    foreach ($parts as $part) {
        $part = trim($part);
        if ($part !== '') {
            $clean[] = $part;
        }
    }
    return array_values(array_unique($clean));
}

function render_paragraphs(string $text): string
{
    $text = trim($text);
    if ($text === '') {
        return '';
    }
    $paragraphs = preg_split('/\R\s*\R/u', $text) ?: [];
    $html = '';
    foreach ($paragraphs as $paragraph) {
        $paragraph = trim($paragraph);
        if ($paragraph === '') {
            continue;
        }
        $html .= '<p>' . nl2br(e($paragraph)) . '</p>';
    }
    return $html;
}

function format_datetime(?string $value): string
{
    if (!$value) {
        return '';
    }
    $time = strtotime($value);
    if ($time === false) {
        return $value;
    }
    return date('M j, Y · g:i A', $time);
}

function current_request_uri(): string
{
    return (string) ($_SERVER['REQUEST_URI'] ?? url(''));
}
