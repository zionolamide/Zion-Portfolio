<?php
declare(strict_types=1);

$pageTitle = 'Hero, About & Contact';
$activeNav = 'content';
require __DIR__ . '/_auth.php';

$pdo = db();
$profile = $pdo->query('SELECT * FROM profile WHERE id = 1')->fetch();
if (!$profile) {
    flash('error', 'Profile row is missing. Run database/seed.php first.');
    redirect('admin/index.php');
}

$errors = [];

if (is_post()) {
    require_csrf();

    $fields = [
        'full_name', 'roles', 'hero_description', 'location', 'email', 'phone',
        'linkedin_url', 'github_url', 'about_degree', 'about_experience',
        'about_projects', 'about_languages', 'about_availability', 'about_body',
    ];
    $input = [];
    foreach ($fields as $field) {
        $input[$field] = post_str($field);
    }
    $input['linkedin_url'] = normalize_url($input['linkedin_url']);
    $input['github_url'] = normalize_url($input['github_url']);

    $removeHero = !empty($_POST['remove_hero_image']);
    $removeAbout = !empty($_POST['remove_about_image']);
    $heroImage = $removeHero ? '' : (string) $profile['hero_image'];
    $aboutImage = $removeAbout ? '' : (string) $profile['about_image'];

    $required = [
        'full_name' => 'Full name',
        'roles' => 'Roles line',
        'hero_description' => 'Hero description',
        'location' => 'Location',
        'phone' => 'Phone number',
        'about_body' => 'About text',
    ];
    foreach ($required as $field => $label) {
        if ($input[$field] === '') {
            $errors[] = $label . ' is required.';
        }
    }
    if ($input['email'] === '' || !filter_var($input['email'], FILTER_VALIDATE_EMAIL)) {
        $errors[] = 'Enter a valid contact email address.';
    }
    if ($input['linkedin_url'] !== '' && safe_url($input['linkedin_url']) === null) {
        $errors[] = 'The LinkedIn URL is not valid.';
    }
    if ($input['github_url'] !== '' && safe_url($input['github_url']) === null) {
        $errors[] = 'The GitHub URL is not valid.';
    }

    $handleUpload = static function (string $key) use (&$errors): ?string {
        if (!isset($_FILES[$key]) || ($_FILES[$key]['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
            return null;
        }
        $uploadError = null;
        $path = upload_image($_FILES[$key], 'pictures', $uploadError);
        if ($uploadError !== null) {
            $errors[] = ucfirst(str_replace('_', ' ', $key)) . ': ' . $uploadError;
            return null;
        }
        return $path;
    };

    $newHero = $handleUpload('hero_image_file');
    if ($newHero !== null) {
        $heroImage = $newHero;
    }
    $newAbout = $handleUpload('about_image_file');
    if ($newAbout !== null) {
        $aboutImage = $newAbout;
    }

    if (!$errors) {
        $stmt = $pdo->prepare(
            'UPDATE profile SET
                full_name = ?, roles = ?, hero_description = ?, location = ?, email = ?, phone = ?,
                linkedin_url = ?, github_url = ?, hero_image = ?, about_image = ?,
                about_degree = ?, about_experience = ?, about_projects = ?, about_languages = ?,
                about_availability = ?, about_body = ?
             WHERE id = 1'
        );
        $stmt->execute([
            $input['full_name'],
            $input['roles'],
            $input['hero_description'],
            $input['location'],
            $input['email'],
            $input['phone'],
            $input['linkedin_url'],
            $input['github_url'],
            $heroImage,
            $aboutImage,
            $input['about_degree'],
            $input['about_experience'],
            $input['about_projects'],
            $input['about_languages'],
            $input['about_availability'],
            $input['about_body'],
        ]);
        flash('success', 'Profile content saved.');
        redirect('admin/content.php');
    }

    $profile = array_merge($profile, $input, [
        'hero_image' => $heroImage,
        'about_image' => $aboutImage,
    ]);
}

$heroUrl = media_url((string) $profile['hero_image']);
$aboutUrl = media_url((string) $profile['about_image']);

require __DIR__ . '/_header.php';
?>

<?php if ($errors): ?>
    <div class="alert alert--error" role="alert">
        <strong>Please fix the following:</strong>
        <ul class="alert-list">
            <?php foreach ($errors as $message): ?>
                <li><?= e($message) ?></li>
            <?php endforeach; ?>
        </ul>
    </div>
<?php endif; ?>

<form method="post" action="<?= e(url('admin/content.php')) ?>" enctype="multipart/form-data" class="form-card">
    <?= csrf_field() ?>

    <section class="form-section">
        <div class="form-section__head">
            <div>
                <h2>Hero section</h2>
                <p class="panel__sub">The first thing recruiters see — name, role line, pitch and primary links.</p>
            </div>
        </div>

        <div class="field-grid">
            <label class="field">
                <span>Full name</span>
                <input type="text" name="full_name" value="<?= e((string) $profile['full_name']) ?>" required maxlength="120">
            </label>
            <label class="field">
                <span>Location</span>
                <input type="text" name="location" value="<?= e((string) $profile['location']) ?>" required maxlength="120">
            </label>
            <label class="field field--wide">
                <span>Roles line</span>
                <input type="text" name="roles" value="<?= e((string) $profile['roles']) ?>" required maxlength="255">
                <small>Shown beneath the name, e.g. “Web Developer, Digital Designer and Content Creator”.</small>
            </label>
            <label class="field field--wide">
                <span>Hero description</span>
                <textarea name="hero_description" rows="3" required><?= e((string) $profile['hero_description']) ?></textarea>
            </label>
        </div>

        <div class="media-field">
            <div class="media-field__preview media-field__preview--portrait">
                <?php if ($heroUrl): ?>
                    <img src="<?= e($heroUrl) ?>" alt="Current hero portrait">
                <?php else: ?>
                    <span class="media-placeholder">No image</span>
                <?php endif; ?>
            </div>
            <div class="media-field__controls">
                <label class="field">
                    <span>Replace hero portrait</span>
                    <input type="file" name="hero_image_file" accept="image/jpeg,image/png,image/webp">
                </label>
                <p class="hint">JPG, PNG or WebP, max <?= (int) env('MAX_UPLOAD_MB', 8) ?> MB. Uploads are resized (max 1920px) and re-compressed automatically.</p>
                <?php if ($heroUrl): ?>
                    <label class="check"><input type="checkbox" name="remove_hero_image" value="1"> Remove current hero image</label>
                <?php endif; ?>
            </div>
        </div>
    </section>

    <section class="form-section">
        <div class="form-section__head">
            <div>
                <h2>About section</h2>
                <p class="panel__sub">Credibility highlights and your story.</p>
            </div>
        </div>

        <div class="field-grid">
            <label class="field">
                <span>Education highlight</span>
                <input type="text" name="about_degree" value="<?= e((string) $profile['about_degree']) ?>" maxlength="255">
            </label>
            <label class="field">
                <span>Experience highlight</span>
                <input type="text" name="about_experience" value="<?= e((string) $profile['about_experience']) ?>" maxlength="255">
            </label>
            <label class="field">
                <span>Projects highlight</span>
                <input type="text" name="about_projects" value="<?= e((string) $profile['about_projects']) ?>" maxlength="255">
            </label>
            <label class="field">
                <span>Languages highlight</span>
                <input type="text" name="about_languages" value="<?= e((string) $profile['about_languages']) ?>" maxlength="255">
            </label>
            <label class="field field--wide">
                <span>Availability line</span>
                <input type="text" name="about_availability" value="<?= e((string) $profile['about_availability']) ?>" maxlength="255">
            </label>
            <label class="field field--wide">
                <span>About body</span>
                <textarea name="about_body" rows="9" required><?= e((string) $profile['about_body']) ?></textarea>
                <small>Separate paragraphs with a blank line. Basic line breaks are preserved.</small>
            </label>
        </div>

        <div class="media-field">
            <div class="media-field__preview media-field__preview--portrait">
                <?php if ($aboutUrl): ?>
                    <img src="<?= e($aboutUrl) ?>" alt="Current about photo">
                <?php else: ?>
                    <span class="media-placeholder">No image</span>
                <?php endif; ?>
            </div>
            <div class="media-field__controls">
                <label class="field">
                    <span>Replace about photo</span>
                    <input type="file" name="about_image_file" accept="image/jpeg,image/png,image/webp">
                </label>
                <p class="hint">JPG, PNG or WebP, max <?= (int) env('MAX_UPLOAD_MB', 8) ?> MB. Stored in <code>assets/pictures/</code>.</p>
                <?php if ($aboutUrl): ?>
                    <label class="check"><input type="checkbox" name="remove_about_image" value="1"> Remove current about image</label>
                <?php endif; ?>
            </div>
        </div>
    </section>

    <section class="form-section">
        <div class="form-section__head">
            <div>
                <h2>Contact details</h2>
                <p class="panel__sub">Used in the hero link row, contact panel and footer.</p>
            </div>
        </div>

        <div class="field-grid">
            <label class="field">
                <span>Email address</span>
                <input type="email" name="email" value="<?= e((string) $profile['email']) ?>" required maxlength="190">
            </label>
            <label class="field">
                <span>Phone number</span>
                <input type="text" name="phone" value="<?= e((string) $profile['phone']) ?>" required maxlength="60">
            </label>
            <label class="field">
                <span>LinkedIn URL</span>
                <input type="url" name="linkedin_url" value="<?= e((string) $profile['linkedin_url']) ?>" maxlength="255" placeholder="https://www.linkedin.com/in/...">
            </label>
            <label class="field">
                <span>GitHub URL</span>
                <input type="url" name="github_url" value="<?= e((string) $profile['github_url']) ?>" maxlength="255" placeholder="https://github.com/...">
            </label>
        </div>
    </section>

    <div class="form-actions">
        <button type="submit" class="btn btn--primary">Save changes</button>
        <a class="btn btn--ghost" href="<?= e(url('')) ?>" target="_blank" rel="noopener">Preview site ↗</a>
    </div>
</form>

<?php require __DIR__ . '/_footer.php'; ?>
