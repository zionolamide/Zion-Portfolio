<?php
declare(strict_types=1);

$pageTitle = 'Overview';
$activeNav = 'overview';
require __DIR__ . '/_auth.php';

$pdo = db();

if (is_post()) {
    require_csrf();
    if (post_str('action') === 'scan_assets') {
        $scan = scan_assets_for_drafts($pdo);
        flash('success', "Asset scan finished — {$scan['inserted']} new hidden draft(s), {$scan['skipped']} already indexed.");
        redirect('admin/index.php');
    }
}

$stats = [
    'visible' => (int) $pdo->query('SELECT COUNT(*) FROM portfolio_items WHERE is_visible = 1')->fetchColumn(),
    'hidden' => (int) $pdo->query('SELECT COUNT(*) FROM portfolio_items WHERE is_visible = 0')->fetchColumn(),
    'flagged' => (int) $pdo->query('SELECT COUNT(*) FROM portfolio_items WHERE needs_url = 1')->fetchColumn(),
    'unread' => (int) $pdo->query('SELECT COUNT(*) FROM inquiries WHERE is_read = 0')->fetchColumn(),
    'inquiries' => (int) $pdo->query('SELECT COUNT(*) FROM inquiries')->fetchColumn(),
    'services' => (int) $pdo->query('SELECT COUNT(*) FROM services WHERE is_visible = 1')->fetchColumn(),
];
$placeholderPreviews = count(glob(APP_ROOT . '/assets/previews/*.svg') ?: []);

$flaggedItems = $pdo->query(
    'SELECT id, title, category, url, is_visible FROM portfolio_items WHERE needs_url = 1 ORDER BY sort_order ASC, id ASC'
)->fetchAll();

$recentInquiries = $pdo->query(
    'SELECT id, name, email, message, is_read, created_at FROM inquiries ORDER BY created_at DESC, id DESC LIMIT 5'
)->fetchAll();

require __DIR__ . '/_header.php';
?>

<section class="stat-grid" aria-label="At a glance">
    <a class="stat-card" href="<?= e(url('admin/portfolio.php?visibility=visible')) ?>">
        <span class="stat-card__label">Visible portfolio items</span>
        <strong class="stat-card__value"><?= (int) $stats['visible'] ?></strong>
        <span class="stat-card__hint">Live on the public site</span>
    </a>
    <a class="stat-card" href="<?= e(url('admin/portfolio.php?visibility=hidden')) ?>">
        <span class="stat-card__label">Hidden drafts</span>
        <strong class="stat-card__value"><?= (int) $stats['hidden'] ?></strong>
        <span class="stat-card__hint">Review, then toggle visibility</span>
    </a>
    <a class="stat-card<?= $stats['flagged'] > 0 ? ' stat-card--warning' : '' ?>" href="<?= e(url('admin/portfolio.php?flag=needs_url')) ?>">
        <span class="stat-card__label">Needs direct URL</span>
        <strong class="stat-card__value"><?= (int) $stats['flagged'] ?></strong>
        <span class="stat-card__hint">Flagged links to replace</span>
    </a>
    <a class="stat-card<?= $stats['unread'] > 0 ? ' stat-card--accent' : '' ?>" href="<?= e(url('admin/inquiries.php')) ?>">
        <span class="stat-card__label">Unread inquiries</span>
        <strong class="stat-card__value"><?= (int) $stats['unread'] ?></strong>
        <span class="stat-card__hint"><?= (int) $stats['inquiries'] ?> total received</span>
    </a>
</section>

<div class="dash-grid">
    <section class="panel">
        <div class="panel__head">
            <div>
                <h2>Needs attention</h2>
                <p class="panel__sub">Links flagged “Needs direct URL” stay visible here until you replace or clear them.</p>
            </div>
            <span class="badge <?= $stats['flagged'] > 0 ? 'badge--warning' : 'badge--neutral' ?>"><?= (int) $stats['flagged'] ?> flagged</span>
        </div>

        <?php if (!$flaggedItems): ?>
            <p class="empty-note">Nothing is flagged right now. Every portfolio link points to a direct destination.</p>
        <?php else: ?>
            <ul class="flag-list">
                <?php foreach ($flaggedItems as $item): ?>
                    <li class="flag-item">
                        <div class="flag-item__body">
                            <strong><?= e($item['title']) ?></strong>
                            <span class="flag-item__meta">
                                <span class="badge badge--neutral"><?= e(category_label((string) $item['category'])) ?></span>
                                <code><?= e(link_domain((string) $item['url']) ?: 'No URL') ?></code>
                                <?php if ((int) $item['is_visible'] === 0): ?>
                                    <span class="badge badge--muted">Hidden</span>
                                <?php endif; ?>
                            </span>
                        </div>
                        <a class="btn btn--ghost btn--sm" href="<?= e(url('admin/portfolio.php?edit=' . (int) $item['id'])) ?>">Edit item</a>
                    </li>
                <?php endforeach; ?>
            </ul>
            <p class="hint">The <code>shorturl.at</code> entries are legacy backup links — replace them with the channel's direct URL (or delete the draft) and untick “Needs direct URL”.</p>
        <?php endif; ?>
    </section>

    <section class="panel">
        <div class="panel__head">
            <div>
                <h2>Quick actions</h2>
                <p class="panel__sub">Everything you publish is controlled from here.</p>
            </div>
        </div>
        <div class="quick-actions">
            <a class="quick-link" href="<?= e(url('admin/portfolio.php?new=1')) ?>">
                <span class="quick-link__title">+ Add portfolio item</span>
                <span class="quick-link__desc">Website, graphic, video, writing or VA work</span>
            </a>
            <a class="quick-link" href="<?= e(url('admin/content.php')) ?>">
                <span class="quick-link__title">Edit hero, about &amp; contact</span>
                <span class="quick-link__desc">Profile copy, links, images and details</span>
            </a>
            <a class="quick-link" href="<?= e(url('admin/inquiries.php')) ?>">
                <span class="quick-link__title">Read contact inquiries</span>
                <span class="quick-link__desc"><?= (int) $stats['unread'] ?> unread · <?= (int) $stats['inquiries'] ?> total</span>
            </a>
            <form method="post" action="<?= e(url('admin/index.php')) ?>" class="quick-action-form">
                <?= csrf_field() ?>
                <button type="submit" name="action" value="scan_assets" class="quick-link quick-link--button">
                    <span class="quick-link__title">Scan assets for drafts</span>
                    <span class="quick-link__desc">Index new files in assets/ as hidden drafts</span>
                </button>
            </form>
        </div>
        <p class="hint">Placeholder preview images in use: <strong><?= (int) $placeholderPreviews ?></strong>. Swap them for real screenshots from the portfolio editor.</p>
    </section>
</div>

<section class="panel">
    <div class="panel__head">
        <div>
            <h2>Recent inquiries</h2>
            <p class="panel__sub">Newest messages from the contact form.</p>
        </div>
        <a class="panel__link" href="<?= e(url('admin/inquiries.php')) ?>">View all →</a>
    </div>

    <?php if (!$recentInquiries): ?>
        <p class="empty-note">No inquiries yet. When someone sends the contact form, it will appear here and in Inquiries.</p>
    <?php else: ?>
        <div class="table-wrap">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>From</th>
                        <th>Message</th>
                        <th>Received</th>
                        <th>Status</th>
                        <th><span class="sr-only">Actions</span></th>
                    </tr>
                </thead>
                <tbody>
                <?php foreach ($recentInquiries as $inquiry): ?>
                    <tr>
                        <td>
                            <strong><?= e($inquiry['name']) ?></strong><br>
                            <a href="mailto:<?= e($inquiry['email']) ?>"><?= e($inquiry['email']) ?></a>
                        </td>
                        <td class="cell-message"><?= e(mb_strimwidth((string) $inquiry['message'], 0, 120, '…')) ?></td>
                        <td class="cell-nowrap"><?= e(format_datetime((string) $inquiry['created_at'])) ?></td>
                        <td>
                            <span class="badge <?= (int) $inquiry['is_read'] === 1 ? 'badge--neutral' : 'badge--accent' ?>">
                                <?= (int) $inquiry['is_read'] === 1 ? 'Read' : 'New' ?>
                            </span>
                        </td>
                        <td><a class="btn btn--ghost btn--sm" href="<?= e(url('admin/inquiries.php?focus=' . (int) $inquiry['id'])) ?>">Open</a></td>
                    </tr>
                <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    <?php endif; ?>
</section>

<?php require __DIR__ . '/_footer.php'; ?>
