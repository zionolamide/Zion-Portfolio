<?php
declare(strict_types=1);

$pageTitle = 'Account';
$activeNav = 'account';
require __DIR__ . '/_auth.php';

$pdo = db();
$admin = find_admin();

if (!$admin) {
    redirect('admin/login.php');
}

if (is_post()) {
    require_csrf();

    if (post_str('action') === 'update_account') {
        $currentPassword = (string) ($_POST['current_password'] ?? '');
        $newEmail = strtolower(post_str('new_email'));
        $newPassword = (string) ($_POST['new_password'] ?? '');
        $confirmPassword = (string) ($_POST['confirm_password'] ?? '');
        $errors = [];

        if (!password_verify($currentPassword, (string) $admin['password_hash'])) {
            $errors[] = 'Your current password is incorrect.';
        }
        if ($newEmail === '' || !filter_var($newEmail, FILTER_VALIDATE_EMAIL)) {
            $errors[] = 'Enter a valid email address.';
        }
        if (mb_strlen($newEmail) > 190) {
            $errors[] = 'Email address is too long.';
        }

        $changingPassword = $newPassword !== '' || $confirmPassword !== '';
        if ($changingPassword) {
            if (strlen($newPassword) < 10) {
                $errors[] = 'The new password must be at least 10 characters long.';
            }
            if ($newPassword !== $confirmPassword) {
                $errors[] = 'The new password and confirmation do not match.';
            }
        }

        if ($errors) {
            foreach ($errors as $message) {
                flash('error', $message);
            }
            redirect('admin/account.php');
        }

        try {
            if ($changingPassword) {
                $pdo->prepare('UPDATE admins SET email = ?, password_hash = ? WHERE id = ?')
                    ->execute([$newEmail, password_hash($newPassword, PASSWORD_DEFAULT), (int) $admin['id']]);
            } else {
                $pdo->prepare('UPDATE admins SET email = ? WHERE id = ?')
                    ->execute([$newEmail, (int) $admin['id']]);
            }
        } catch (PDOException $exception) {
            error_log('Account update failed: ' . $exception->getMessage());
            flash('error', 'Could not save the account change. That email may already be in use.');
            redirect('admin/account.php');
        }

        $_SESSION['admin_email'] = $newEmail;
        if ($changingPassword) {
            session_regenerate_id(true);
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }

        flash('success', $changingPassword ? 'Email and password updated. Use the new password next time you sign in.' : 'Email address updated.');
        redirect('admin/account.php');
    }
}

require __DIR__ . '/_header.php';
?>

<div class="account-grid">
    <section class="panel">
        <div class="panel__head">
            <div>
                <h2>Account details</h2>
                <p class="panel__sub">There is one admin account. Changing these details updates your sign-in credentials.</p>
            </div>
        </div>

        <form method="post" action="<?= e(url('admin/account.php')) ?>" class="form-stack">
            <?= csrf_field() ?>

            <div class="field-grid">
                <label class="field field--wide">
                    <span>Email address</span>
                    <input type="email" name="new_email" value="<?= e((string) $admin['email']) ?>" required maxlength="190" autocomplete="username">
                </label>
                <label class="field field--wide">
                    <span>Current password <em class="optional">(required to save)</em></span>
                    <input type="password" name="current_password" required autocomplete="current-password">
                </label>
                <label class="field">
                    <span>New password <em class="optional">(optional)</em></span>
                    <input type="password" name="new_password" minlength="10" autocomplete="new-password" placeholder="At least 10 characters">
                </label>
                <label class="field">
                    <span>Confirm new password</span>
                    <input type="password" name="confirm_password" minlength="10" autocomplete="new-password">
                </label>
            </div>
            <p class="hint">Leave the new password fields empty to keep your current password. Changing the password signs out other sessions on your next request.</p>

            <div class="form-actions">
                <button type="submit" name="action" value="update_account" class="btn btn--primary btn--sm">Save account changes</button>
            </div>
        </form>
    </section>

    <section class="panel panel--info">
        <div class="panel__head">
            <div>
                <h2>Security notes</h2>
                <p class="panel__sub">What protects this admin panel.</p>
            </div>
        </div>
        <ul class="check-list">
            <li>Passwords stored with <code>password_hash()</code> / <code>password_verify()</code> (bcrypt/Argon).</li>
            <li>Session cookies are <code>HttpOnly</code>, <code>SameSite=Lax</code>, and <code>Secure</code> on HTTPS.</li>
            <li>Every form is protected by a per-session CSRF token.</li>
            <li>All database queries use PDO prepared statements.</li>
            <li>Uploads are validated by MIME type, extension and image structure, then resized and re-compressed.</li>
            <li>Six failed sign-ins from one IP lock login for 15 minutes.</li>
            <li>Sessions expire after 2 hours of inactivity.</li>
            <li><code>assets/</code> blocks script execution and directory listing; <code>config/</code> and <code>database/</code> are not web-accessible.</li>
        </ul>
        <p class="hint">Last sign-in: <?= e(format_datetime((string) ($admin['last_login_at'] ?? '')) ?: 'Not recorded') ?></p>
    </section>
</div>

<?php require __DIR__ . '/_footer.php'; ?>
