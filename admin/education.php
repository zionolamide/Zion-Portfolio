<?php
declare(strict_types=1);

$pageTitle = 'Education';
$activeNav = 'education';
require __DIR__ . '/_auth.php';

$pdo = db();

if (is_post()) {
    require_csrf();
    $action = post_str('action');
    $id = post_int('id');

    if ($action === 'delete') {
        if ($id > 0) {
            $pdo->prepare('DELETE FROM education WHERE id = ?')->execute([$id]);
            flash('success', 'Education entry deleted.');
        }
        redirect('admin/education.php');
    }

    if ($action === 'save') {
        $degree = post_str('degree');
        $institution = post_str('institution');
        $period = post_str('period_label');
        $details = post_str('details');
        $sortOrder = post_int('sort_order');

        if ($degree === '' || $institution === '') {
            flash('error', 'Degree and institution are required.');
            redirect('admin/education.php' . ($id > 0 ? '?edit=' . $id : '?new=1'));
        }

        if ($id > 0) {
            $pdo->prepare('UPDATE education SET degree = ?, institution = ?, period_label = ?, details = ?, sort_order = ? WHERE id = ?')
                ->execute([$degree, $institution, $period, $details, $sortOrder, $id]);
            flash('success', 'Education entry updated.');
        } else {
            $pdo->prepare('INSERT INTO education (degree, institution, period_label, details, sort_order) VALUES (?, ?, ?, ?, ?)')
                ->execute([$degree, $institution, $period, $details, $sortOrder]);
            flash('success', 'Education entry added.');
        }
        redirect('admin/education.php');
    }
}

$education = $pdo->query('SELECT * FROM education ORDER BY sort_order ASC, id ASC')->fetchAll();

$editId = isset($_GET['edit']) ? (int) $_GET['edit'] : 0;
$isNew = isset($_GET['new']);
$editing = null;

if ($editId > 0) {
    $stmt = $pdo->prepare('SELECT * FROM education WHERE id = ? LIMIT 1');
    $stmt->execute([$editId]);
    $editing = $stmt->fetch() ?: null;
    if (!$editing) {
        flash('error', 'That education entry could not be found.');
        redirect('admin/education.php');
    }
} elseif ($isNew) {
    $nextOrder = 0;
    foreach ($education as $entry) {
        $nextOrder = max($nextOrder, (int) $entry['sort_order']);
    }
    $editing = [
        'id' => 0,
        'degree' => '',
        'institution' => '',
        'period_label' => '',
        'details' => '',
        'sort_order' => $nextOrder + 1,
    ];
}

require __DIR__ . '/_header.php';
?>

<div class="page-actions">
    <p class="hint panel-intro">Education qualifications appear alongside the About facts and in the Education section.</p>
    <?php if (!$editing): ?>
        <a class="btn btn--primary btn--sm" href="<?= e(url('admin/education.php?new=1')) ?>">+ Add education</a>
    <?php endif; ?>
</div>

<?php if ($editing): ?>
    <form method="post" action="<?= e(url('admin/education.php')) ?>" class="panel crud-card">
        <?= csrf_field() ?>
        <input type="hidden" name="id" value="<?= (int) $editing['id'] ?>">
        <div class="crud-card__head">
            <h2><?= (int) $editing['id'] > 0 ? 'Edit education' : 'Add an education entry' ?></h2>
        </div>
        <div class="field-grid">
            <label class="field">
                <span>Degree / qualification</span>
                <input type="text" name="degree" value="<?= e((string) $editing['degree']) ?>" required maxlength="180">
            </label>
            <label class="field">
                <span>Institution</span>
                <input type="text" name="institution" value="<?= e((string) $editing['institution']) ?>" required maxlength="200">
            </label>
            <label class="field">
                <span>Period / location</span>
                <input type="text" name="period_label" value="<?= e((string) $editing['period_label']) ?>" maxlength="80" placeholder="Optional">
            </label>
            <label class="field field--small">
                <span>Order</span>
                <input type="number" name="sort_order" value="<?= (int) $editing['sort_order'] ?>">
            </label>
            <label class="field field--wide">
                <span>Details</span>
                <textarea name="details" rows="4"><?= e((string) $editing['details']) ?></textarea>
            </label>
        </div>
        <div class="form-actions">
            <button type="submit" name="action" value="save" class="btn btn--primary btn--sm"><?= (int) $editing['id'] > 0 ? 'Save entry' : 'Add education' ?></button>
            <a class="btn btn--ghost btn--sm" href="<?= e(url('admin/education.php')) ?>">Cancel</a>
        </div>
    </form>
<?php endif; ?>

<section class="panel">
    <div class="panel__head">
        <div>
            <h2>All education</h2>
            <p class="panel__sub"><?= count($education) ?> entries.</p>
        </div>
    </div>
    <div class="table-wrap">
        <table class="data-table">
            <thead>
                <tr>
                    <th>Order</th>
                    <th>Qualification</th>
                    <th class="cell-actions"><span class="sr-only">Actions</span></th>
                </tr>
            </thead>
            <tbody>
            <?php foreach ($education as $entry): ?>
                <tr>
                    <td class="cell-nowrap"><?= (int) $entry['sort_order'] ?></td>
                    <td>
                        <strong><?= e((string) $entry['degree']) ?></strong>
                        <p class="cell-desc"><?= e((string) $entry['institution']) ?><?= trim((string) $entry['period_label']) !== '' ? ' · ' . e((string) $entry['period_label']) : '' ?></p>
                    </td>
                    <td class="cell-actions">
                        <a class="btn btn--ghost btn--sm" href="<?= e(url('admin/education.php?edit=' . (int) $entry['id'])) ?>">Edit</a>
                        <form method="post" action="<?= e(url('admin/education.php')) ?>" class="inline-form">
                            <?= csrf_field() ?>
                            <input type="hidden" name="id" value="<?= (int) $entry['id'] ?>">
                            <button type="submit" name="action" value="delete" class="btn btn--danger btn--sm" data-confirm="Delete this education entry?">Delete</button>
                        </form>
                    </td>
                </tr>
            <?php endforeach; ?>
            </tbody>
        </table>
    </div>
</section>

<?php require __DIR__ . '/_footer.php'; ?>
