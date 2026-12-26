<?php
declare(strict_types=1);

$pageTitle = 'Services';
$activeNav = 'services';
require __DIR__ . '/_auth.php';

$pdo = db();

if (is_post()) {
    require_csrf();
    $action = post_str('action');
    $id = post_int('id');

    if ($action === 'delete') {
        if ($id > 0) {
            $pdo->prepare('DELETE FROM services WHERE id = ?')->execute([$id]);
            flash('success', 'Service deleted.');
        }
        redirect('admin/services.php');
    }

    if ($action === 'save') {
        $title = post_str('title');
        $description = post_str('description');
        $sortOrder = post_int('sort_order');
        $isVisible = !empty($_POST['is_visible']) ? 1 : 0;

        if ($title === '' || $description === '') {
            flash('error', 'A service needs both a title and a description.');
            redirect('admin/services.php' . ($id > 0 ? '?edit=' . $id : '?new=1'));
        }

        if ($id > 0) {
            $pdo->prepare('UPDATE services SET title = ?, description = ?, sort_order = ?, is_visible = ? WHERE id = ?')
                ->execute([$title, $description, $sortOrder, $isVisible, $id]);
            flash('success', 'Service updated.');
        } else {
            $pdo->prepare('INSERT INTO services (title, description, sort_order, is_visible) VALUES (?, ?, ?, ?)')
                ->execute([$title, $description, $sortOrder, $isVisible]);
            flash('success', 'Service added.');
        }
        redirect('admin/services.php');
    }
}

$services = $pdo->query('SELECT * FROM services ORDER BY sort_order ASC, id ASC')->fetchAll();

$editId = isset($_GET['edit']) ? (int) $_GET['edit'] : 0;
$isNew = isset($_GET['new']);
$editing = null;

if ($editId > 0) {
    $stmt = $pdo->prepare('SELECT * FROM services WHERE id = ? LIMIT 1');
    $stmt->execute([$editId]);
    $editing = $stmt->fetch() ?: null;
    if (!$editing) {
        flash('error', 'That service could not be found.');
        redirect('admin/services.php');
    }
} elseif ($isNew) {
    $nextOrder = 0;
    foreach ($services as $service) {
        $nextOrder = max($nextOrder, (int) $service['sort_order']);
    }
    $editing = [
        'id' => 0,
        'title' => '',
        'description' => '',
        'sort_order' => $nextOrder + 1,
        'is_visible' => 1,
    ];
}

require __DIR__ . '/_header.php';
?>

<div class="page-actions">
    <p class="hint panel-intro">Services appear in the public Services grid (the first visible service gets the featured card).</p>
    <?php if (!$editing): ?>
        <a class="btn btn--primary btn--sm" href="<?= e(url('admin/services.php?new=1')) ?>">+ Add service</a>
    <?php endif; ?>
</div>

<?php if ($editing): ?>
    <form method="post" action="<?= e(url('admin/services.php')) ?>" class="panel crud-card">
        <?= csrf_field() ?>
        <input type="hidden" name="id" value="<?= (int) $editing['id'] ?>">
        <div class="crud-card__head">
            <h2><?= (int) $editing['id'] > 0 ? 'Edit service' : 'Add a new service' ?></h2>
        </div>
        <div class="field-grid">
            <label class="field">
                <span>Title</span>
                <input type="text" name="title" value="<?= e((string) $editing['title']) ?>" required maxlength="160">
            </label>
            <label class="field field--small">
                <span>Order</span>
                <input type="number" name="sort_order" value="<?= (int) $editing['sort_order'] ?>">
            </label>
            <label class="field field--wide">
                <span>Description</span>
                <textarea name="description" rows="4" required><?= e((string) $editing['description']) ?></textarea>
            </label>
            <label class="check field--wide">
                <input type="checkbox" name="is_visible" value="1" <?= (int) $editing['is_visible'] === 1 ? 'checked' : '' ?>>
                <span>Visible on the public site</span>
            </label>
        </div>
        <div class="form-actions">
            <button type="submit" name="action" value="save" class="btn btn--primary btn--sm"><?= (int) $editing['id'] > 0 ? 'Save service' : 'Add service' ?></button>
            <a class="btn btn--ghost btn--sm" href="<?= e(url('admin/services.php')) ?>">Cancel</a>
        </div>
    </form>
<?php endif; ?>

<section class="panel">
    <div class="panel__head">
        <div>
            <h2>All services</h2>
            <p class="panel__sub"><?= count($services) ?> total · hidden services stay saved but out of the public grid.</p>
        </div>
    </div>
    <div class="table-wrap">
        <table class="data-table">
            <thead>
                <tr>
                    <th>Order</th>
                    <th>Service</th>
                    <th>Visibility</th>
                    <th class="cell-actions"><span class="sr-only">Actions</span></th>
                </tr>
            </thead>
            <tbody>
            <?php foreach ($services as $service): ?>
                <tr>
                    <td class="cell-nowrap"><?= (int) $service['sort_order'] ?></td>
                    <td>
                        <strong><?= e((string) $service['title']) ?></strong>
                        <p class="cell-desc"><?= e(mb_strimwidth((string) $service['description'], 0, 130, '…')) ?></p>
                    </td>
                    <td>
                        <span class="badge <?= (int) $service['is_visible'] === 1 ? 'badge--success' : 'badge--muted' ?>">
                            <?= (int) $service['is_visible'] === 1 ? 'Visible' : 'Hidden' ?>
                        </span>
                    </td>
                    <td class="cell-actions">
                        <a class="btn btn--ghost btn--sm" href="<?= e(url('admin/services.php?edit=' . (int) $service['id'])) ?>">Edit</a>
                        <form method="post" action="<?= e(url('admin/services.php')) ?>" class="inline-form">
                            <?= csrf_field() ?>
                            <input type="hidden" name="id" value="<?= (int) $service['id'] ?>">
                            <button type="submit" name="action" value="delete" class="btn btn--danger btn--sm" data-confirm="Delete this service?">Delete</button>
                        </form>
                    </td>
                </tr>
            <?php endforeach; ?>
            </tbody>
        </table>
    </div>
</section>

<?php require __DIR__ . '/_footer.php'; ?>
