<?php
declare(strict_types=1);

$pageTitle = 'Experience';
$activeNav = 'experience';
require __DIR__ . '/_auth.php';

$pdo = db();

if (is_post()) {
    require_csrf();
    $action = post_str('action');
    $id = post_int('id');

    if ($action === 'delete') {
        if ($id > 0) {
            $pdo->prepare('DELETE FROM experiences WHERE id = ?')->execute([$id]);
            flash('success', 'Experience entry deleted.');
        }
        redirect('admin/experience.php');
    }

    if ($action === 'save') {
        $roleTitle = post_str('role_title');
        $company = post_str('company');
        $period = post_str('period_label');
        $description = post_str('description');
        $sortOrder = post_int('sort_order');

        if ($roleTitle === '' || $company === '' || $description === '') {
            flash('error', 'Role, company and description are required.');
            redirect('admin/experience.php' . ($id > 0 ? '?edit=' . $id : '?new=1'));
        }

        if ($id > 0) {
            $pdo->prepare('UPDATE experiences SET role_title = ?, company = ?, period_label = ?, description = ?, sort_order = ? WHERE id = ?')
                ->execute([$roleTitle, $company, $period, $description, $sortOrder, $id]);
            flash('success', 'Experience entry updated.');
        } else {
            $pdo->prepare('INSERT INTO experiences (role_title, company, period_label, description, sort_order) VALUES (?, ?, ?, ?, ?)')
                ->execute([$roleTitle, $company, $period, $description, $sortOrder]);
            flash('success', 'Experience entry added.');
        }
        redirect('admin/experience.php');
    }
}

$experiences = $pdo->query('SELECT * FROM experiences ORDER BY sort_order ASC, id ASC')->fetchAll();

$editId = isset($_GET['edit']) ? (int) $_GET['edit'] : 0;
$isNew = isset($_GET['new']);
$editing = null;

if ($editId > 0) {
    $stmt = $pdo->prepare('SELECT * FROM experiences WHERE id = ? LIMIT 1');
    $stmt->execute([$editId]);
    $editing = $stmt->fetch() ?: null;
    if (!$editing) {
        flash('error', 'That experience entry could not be found.');
        redirect('admin/experience.php');
    }
} elseif ($isNew) {
    $nextOrder = 0;
    foreach ($experiences as $experience) {
        $nextOrder = max($nextOrder, (int) $experience['sort_order']);
    }
    $editing = [
        'id' => 0,
        'role_title' => '',
        'company' => '',
        'period_label' => '',
        'description' => '',
        'sort_order' => $nextOrder + 1,
    ];
}

require __DIR__ . '/_header.php';
?>

<div class="page-actions">
    <p class="hint panel-intro">Entries appear newest first on the public site — lower order numbers appear first.</p>
    <?php if (!$editing): ?>
        <a class="btn btn--primary btn--sm" href="<?= e(url('admin/experience.php?new=1')) ?>">+ Add experience</a>
    <?php endif; ?>
</div>

<?php if ($editing): ?>
    <form method="post" action="<?= e(url('admin/experience.php')) ?>" class="panel crud-card">
        <?= csrf_field() ?>
        <input type="hidden" name="id" value="<?= (int) $editing['id'] ?>">
        <div class="crud-card__head">
            <h2><?= (int) $editing['id'] > 0 ? 'Edit experience' : 'Add a new experience' ?></h2>
        </div>
        <div class="field-grid">
            <label class="field">
                <span>Role / title</span>
                <input type="text" name="role_title" value="<?= e((string) $editing['role_title']) ?>" required maxlength="180">
            </label>
            <label class="field">
                <span>Company / organisation</span>
                <input type="text" name="company" value="<?= e((string) $editing['company']) ?>" required maxlength="180">
            </label>
            <label class="field">
                <span>Period</span>
                <input type="text" name="period_label" value="<?= e((string) $editing['period_label']) ?>" maxlength="80" placeholder="e.g. Jun 2023 – Present">
            </label>
            <label class="field field--small">
                <span>Order</span>
                <input type="number" name="sort_order" value="<?= (int) $editing['sort_order'] ?>">
            </label>
            <label class="field field--wide">
                <span>Description</span>
                <textarea name="description" rows="4" required><?= e((string) $editing['description']) ?></textarea>
            </label>
        </div>
        <div class="form-actions">
            <button type="submit" name="action" value="save" class="btn btn--primary btn--sm"><?= (int) $editing['id'] > 0 ? 'Save entry' : 'Add experience' ?></button>
            <a class="btn btn--ghost btn--sm" href="<?= e(url('admin/experience.php')) ?>">Cancel</a>
        </div>
    </form>
<?php endif; ?>

<section class="panel">
    <div class="panel__head">
        <div>
            <h2>All experience</h2>
            <p class="panel__sub"><?= count($experiences) ?> entries · shown in the Experience timeline.</p>
        </div>
    </div>
    <div class="table-wrap">
        <table class="data-table">
            <thead>
                <tr>
                    <th>Order</th>
                    <th>Role &amp; company</th>
                    <th>Period</th>
                    <th class="cell-actions"><span class="sr-only">Actions</span></th>
                </tr>
            </thead>
            <tbody>
            <?php foreach ($experiences as $experience): ?>
                <tr>
                    <td class="cell-nowrap"><?= (int) $experience['sort_order'] ?></td>
                    <td>
                        <strong><?= e((string) $experience['role_title']) ?></strong>
                        <p class="cell-desc"><?= e((string) $experience['company']) ?> — <?= e(mb_strimwidth((string) $experience['description'], 0, 110, '…')) ?></p>
                    </td>
                    <td class="cell-nowrap"><?= e((string) $experience['period_label']) ?></td>
                    <td class="cell-actions">
                        <a class="btn btn--ghost btn--sm" href="<?= e(url('admin/experience.php?edit=' . (int) $experience['id'])) ?>">Edit</a>
                        <form method="post" action="<?= e(url('admin/experience.php')) ?>" class="inline-form">
                            <?= csrf_field() ?>
                            <input type="hidden" name="id" value="<?= (int) $experience['id'] ?>">
                            <button type="submit" name="action" value="delete" class="btn btn--danger btn--sm" data-confirm="Delete this experience entry?">Delete</button>
                        </form>
                    </td>
                </tr>
            <?php endforeach; ?>
            </tbody>
        </table>
    </div>
</section>

<?php require __DIR__ . '/_footer.php'; ?>
