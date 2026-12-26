<?php
declare(strict_types=1);

$pageTitle = 'Portfolio';
$activeNav = 'portfolio';
require __DIR__ . '/_auth.php';

$pdo = db();
$categories = portfolio_categories();

function portfolio_valid_media_path(string $path): bool
{
    if ($path === '') {
        return false;
    }
    if (!preg_match('~^assets/(pictures|graphics|va|previews)/[A-Za-z0-9][A-Za-z0-9._-]*\.(?:jpe?g|png|webp|svg)$~i', $path)) {
        return false;
    }
    return is_file(APP_ROOT . '/' . $path);
}

function portfolio_return_target(): string
{
    $candidate = post_str('return_to');
    $base = url('admin/portfolio.php');
    if ($candidate !== '' && str_starts_with($candidate, $base) && !preg_match('/[\r\n]/', $candidate)) {
        return $candidate;
    }
    return $base;
}

function portfolio_redirect(string $location): never
{
    header('Location: ' . $location);
    exit;
}

$formErrors = [];
$formData = null;
$formMode = null;

if (is_post()) {
    require_csrf();
    $action = post_str('action');

    if ($action === 'scan_assets') {
        $scan = scan_assets_for_drafts($pdo);
        flash('success', "Asset scan finished — {$scan['inserted']} new hidden draft(s), {$scan['skipped']} already indexed.");
        portfolio_redirect(portfolio_return_target());
    }

    if ($action === 'toggle') {
        $id = post_int('id');
        $stmt = $pdo->prepare('SELECT title, is_visible FROM portfolio_items WHERE id = ? LIMIT 1');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if ($row) {
            $newVisibility = (int) $row['is_visible'] === 1 ? 0 : 1;
            $pdo->prepare('UPDATE portfolio_items SET is_visible = ? WHERE id = ?')->execute([$newVisibility, $id]);
            flash(
                'success',
                $newVisibility === 1
                    ? '“' . $row['title'] . '” is now visible on the site.'
                    : '“' . $row['title'] . '” is now hidden.'
            );
        } else {
            flash('error', 'That portfolio item could not be found.');
        }
        portfolio_redirect(portfolio_return_target());
    }

    if ($action === 'delete') {
        $id = post_int('id');
        if ($id > 0) {
            $stmt = $pdo->prepare('SELECT title FROM portfolio_items WHERE id = ? LIMIT 1');
            $stmt->execute([$id]);
            $row = $stmt->fetch();
            if ($row) {
                $pdo->prepare('DELETE FROM portfolio_items WHERE id = ?')->execute([$id]);
                flash('success', 'Deleted “' . $row['title'] . '”.');
            } else {
                flash('error', 'That portfolio item could not be found.');
            }
        }
        portfolio_redirect(portfolio_return_target());
    }

    if ($action === 'save') {
        $id = post_int('id');
        $data = [
            'id' => $id,
            'title' => post_str('title'),
            'category' => post_str('category'),
            'description' => post_str('description'),
            'url' => normalize_url(post_str('url')),
            'tags' => post_str('tags'),
            'sort_order' => post_int('sort_order'),
            'is_featured' => !empty($_POST['is_featured']) ? 1 : 0,
            'is_visible' => !empty($_POST['is_visible']) ? 1 : 0,
            'needs_url' => !empty($_POST['needs_url']) ? 1 : 0,
        ];

        $existing = null;
        if ($id > 0) {
            $stmt = $pdo->prepare('SELECT * FROM portfolio_items WHERE id = ? LIMIT 1');
            $stmt->execute([$id]);
            $found = $stmt->fetch();
            if (!$found) {
                flash('error', 'That portfolio item could not be found.');
                redirect('admin/portfolio.php');
            }
            $existing = $found;
        }

        $mediaPath = $existing['media_path'] ?? null;
        $postedMedia = post_str('existing_media');
        if ($postedMedia !== '' && portfolio_valid_media_path($postedMedia)) {
            $mediaPath = $postedMedia;
        }
        if (!empty($_POST['remove_media'])) {
            $mediaPath = null;
        }

        if (isset($_FILES['image']) && ($_FILES['image']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) {
            $folder = $data['category'] === 'graphics' ? 'graphics' : ($data['category'] === 'va' ? 'va' : 'previews');
            $uploadError = null;
            $uploaded = upload_image($_FILES['image'], $folder, $uploadError);
            if ($uploadError !== null) {
                $formErrors[] = $uploadError;
            } elseif ($uploaded !== null) {
                $mediaPath = $uploaded;
            }
        }

        if (!isset($categories[$data['category']])) {
            $formErrors[] = 'Choose a valid category.';
        }
        if ($data['title'] === '') {
            $formErrors[] = 'Title is required.';
        } elseif (mb_strlen($data['title']) > 200) {
            $formErrors[] = 'Title must be 200 characters or fewer.';
        }
        if ($data['url'] !== '' && safe_url($data['url']) === null) {
            $formErrors[] = 'Enter a valid http(s) URL, or leave it empty.';
        }
        if (mb_strlen($data['url']) > 500) {
            $formErrors[] = 'URL must be 500 characters or fewer.';
        }
        if (mb_strlen($data['tags']) > 255) {
            $formErrors[] = 'Tags must be 255 characters or fewer.';
        }
        if (mb_strlen($data['description']) > 10000) {
            $formErrors[] = 'Description is too long.';
        }

        if (!$formErrors) {
            $urlValue = $data['url'] !== '' ? $data['url'] : null;
            $mediaValue = $mediaPath !== null && $mediaPath !== '' ? $mediaPath : null;
            $descriptionValue = $data['description'] !== '' ? $data['description'] : null;
            $tagsValue = $data['tags'] !== '' ? $data['tags'] : null;

            if ($id > 0) {
                $pdo->prepare(
                    'UPDATE portfolio_items SET
                        title = ?, category = ?, description = ?, url = ?, media_path = ?, tags = ?,
                        is_featured = ?, is_visible = ?, needs_url = ?, sort_order = ?
                     WHERE id = ?'
                )->execute([
                    $data['title'],
                    $data['category'],
                    $descriptionValue,
                    $urlValue,
                    $mediaValue,
                    $tagsValue,
                    $data['is_featured'],
                    $data['is_visible'],
                    $data['needs_url'],
                    $data['sort_order'],
                    $id,
                ]);
                flash('success', $data['is_visible'] ? 'Portfolio item updated and visible.' : 'Portfolio item updated — currently hidden.');
            } else {
                $pdo->prepare(
                    'INSERT INTO portfolio_items
                        (title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
                )->execute([
                    $data['title'],
                    $data['category'],
                    $descriptionValue,
                    $urlValue,
                    $mediaValue,
                    $tagsValue,
                    $data['is_featured'],
                    $data['is_visible'],
                    $data['needs_url'],
                    $data['sort_order'],
                ]);
                flash('success', $data['is_visible'] ? 'Portfolio item added and visible.' : 'Portfolio item added as a hidden draft.');
            }
            redirect('admin/portfolio.php?category=' . rawurlencode($data['category']) . '&visibility=all');
        }

        $formData = $data;
        $formData['media_path'] = $mediaPath;
        $formMode = $id > 0 ? 'edit' : 'new';
    }
}

$editId = isset($_GET['edit']) ? (int) $_GET['edit'] : 0;
$isNew = isset($_GET['new']);

if ($formData === null) {
    if ($editId > 0) {
        $stmt = $pdo->prepare('SELECT * FROM portfolio_items WHERE id = ? LIMIT 1');
        $stmt->execute([$editId]);
        $found = $stmt->fetch();
        if (!$found) {
            flash('error', 'That portfolio item could not be found.');
            redirect('admin/portfolio.php');
        }
        $formData = $found;
        $formMode = 'edit';
    } elseif ($isNew) {
        $defaultCategory = (string) ($_GET['category'] ?? 'web');
        if (!isset($categories[$defaultCategory])) {
            $defaultCategory = 'web';
        }
        $formData = [
            'id' => 0,
            'title' => '',
            'category' => $defaultCategory,
            'description' => '',
            'url' => '',
            'media_path' => null,
            'tags' => '',
            'is_featured' => 0,
            'is_visible' => 1,
            'needs_url' => 0,
            'sort_order' => 0,
        ];
        $formMode = 'new';
    }
}

$filterCategory = (string) ($_GET['category'] ?? '');
if (!isset($categories[$filterCategory])) {
    $filterCategory = '';
}
$filterVisibility = (string) ($_GET['visibility'] ?? 'all');
if (!in_array($filterVisibility, ['all', 'visible', 'hidden'], true)) {
    $filterVisibility = 'all';
}
$filterFlag = (string) ($_GET['flag'] ?? '');
if ($filterFlag !== 'needs_url') {
    $filterFlag = '';
}
$filterSearch = trim((string) ($_GET['q'] ?? ''));

$where = [];
$params = [];
if ($filterCategory !== '') {
    $where[] = 'category = ?';
    $params[] = $filterCategory;
}
if ($filterVisibility === 'visible') {
    $where[] = 'is_visible = 1';
} elseif ($filterVisibility === 'hidden') {
    $where[] = 'is_visible = 0';
}
if ($filterFlag === 'needs_url') {
    $where[] = 'needs_url = 1';
}
if ($filterSearch !== '') {
    $like = '%' . addcslashes($filterSearch, '%_\\') . '%';
    $where[] = '(title LIKE ? OR description LIKE ? OR tags LIKE ? OR url LIKE ?)';
    array_push($params, $like, $like, $like, $like);
}
$whereSql = $where ? ' WHERE ' . implode(' AND ', $where) : '';

$countStmt = $pdo->prepare('SELECT COUNT(*) FROM portfolio_items' . $whereSql);
$countStmt->execute($params);
$total = (int) $countStmt->fetchColumn();

$perPage = 24;
$totalPages = max(1, (int) ceil($total / $perPage));
$page = max(1, (int) ($_GET['page'] ?? 1));
if ($page > $totalPages) {
    $page = $totalPages;
}
$offset = ($page - 1) * $perPage;

$listStmt = $pdo->prepare(
    'SELECT * FROM portfolio_items' . $whereSql . ' ORDER BY sort_order ASC, id DESC LIMIT ' . $perPage . ' OFFSET ' . $offset
);
$listStmt->execute($params);
$items = $listStmt->fetchAll();

$baseQuery = array_filter([
    'category' => $filterCategory,
    'visibility' => $filterVisibility === 'all' ? '' : $filterVisibility,
    'flag' => $filterFlag,
    'q' => $filterSearch,
], static fn ($value): bool => $value !== '');

$listUrl = static function (array $overrides = []) use ($baseQuery): string {
    $query = array_merge($baseQuery, $overrides);
    $query = array_filter($query, static fn ($value): bool => $value !== '' && $value !== null && $value !== false);
    return url('admin/portfolio.php' . ($query ? '?' . http_build_query($query) : ''));
};

$returnTo = $listUrl($page > 1 ? ['page' => $page] : []);
$resetUrl = url('admin/portfolio.php');

require __DIR__ . '/_header.php';
?>

<div class="page-actions">
    <p class="hint panel-intro">
        <strong><?= (int) $total ?></strong> item(s) match the current view. Hidden items never reach the public site.
    </p>
    <div class="page-actions__buttons">
        <form method="post" action="<?= e(url('admin/portfolio.php')) ?>" class="inline-form">
            <?= csrf_field() ?>
            <input type="hidden" name="return_to" value="<?= e($returnTo) ?>">
            <button type="submit" name="action" value="scan_assets" class="btn btn--ghost btn--sm">Scan assets for drafts</button>
        </form>
        <?php if (!$formData): ?>
            <a class="btn btn--primary btn--sm" href="<?= e(url('admin/portfolio.php?new=1')) ?>">+ Add portfolio item</a>
        <?php endif; ?>
    </div>
</div>

<?php if ($formData !== null): ?>
    <?php
    $formIsEdit = (int) $formData['id'] > 0;
    $formMedia = (string) ($formData['media_path'] ?? '');
    $formMediaUrl = media_url($formMedia);
    $cancelUrl = $formIsEdit ? $listUrl() : $listUrl();
    ?>
    <form method="post" action="<?= e(url('admin/portfolio.php')) ?>" enctype="multipart/form-data" class="panel crud-card" id="item-form">
        <?= csrf_field() ?>
        <input type="hidden" name="id" value="<?= (int) $formData['id'] ?>">
        <input type="hidden" name="existing_media" value="<?= e($formMedia) ?>">

        <div class="crud-card__head">
            <h2><?= $formIsEdit ? 'Edit portfolio item' : 'Add a portfolio item' ?></h2>
            <div class="badge-row">
                <?php if (!empty($formData['needs_url'])): ?><span class="badge badge--warning">Needs direct URL</span><?php endif; ?>
                <?php if (empty($formData['is_visible'])): ?><span class="badge badge--muted">Hidden draft</span><?php endif; ?>
            </div>
        </div>

        <?php if ($formErrors): ?>
            <div class="alert alert--error" role="alert">
                <strong>Please fix the following:</strong>
                <ul class="alert-list">
                    <?php foreach ($formErrors as $message): ?>
                        <li><?= e($message) ?></li>
                    <?php endforeach; ?>
                </ul>
            </div>
        <?php endif; ?>

        <div class="field-grid">
            <label class="field field--wide">
                <span>Title</span>
                <input type="text" name="title" value="<?= e((string) $formData['title']) ?>" required maxlength="200" placeholder="e.g. Brand For You">
            </label>
            <label class="field">
                <span>Category</span>
                <select name="category" required>
                    <?php foreach ($categories as $value => $label): ?>
                        <option value="<?= e($value) ?>" <?= (string) $formData['category'] === $value ? 'selected' : '' ?>><?= e($label) ?></option>
                    <?php endforeach; ?>
                </select>
            </label>
            <label class="field field--small">
                <span>Order</span>
                <input type="number" name="sort_order" value="<?= (int) $formData['sort_order'] ?>">
            </label>
            <label class="field field--wide">
                <span>External URL <em class="optional">(optional)</em></span>
                <input type="text" name="url" value="<?= e((string) ($formData['url'] ?? '')) ?>" maxlength="500" placeholder="https://example.com">
                <small>Links open in a new tab. If you only have a short link (e.g. shorturl.at/…), tick “Needs direct URL” so it stays flagged in the admin until replaced.</small>
            </label>
            <label class="field field--wide">
                <span>Description <em class="optional">(optional)</em></span>
                <textarea name="description" rows="3" maxlength="10000"><?= e((string) ($formData['description'] ?? '')) ?></textarea>
            </label>
            <label class="field field--wide">
                <span>Tags <em class="optional">(comma separated)</em></span>
                <input type="text" name="tags" value="<?= e((string) ($formData['tags'] ?? '')) ?>" maxlength="255" placeholder="Web App, React, Design">
            </label>
        </div>

        <div class="check-row">
            <label class="check">
                <input type="checkbox" name="is_visible" value="1" <?= !empty($formData['is_visible']) ? 'checked' : '' ?>>
                <span><strong>Visible</strong> — show on the public site</span>
            </label>
            <label class="check">
                <input type="checkbox" name="is_featured" value="1" <?= !empty($formData['is_featured']) ? 'checked' : '' ?>>
                <span><strong>Featured</strong> — highlight this item</span>
            </label>
            <label class="check<?= !empty($formData['needs_url']) ? ' check--warning' : '' ?>">
                <input type="checkbox" name="needs_url" value="1" <?= !empty($formData['needs_url']) ? 'checked' : '' ?>>
                <span><strong>Needs direct URL</strong> — flag in admin until replaced</span>
            </label>
        </div>

        <div class="media-field">
            <div class="media-field__preview">
                <?php if ($formMediaUrl): ?>
                    <img src="<?= e($formMediaUrl) ?>" alt="Current item image">
                <?php else: ?>
                    <span class="media-placeholder">No image</span>
                <?php endif; ?>
            </div>
            <div class="media-field__controls">
                <label class="field">
                    <span><?= $formMediaUrl ? 'Replace image / preview' : 'Upload image / preview' ?></span>
                    <input type="file" name="image" accept="image/jpeg,image/png,image/webp">
                </label>
                <p class="hint">
                    JPG, PNG or WebP — max <?= (int) env('MAX_UPLOAD_MB', 8) ?> MB, resized and re-compressed on upload.
                    Saved to <code>assets/graphics/</code> for Graphics, <code>assets/va/</code> for VA, and <code>assets/previews/</code> for everything else.
                </p>
                <?php if ($formMediaUrl): ?>
                    <label class="check"><input type="checkbox" name="remove_media" value="1"> Remove current image</label>
                <?php endif; ?>
            </div>
        </div>

        <div class="form-actions">
            <button type="submit" name="action" value="save" class="btn btn--primary btn--sm"><?= $formIsEdit ? 'Save item' : 'Add item' ?></button>
            <a class="btn btn--ghost btn--sm" href="<?= e($cancelUrl) ?>">Cancel</a>
        </div>
    </form>
<?php endif; ?>

<section class="panel">
    <div class="panel__head">
        <div>
            <h2>Portfolio items</h2>
            <p class="panel__sub">Search, filter and publish. Toggle visibility to show or hide an item instantly.</p>
        </div>
    </div>

    <form method="get" action="<?= e(url('admin/portfolio.php')) ?>" class="filter-bar">
        <label class="filter-field">
            <span class="sr-only">Category</span>
            <select name="category">
                <option value="">All categories</option>
                <?php foreach ($categories as $value => $label): ?>
                    <option value="<?= e($value) ?>" <?= $filterCategory === $value ? 'selected' : '' ?>><?= e($label) ?></option>
                <?php endforeach; ?>
            </select>
        </label>
        <label class="filter-field">
            <span class="sr-only">Visibility</span>
            <select name="visibility">
                <option value="all" <?= $filterVisibility === 'all' ? 'selected' : '' ?>>All visibility</option>
                <option value="visible" <?= $filterVisibility === 'visible' ? 'selected' : '' ?>>Visible only</option>
                <option value="hidden" <?= $filterVisibility === 'hidden' ? 'selected' : '' ?>>Hidden drafts</option>
            </select>
        </label>
        <label class="filter-field">
            <span class="sr-only">Flag</span>
            <select name="flag">
                <option value="">Any link status</option>
                <option value="needs_url" <?= $filterFlag === 'needs_url' ? 'selected' : '' ?>>Needs direct URL</option>
            </select>
        </label>
        <label class="filter-field filter-field--grow">
            <span class="sr-only">Search</span>
            <input type="search" name="q" value="<?= e($filterSearch) ?>" placeholder="Search title, tags or URL…">
        </label>
        <button type="submit" class="btn btn--ghost btn--sm">Apply</button>
        <?php if ($baseQuery): ?>
            <a class="btn btn--ghost btn--sm" href="<?= e($resetUrl) ?>">Reset</a>
        <?php endif; ?>
    </form>

    <div class="table-wrap">
        <table class="data-table data-table--portfolio">
            <thead>
                <tr>
                    <th>Item</th>
                    <th>Category</th>
                    <th>Link</th>
                    <th>Visibility</th>
                    <th>Order</th>
                    <th class="cell-actions"><span class="sr-only">Actions</span></th>
                </tr>
            </thead>
            <tbody>
            <?php if (!$items): ?>
                <tr>
                    <td colspan="6">
                        <p class="empty-note">No portfolio items match these filters. <a href="<?= e($resetUrl) ?>">Clear filters</a></p>
                    </td>
                </tr>
            <?php endif; ?>
            <?php foreach ($items as $item): ?>
                <?php
                $thumb = media_url((string) ($item['media_path'] ?? ''));
                $itemUrl = safe_url((string) ($item['url'] ?? ''));
                $isVisible = (int) $item['is_visible'] === 1;
                ?>
                <tr class="<?= $isVisible ? '' : 'row--draft' ?>">
                    <td>
                        <div class="item-cell">
                            <div class="item-thumb">
                                <?php if ($thumb): ?>
                                    <img src="<?= e($thumb) ?>" alt="" loading="lazy">
                                <?php else: ?>
                                    <span><?= e(mb_strtoupper(mb_substr((string) $item['title'], 0, 1))) ?></span>
                                <?php endif; ?>
                            </div>
                            <div class="item-cell__body">
                                <strong><?= e((string) $item['title']) ?></strong>
                                <p class="cell-desc"><?= e(mb_strimwidth((string) ($item['description'] ?? ''), 0, 100, '…')) ?></p>
                                <div class="badge-row">
                                    <?php if ((int) $item['is_featured'] === 1): ?><span class="badge badge--accent">Featured</span><?php endif; ?>
                                    <?php if ((int) $item['needs_url'] === 1): ?><span class="badge badge--warning">Needs direct URL</span><?php endif; ?>
                                    <?php if (!$isVisible): ?><span class="badge badge--muted">Hidden</span><?php endif; ?>
                                </div>
                            </div>
                        </div>
                    </td>
                    <td><span class="badge badge--neutral"><?= e(category_label((string) $item['category'])) ?></span></td>
                    <td class="cell-link">
                        <?php if ($itemUrl): ?>
                            <a href="<?= e($itemUrl) ?>" target="_blank" rel="noopener noreferrer"><?= e(link_domain($itemUrl) ?: $itemUrl) ?> ↗</a>
                        <?php else: ?>
                            <span class="muted">—</span>
                        <?php endif; ?>
                    </td>
                    <td>
                        <span class="badge <?= $isVisible ? 'badge--success' : 'badge--muted' ?>"><?= $isVisible ? 'Visible' : 'Hidden' ?></span>
                        <form method="post" action="<?= e(url('admin/portfolio.php')) ?>" class="inline-form inline-form--stack">
                            <?= csrf_field() ?>
                            <input type="hidden" name="id" value="<?= (int) $item['id'] ?>">
                            <input type="hidden" name="return_to" value="<?= e($returnTo) ?>">
                            <button type="submit" name="action" value="toggle" class="btn btn--ghost btn--xs"><?= $isVisible ? 'Hide' : 'Show' ?></button>
                        </form>
                    </td>
                    <td class="cell-nowrap"><?= (int) $item['sort_order'] ?></td>
                    <td class="cell-actions">
                        <a class="btn btn--ghost btn--sm" href="<?= e(url('admin/portfolio.php?edit=' . (int) $item['id'])) ?>">Edit</a>
                        <form method="post" action="<?= e(url('admin/portfolio.php')) ?>" class="inline-form">
                            <?= csrf_field() ?>
                            <input type="hidden" name="id" value="<?= (int) $item['id'] ?>">
                            <input type="hidden" name="return_to" value="<?= e($returnTo) ?>">
                            <button type="submit" name="action" value="delete" class="btn btn--danger btn--sm" data-confirm="Delete this portfolio item? This cannot be undone.">Delete</button>
                        </form>
                    </td>
                </tr>
            <?php endforeach; ?>
            </tbody>
        </table>
    </div>

    <?php if ($totalPages > 1): ?>
        <?php $from = $offset + 1; $to = min($offset + $perPage, $total); ?>
        <nav class="pagination" aria-label="Portfolio pagination">
            <span class="pagination__info">Showing <?= (int) $from ?>–<?= (int) $to ?> of <?= (int) $total ?></span>
            <div class="pagination__links">
                <?php if ($page > 1): ?>
                    <a class="btn btn--ghost btn--sm" href="<?= e($listUrl(['page' => $page - 1])) ?>">← Prev</a>
                <?php endif; ?>
                <span class="pagination__current">Page <?= (int) $page ?> of <?= (int) $totalPages ?></span>
                <?php if ($page < $totalPages): ?>
                    <a class="btn btn--ghost btn--sm" href="<?= e($listUrl(['page' => $page + 1])) ?>">Next →</a>
                <?php endif; ?>
            </div>
        </nav>
    <?php endif; ?>
</section>

<?php require __DIR__ . '/_footer.php'; ?>
