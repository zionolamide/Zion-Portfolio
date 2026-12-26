<?php
declare(strict_types=1);

if (!function_exists('admin_icon')) {
    function admin_icon(string $name): string
    {
        $icons = [
            'overview' => '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
            'content' => '<path d="M4 20h4l10.5-10.5-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
            'skills' => '<path d="m12 3 2.2 4.8L19.5 9l-3.8 3.8.9 5.5L12 15.6 7.4 18.3l.9-5.5L4.5 9l5.3-1.2L12 3Z"/>',
            'services' => '<rect x="3" y="7" width="18" height="13" rx="2.2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 12h18"/>',
            'experience' => '<circle cx="6" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><path d="M8 6h12M8 18h12M6 8v8"/>',
            'education' => '<path d="m2 9 10-5 10 5-10 5L2 9Z"/><path d="M6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5"/>',
            'portfolio' => '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
            'inquiries' => '<rect x="3" y="5" width="18" height="14" rx="2.2"/><path d="m3 7.5 9 6 9-6"/>',
            'account' => '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>',
        ];
        $inner = $icons[$name] ?? $icons['overview'];
        return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' . $inner . '</svg>';
    }
}

$admin = find_admin();
$unreadInquiries = 0;
try {
    $unreadInquiries = (int) db()->query('SELECT COUNT(*) FROM inquiries WHERE is_read = 0')->fetchColumn();
} catch (Throwable $exception) {
    $unreadInquiries = 0;
}

$adminNav = [
    ['file' => 'index.php', 'key' => 'overview', 'label' => 'Overview', 'icon' => 'overview'],
    ['file' => 'content.php', 'key' => 'content', 'label' => 'Hero, About & Contact', 'icon' => 'content'],
    ['file' => 'skills.php', 'key' => 'skills', 'label' => 'Skills', 'icon' => 'skills'],
    ['file' => 'services.php', 'key' => 'services', 'label' => 'Services', 'icon' => 'services'],
    ['file' => 'experience.php', 'key' => 'experience', 'label' => 'Experience', 'icon' => 'experience'],
    ['file' => 'education.php', 'key' => 'education', 'label' => 'Education', 'icon' => 'education'],
    ['file' => 'portfolio.php', 'key' => 'portfolio', 'label' => 'Portfolio', 'icon' => 'portfolio'],
    ['file' => 'inquiries.php', 'key' => 'inquiries', 'label' => 'Inquiries', 'icon' => 'inquiries', 'badge' => $unreadInquiries],
    ['file' => 'account.php', 'key' => 'account', 'label' => 'Account', 'icon' => 'account'],
];
$activeNav = $activeNav ?? 'overview';
$pageTitle = $pageTitle ?? 'Admin';
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <title><?= e($pageTitle) ?> · Zion Portfolio Admin</title>
    <link rel="icon" href="<?= e(url('assets/favicon.svg')) ?>" type="image/svg+xml">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="<?= e(url('assets/css/admin.css')) ?>">
</head>
<body class="admin-body">
<a class="skip-link" href="#admin-main">Skip to content</a>
<div class="admin-shell">
    <aside class="admin-sidebar" id="admin-sidebar" aria-label="Admin navigation">
        <a class="admin-brand" href="<?= e(url('admin/index.php')) ?>">
            <span class="admin-brand__mark">TZ</span>
            <span class="admin-brand__text">
                <strong>Zion</strong>
                <small>Portfolio CMS</small>
            </span>
        </a>

        <nav class="admin-nav" aria-label="Main">
            <?php foreach ($adminNav as $item): ?>
                <?php $isActive = $activeNav === $item['key']; ?>
                <a class="admin-nav__link<?= $isActive ? ' is-active' : '' ?>"
                   href="<?= e(url('admin/' . $item['file'])) ?>"
                   <?= $isActive ? 'aria-current="page"' : '' ?>>
                    <?= admin_icon($item['icon']) ?>
                    <span><?= e($item['label']) ?></span>
                    <?php if (!empty($item['badge'])): ?>
                        <em class="admin-nav__badge"><?= (int) $item['badge'] ?></em>
                    <?php endif; ?>
                </a>
            <?php endforeach; ?>
        </nav>

        <div class="admin-sidebar__footer">
            <a class="admin-view-site" href="<?= e(url('')) ?>" target="_blank" rel="noopener">View live site <span aria-hidden="true">↗</span></a>
            <form method="post" action="<?= e(url('admin/logout.php')) ?>">
                <?= csrf_field() ?>
                <button type="submit" class="admin-logout">Sign out</button>
            </form>
        </div>
    </aside>

    <button type="button" class="admin-sidebar-overlay" data-sidebar-close aria-label="Close navigation"></button>

    <div class="admin-content">
        <header class="admin-topbar">
            <button type="button" class="admin-menu-toggle" data-sidebar-toggle aria-controls="admin-sidebar" aria-expanded="false" aria-label="Open navigation">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
                    <path d="M4 7h16M4 12h16M4 17h16"/>
                </svg>
            </button>
            <div class="admin-topbar__title">
                <h1><?= e($pageTitle) ?></h1>
                <p>Signed in as <?= e((string) ($admin['email'] ?? 'admin')) ?></p>
            </div>
            <div class="admin-topbar__actions">
                <a class="btn btn--ghost btn--sm" href="<?= e(url('')) ?>" target="_blank" rel="noopener">View site ↗</a>
            </div>
        </header>

        <main class="admin-main" id="admin-main">
            <?php foreach (get_flashes() as $flash): ?>
                <?php $type = in_array($flash['type'] ?? '', ['success', 'error', 'info', 'warning'], true) ? $flash['type'] : 'info'; ?>
                <div class="alert alert--<?= e($type) ?>" role="status"><?= e((string) ($flash['message'] ?? '')) ?></div>
            <?php endforeach; ?>
