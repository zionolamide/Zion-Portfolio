<?php
declare(strict_types=1);

$pageTitle = 'Skills';
$activeNav = 'skills';
require __DIR__ . '/_auth.php';

$pdo = db();

if (is_post()) {
    require_csrf();
    $action = post_str('action');
    $id = post_int('id');

    if ($action === 'delete') {
        if ($id > 0) {
            $pdo->prepare('DELETE FROM skill_groups WHERE id = ?')->execute([$id]);
            flash('success', 'Skill group deleted.');
        }
        redirect('admin/skills.php');
    }

    if ($action === 'save') {
        $title = post_str('title');
        $items = split_lines((string) ($_POST['items'] ?? ''));
        $sortOrder = post_int('sort_order');

        if ($title === '' || !$items) {
            flash('error', 'A skill group needs a title and at least one skill.');
            redirect('admin/skills.php');
        }
        if (mb_strlen($title) > 120) {
            $title = mb_substr($title, 0, 120);
        }

        if ($id > 0) {
            $pdo->prepare('UPDATE skill_groups SET title = ?, items = ?, sort_order = ? WHERE id = ?')
                ->execute([$title, implode("\n", $items), $sortOrder, $id]);
            flash('success', 'Skill group updated.');
        } else {
            $pdo->prepare('INSERT INTO skill_groups (title, items, sort_order) VALUES (?, ?, ?)')
                ->execute([$title, implode("\n", $items), $sortOrder]);
            flash('success', 'Skill group added.');
        }
        redirect('admin/skills.php');
    }
}

$groups = $pdo->query('SELECT * FROM skill_groups ORDER BY sort_order ASC, id ASC')->fetchAll();
$nextOrder = 0;
foreach ($groups as $group) {
    $nextOrder = max($nextOrder, (int) $group['sort_order']);
}
$nextOrder++;

require __DIR__ . '/_header.php';
?>

<details class="panel panel--collapsible">
    <summary class="panel__summary">
        <span>+ Add a new skill group</span>
    </summary>
    <form method="post" action="<?= e(url('admin/skills.php')) ?>" class="crud-card__form">
        <?= csrf_field() ?>
        <input type="hidden" name="id" value="0">
        <div class="field-grid">
            <label class="field">
                <span>Group title</span>
                <input type="text" name="title" required maxlength="120" placeholder="e.g. Web Development">
            </label>
            <label class="field field--small">
                <span>Order</span>
                <input type="number" name="sort_order" value="<?= (int) $nextOrder ?>">
            </label>
            <label class="field field--wide">
                <span>Skills (one per line)</span>
                <textarea name="items" rows="5" required placeholder="HTML5 & CSS3&#10;JavaScript&#10;React"></textarea>
            </label>
        </div>
        <div class="form-actions">
            <button type="submit" name="action" value="save" class="btn btn--primary btn--sm">Add group</button>
        </div>
    </form>
</details>

<p class="hint panel-intro">Each group appears as a card in the public Skills section. Drag-free ordering: lower numbers appear first.</p>

<div class="crud-grid">
    <?php foreach ($groups as $group): ?>
        <?php $itemsText = implode("\n", split_lines((string) $group['items'])); ?>
        <form method="post" action="<?= e(url('admin/skills.php')) ?>" class="panel crud-card">
            <?= csrf_field() ?>
            <input type="hidden" name="id" value="<?= (int) $group['id'] ?>">
            <div class="crud-card__head">
                <span class="badge badge--neutral">Group #<?= (int) $group['id'] ?></span>
                <span class="badge badge--muted"><?= count(split_lines((string) $group['items'])) ?> skills</span>
            </div>
            <div class="field-grid">
                <label class="field">
                    <span>Title</span>
                    <input type="text" name="title" value="<?= e((string) $group['title']) ?>" required maxlength="120">
                </label>
                <label class="field field--small">
                    <span>Order</span>
                    <input type="number" name="sort_order" value="<?= (int) $group['sort_order'] ?>">
                </label>
                <label class="field field--wide">
                    <span>Skills (one per line)</span>
                    <textarea name="items" rows="7" required><?= e($itemsText) ?></textarea>
                </label>
            </div>
            <div class="form-actions form-actions--between">
                <button type="submit" name="action" value="save" class="btn btn--primary btn--sm">Save group</button>
                <button type="submit" name="action" value="delete" class="btn btn--danger btn--sm" data-confirm="Delete this skill group?">Delete</button>
            </div>
        </form>
    <?php endforeach; ?>
</div>

<?php require __DIR__ . '/_footer.php'; ?>
