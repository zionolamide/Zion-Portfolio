<?php
declare(strict_types=1);

require_once dirname(__DIR__) . '/config/bootstrap.php';
require_once dirname(__DIR__) . '/config/media.php';

if (!is_post()) {
    redirect('admin/index.php');
}
require_csrf();

unset($_SESSION['admin_id'], $_SESSION['admin_email'], $_SESSION['last_activity']);
session_regenerate_id(true);
unset($_SESSION['csrf_token']);
$_SESSION['csrf_token'] = bin2hex(random_bytes(32));

flash('info', 'You have been signed out.');
redirect('admin/login.php');
