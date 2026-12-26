<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/config/bootstrap.php';
require_once dirname(__DIR__) . '/config/media.php';

if (is_admin_logged_in()) {
    redirect('admin/index.php');
}

$error = '';
$emailValue = '';

if (is_post()) {
    if (!verify_csrf()) {
        $error = 'Your session expired. Please refresh the page and try again.';
    } else {
        $email = post_str('email');
        $password = (string) ($_POST['password'] ?? '');
        $emailValue = $email;
        $ip = client_ip();
        $pdo = db();

        $pdo->exec('DELETE FROM login_attempts WHERE created_at < (NOW() - INTERVAL 1 DAY)');

        $failureStmt = $pdo->prepare(
            'SELECT COUNT(*) FROM login_attempts
             WHERE ip_address = ? AND success = 0 AND created_at > (NOW() - INTERVAL 15 MINUTE)'
        );
        $failureStmt->execute([$ip]);
        $failures = (int) $failureStmt->fetchColumn();

        if ($failures >= 6) {
            $error = 'Too many failed attempts. Please wait 15 minutes and try again.';
        } elseif ($email === '' || $password === '') {
            $error = 'Enter your email and password.';
        } else {
            $email = strtolower($email);
            $stmt = $pdo->prepare('SELECT id, email, password_hash FROM admins WHERE LOWER(email) = ? LIMIT 1');
            $stmt->execute([$email]);
            $admin = $stmt->fetch();
            $hash = is_array($admin) ? (string) $admin['password_hash'] : password_hash('dummy-password', PASSWORD_DEFAULT);
            $valid = is_array($admin) && password_verify($password, $hash);

            if ($valid) {
                $pdo->prepare('DELETE FROM login_attempts WHERE ip_address = ? AND success = 0')->execute([$ip]);
                $pdo->prepare('INSERT INTO login_attempts (ip_address, success) VALUES (?, 1)')->execute([$ip]);
                $pdo->prepare('UPDATE admins SET last_login_at = NOW() WHERE id = ?')->execute([(int) $admin['id']]);

                admin_login_session($admin);
                flash('success', 'Welcome back. You are signed in.');
                redirect('admin/index.php');
            }

            $pdo->prepare('INSERT INTO login_attempts (ip_address, success) VALUES (?, 0)')->execute([$ip]);
            $error = 'Invalid email or password.';
        }
    }
}

$flashes = get_flashes();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <title>Admin sign in · Zion Portfolio</title>
    <link rel="icon" href="<?= e(url('assets/favicon.svg')) ?>" type="image/svg+xml">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="<?= e(url('assets/css/admin.css')) ?>">
</head>
<body class="login-body">
<main class="login-shell">
    <div class="login-card">
        <a class="admin-brand admin-brand--center" href="<?= e(url('')) ?>">
            <span class="admin-brand__mark">TZ</span>
            <span class="admin-brand__text">
                <strong>Zion</strong>
                <small>Portfolio CMS</small>
            </span>
        </a>
        <h1>Admin sign in</h1>
        <p class="login-sub">Manage content, portfolio items and contact inquiries.</p>

        <?php foreach ($flashes as $flash): ?>
            <?php $type = in_array($flash['type'] ?? '', ['success', 'error', 'info', 'warning'], true) ? $flash['type'] : 'info'; ?>
            <div class="alert alert--<?= e($type) ?>" role="status"><?= e((string) ($flash['message'] ?? '')) ?></div>
        <?php endforeach; ?>

        <?php if ($error !== ''): ?>
            <div class="alert alert--error" role="alert"><?= e($error) ?></div>
        <?php endif; ?>

        <form method="post" action="<?= e(url('admin/login.php')) ?>" class="form-stack">
            <?= csrf_field() ?>
            <label class="field">
                <span>Email address</span>
                <input type="email" name="email" value="<?= e($emailValue) ?>" required autofocus autocomplete="username" maxlength="190">
            </label>
            <label class="field">
                <span>Password</span>
                <input type="password" name="password" required autocomplete="current-password">
            </label>
            <button type="submit" class="btn btn--primary btn--block">Sign in</button>
        </form>

        <p class="login-foot"><a href="<?= e(url('')) ?>">← Back to portfolio</a></p>
    </div>
</main>
</body>
</html>
