<?php
declare(strict_types=1);

$pageTitle = 'Inquiries';
$activeNav = 'inquiries';
require __DIR__ . '/_auth.php';

$pdo = db();

function inquiries_return_target(): string
{
    $candidate = post_str('return_to');
    $base = url('admin/inquiries.php');
    if ($candidate !== '' && str_starts_with($candidate, $base) && !preg_match('/[\r\n]/', $candidate)) {
        return $candidate;
    }
    return $base;
}

if (is_post()) {
    require_csrf();
    $action = post_str('action');
    $id = post_int('id');

    if ($action === 'mark_all_read') {
        $pdo->exec('UPDATE inquiries SET is_read = 1 WHERE is_read = 0');
        flash('success', 'All inquiries marked as read.');
    } elseif ($action === 'mark_read' && $id > 0) {
        $pdo->prepare('UPDATE inquiries SET is_read = 1 WHERE id = ?')->execute([$id]);
        flash('success', 'Inquiry marked as read.');
    } elseif ($action === 'mark_unread' && $id > 0) {
        $pdo->prepare('UPDATE inquiries SET is_read = 0 WHERE id = ?')->execute([$id]);
        flash('success', 'Inquiry marked as unread.');
    } elseif ($action === 'delete' && $id > 0) {
        $pdo->prepare('DELETE FROM inquiries WHERE id = ?')->execute([$id]);
        flash('success', 'Inquiry deleted.');
    }

    header('Location: ' . inquiries_return_target());
    exit;
}

$perPage = 20;
$focusId = isset($_GET['focus']) ? (int) $_GET['focus'] : 0;

$total = (int) $pdo->query('SELECT COUNT(*) FROM inquiries')->fetchColumn();
$unreadCount = (int) $pdo->query('SELECT COUNT(*) FROM inquiries WHERE is_read = 0')->fetchColumn();
$totalPages = max(1, (int) ceil($total / $perPage));
$page = max(1, (int) ($_GET['page'] ?? 1));
if ($page > $totalPages) {
    $page = $totalPages;
}
$offset = ($page - 1) * $perPage;

$stmt = $pdo->prepare('SELECT * FROM inquiries ORDER BY created_at DESC, id DESC LIMIT ' . $perPage . ' OFFSET ' . $offset);
$stmt->execute();
$inquiries = $stmt->fetchAll();

$returnTo = url('admin/inquiries.php' . ($page > 1 ? '?page=' . $page : ''));

require __DIR__ . '/_header.php';
?>

<div class="page-actions">
    <p class="hint panel-intro">
        <strong><?= (int) $unreadCount ?></strong> unread of <strong><?= (int) $total ?></strong> total inquiries.
    </p>
    <div class="page-actions__buttons">
        <?php if ($unreadCount > 0): ?>
            <form method="post" action="<?= e(url('admin/inquiries.php')) ?>" class="inline-form">
                <?= csrf_field() ?>
                <input type="hidden" name="return_to" value="<?= e($returnTo) ?>">
                <button type="submit" name="action" value="mark_all_read" class="btn btn--ghost btn--sm">Mark all as read</button>
            </form>
        <?php endif; ?>
    </div>
</div>

<?php if (!$inquiries): ?>
    <section class="panel">
        <p class="empty-note">No inquiries yet. Messages sent through the public contact form will appear here.</p>
    </section>
<?php else: ?>
    <div class="inquiry-list">
        <?php foreach ($inquiries as $inquiry): ?>
            <?php
            $isRead = (int) $inquiry['is_read'] === 1;
            $isFocused = $focusId > 0 && (int) $inquiry['id'] === $focusId;
            $replySubject = rawurlencode('Re: Your inquiry to Timehin Zion');
            ?>
            <article class="inquiry-card<?= $isRead ? '' : ' is-unread' ?><?= $isFocused ? ' is-focused' : '' ?>" id="inquiry-<?= (int) $inquiry['id'] ?>">
                <header class="inquiry-card__head">
                    <div class="inquiry-card__who">
                        <strong><?= e((string) $inquiry['name']) ?></strong>
                        <a href="mailto:<?= e((string) $inquiry['email']) ?>"><?= e((string) $inquiry['email']) ?></a>
                    </div>
                    <div class="inquiry-card__meta">
                        <span class="badge <?= $isRead ? 'badge--neutral' : 'badge--accent' ?>"><?= $isRead ? 'Read' : 'New' ?></span>
                        <time datetime="<?= e((string) $inquiry['created_at']) ?>"><?= e(format_datetime((string) $inquiry['created_at'])) ?></time>
                    </div>
                </header>

                <div class="inquiry-card__message"><?= nl2br(e((string) $inquiry['message'])) ?></div>

                <footer class="inquiry-card__foot">
                    <span class="inquiry-card__meta-line">
                        IP <?= e((string) ($inquiry['ip_address'] ?? 'unknown')) ?>
                        <?php if (trim((string) ($inquiry['user_agent'] ?? '')) !== ''): ?>
                            · <?= e(mb_strimwidth((string) $inquiry['user_agent'], 0, 70, '…')) ?>
                        <?php endif; ?>
                    </span>
                    <div class="inline-actions">
                        <a class="btn btn--primary btn--sm" href="mailto:<?= e((string) $inquiry['email']) ?>?subject=<?= e($replySubject) ?>">Reply by email</a>

                        <form method="post" action="<?= e(url('admin/inquiries.php')) ?>" class="inline-form">
                            <?= csrf_field() ?>
                            <input type="hidden" name="id" value="<?= (int) $inquiry['id'] ?>">
                            <input type="hidden" name="return_to" value="<?= e($returnTo) ?>">
                            <button type="submit" name="action" value="<?= $isRead ? 'mark_unread' : 'mark_read' ?>" class="btn btn--ghost btn--sm">
                                <?= $isRead ? 'Mark unread' : 'Mark read' ?>
                            </button>
                        </form>

                        <form method="post" action="<?= e(url('admin/inquiries.php')) ?>" class="inline-form">
                            <?= csrf_field() ?>
                            <input type="hidden" name="id" value="<?= (int) $inquiry['id'] ?>">
                            <input type="hidden" name="return_to" value="<?= e($returnTo) ?>">
                            <button type="submit" name="action" value="delete" class="btn btn--danger btn--sm" data-confirm="Delete this inquiry? This cannot be undone.">Delete</button>
                        </form>
                    </div>
                </footer>
            </article>
        <?php endforeach; ?>
    </div>

    <?php if ($totalPages > 1): ?>
        <nav class="pagination" aria-label="Inquiries pagination">
            <span class="pagination__info">Page <?= (int) $page ?> of <?= (int) $totalPages ?></span>
            <div class="pagination__links">
                <?php if ($page > 1): ?>
                    <a class="btn btn--ghost btn--sm" href="<?= e(url('admin/inquiries.php?page=' . ($page - 1))) ?>">← Newer</a>
                <?php endif; ?>
                <?php if ($page < $totalPages): ?>
                    <a class="btn btn--ghost btn--sm" href="<?= e(url('admin/inquiries.php?page=' . ($page + 1))) ?>">Older →</a>
                <?php endif; ?>
            </div>
        </nav>
    <?php endif; ?>
<?php endif; ?>

<?php require __DIR__ . '/_footer.php'; ?>
