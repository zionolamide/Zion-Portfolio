<?php
declare(strict_types=1);

require_once __DIR__ . '/config/bootstrap.php';
require_once __DIR__ . '/config/media.php';

/* --------------------------------------------------------------------------
 * Contact form handler (PRG pattern)
 * ----------------------------------------------------------------------- */

if (is_post() && post_str('form') === 'contact') {
    $redirectTo = 'index.php#contact';
    $oldValues = [
        'name' => post_str('name'),
        'email' => post_str('email'),
        'message' => post_str('message'),
    ];

    if (!verify_csrf()) {
        flash('error', 'Your session expired. Please refresh the page and try again.');
        redirect($redirectTo);
    }

    // Honeypot: real visitors never fill this hidden field.
    if (post_str('website') !== '') {
        flash('success', 'Thanks! Your message has been sent.');
        redirect('index.php?contact=success#contact');
    }

    $errors = [];
    if (mb_strlen($oldValues['name']) < 2 || mb_strlen($oldValues['name']) > 100) {
        $errors[] = 'Please enter your name (2–100 characters).';
    }
    if ($oldValues['email'] === '' || !filter_var($oldValues['email'], FILTER_VALIDATE_EMAIL) || mb_strlen($oldValues['email']) > 190) {
        $errors[] = 'Please enter a valid email address.';
    }
    if (mb_strlen($oldValues['message']) < 10 || mb_strlen($oldValues['message']) > 5000) {
        $errors[] = 'Please write a message between 10 and 5,000 characters.';
    }

    if (!$errors) {
        $pdo = db();
        $ip = client_ip();
        $recentStmt = $pdo->prepare('SELECT COUNT(*) FROM inquiries WHERE ip_address = ? AND created_at > (NOW() - INTERVAL 10 MINUTE)');
        $recentStmt->execute([$ip]);
        if ((int) $recentStmt->fetchColumn() >= 5) {
            $errors[] = 'You have sent several messages recently. Please try again in a few minutes.';
        }
    }

    if ($errors) {
        $_SESSION['contact_old'] = $oldValues;
        flash('error', implode(' ', $errors));
        redirect($redirectTo);
    }

    try {
        $pdo = db();
        $stmt = $pdo->prepare(
            'INSERT INTO inquiries (name, email, message, ip_address, user_agent) VALUES (?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $oldValues['name'],
            $oldValues['email'],
            $oldValues['message'],
            client_ip(),
            mb_substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255),
        ]);

        if (filter_var(env('ENABLE_EMAIL', false), FILTER_VALIDATE_BOOLEAN)) {
            $to = trim((string) env('CONTACT_TO_EMAIL', ''));
            if ($to !== '' && filter_var($to, FILTER_VALIDATE_EMAIL)) {
                $from = str_replace(["\r", "\n"], '', trim((string) env('MAIL_FROM', 'no-reply@localhost')));
                $safeName = str_replace(["\r", "\n"], ' ', $oldValues['name']);
                $subject = 'New portfolio inquiry from ' . $safeName;
                $body = "New inquiry received on your portfolio website.\n\n"
                    . 'Name: ' . $oldValues['name'] . "\n"
                    . 'Email: ' . $oldValues['email'] . "\n\n"
                    . "Message:\n" . $oldValues['message'] . "\n";
                $headers = 'From: ' . $from . "\r\n"
                    . 'Reply-To: ' . $oldValues['email'] . "\r\n"
                    . "Content-Type: text/plain; charset=UTF-8\r\n"
                    . 'X-Mailer: PHP/' . PHP_VERSION;
                @mail($to, $subject, $body, $headers);
            }
        }
    } catch (Throwable $exception) {
        error_log('Contact form failed: ' . $exception->getMessage());
        $_SESSION['contact_old'] = $oldValues;
        flash('error', 'Something went wrong sending your message. Please email me directly instead.');
        redirect($redirectTo);
    }

    unset($_SESSION['contact_old']);
    flash('success', 'Thanks, ' . $oldValues['name'] . '! Your message has been sent — I will get back to you soon.');
    redirect('index.php?contact=success#contact');
}

$flashes = get_flashes();
$contactOld = $_SESSION['contact_old'] ?? ['name' => '', 'email' => '', 'message' => ''];
unset($_SESSION['contact_old']);
$contactOld = array_merge(['name' => '', 'email' => '', 'message' => ''], is_array($contactOld) ? $contactOld : []);

/* --------------------------------------------------------------------------
 * Load content
 * ----------------------------------------------------------------------- */

$pdo = db();
$profile = $pdo->query('SELECT * FROM profile WHERE id = 1')->fetch();
if (!$profile) {
    http_response_code(503);
    exit('This portfolio is not configured yet. Run the setup steps in the README.');
}

$skillGroups = $pdo->query('SELECT * FROM skill_groups ORDER BY sort_order ASC, id ASC')->fetchAll();
$services = $pdo->query('SELECT * FROM services WHERE is_visible = 1 ORDER BY sort_order ASC, id ASC')->fetchAll();
$experiences = $pdo->query('SELECT * FROM experiences ORDER BY sort_order ASC, id ASC')->fetchAll();
$education = $pdo->query('SELECT * FROM education ORDER BY sort_order ASC, id ASC')->fetchAll();
$portfolioItems = $pdo->query(
    'SELECT * FROM portfolio_items WHERE is_visible = 1 ORDER BY sort_order ASC, id DESC'
)->fetchAll();

$groups = ['web' => [], 'graphics' => [], 'video-social' => [], 'va-writing' => []];
foreach ($portfolioItems as $item) {
    $group = filter_group((string) $item['category']);
    if (isset($groups[$group])) {
        $groups[$group][] = $item;
    }
}

$filters = filter_definitions();
$counts = ['all' => count($portfolioItems)];
foreach ($groups as $groupKey => $groupItems) {
    $counts[$groupKey] = count($groupItems);
}

$heroImage = media_url((string) $profile['hero_image']);
$aboutImage = media_url((string) $profile['about_image']);
$email = (string) $profile['email'];
$phone = (string) $profile['phone'];
$phoneHref = 'tel:' . preg_replace('/[^0-9+]/', '', $phone);
$linkedin = safe_url((string) $profile['linkedin_url']);
$github = safe_url((string) $profile['github_url']);

$siteTitle = $profile['full_name'] . ' — ' . str_replace(' and ', ' & ', (string) $profile['roles']);
$metaDescription = (string) $profile['hero_description'];
$canonical = full_url('');
$ogImage = $heroImage ? full_url('media.php?f=' . rawurlencode((string) $profile['hero_image'])) : '';
$year = date('Y');

/* --------------------------------------------------------------------------
 * Inline SVG icons
 * ----------------------------------------------------------------------- */

function site_icon(string $name, int $size = 20): string
{
    static $paths = [
        'arrow' => '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
        'mail' => '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7.5 8 6 8-6"/>',
        'phone' => '<path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/>',
        'pin' => '<path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
        'linkedin' => '<path d="M6.5 9.5v8"/><circle cx="6.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/><path d="M11 17.5v-8m0 3.2c.6-2 1.8-3.2 3.6-3.2 2 0 3.4 1.4 3.4 4v4"/>',
        'github' => '<path d="M9 19c-4 1.2-4-2-6-2.5m12 5v-3.4c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.7 4.7 0 0 0-1.2-3.3 4.4 4.4 0 0 0-.1-3.3s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6 0C6.9 2.2 5.9 2.5 5.9 2.5a4.4 4.4 0 0 0-.1 3.3A4.7 4.7 0 0 0 4.6 9c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V22"/>',
        'check' => '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
        'code' => '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
        'pen' => '<path d="M4 20h4l10.5-10.5-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
        'video' => '<rect x="3" y="5" width="13" height="14" rx="3"/><path d="m16 10 5-3v10l-5-3"/>',
        'sparkle' => '<path d="m12 3 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z"/><path d="m19 16 .8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z"/>',
        'layout' => '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M9 9v11"/>',
        'cart' => '<path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.8a1.5 1.5 0 0 0 1.5-1.2L21 8H6"/><circle cx="10" cy="20" r="1"/><circle cx="17" cy="20" r="1"/>',
        'wrench' => '<path d="M14.5 6.5a4.5 4.5 0 0 0-6 6L3 18l3 3 5.5-5.5a4.5 4.5 0 0 0 6-6L14 13l-3-3 3.5-3.5Z"/>',
        'palette' => '<path d="M12 3a9 9 0 1 0 0 18h1.5a2 2 0 0 0 0-4H12a1.5 1.5 0 0 1 0-3h4a5 5 0 0 0 0-10 9 9 0 0 0-4-1Z"/><circle cx="7.5" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="10.5" cy="6.7" r="1" fill="currentColor" stroke="none"/><circle cx="15.5" cy="7.5" r="1" fill="currentColor" stroke="none"/>',
        'film' => '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
        'megaphone' => '<path d="M4 10v4a1 1 0 0 0 1 1h2l8 4V5L7 9H5a1 1 0 0 0-1 1Z"/><path d="M19 9a4 4 0 0 1 0 6"/><path d="M8 15v4"/>',
        'clipboard' => '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h6M9 18h4"/>',
        'bot' => '<rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01M9 16h6M2 13v2M22 13v2"/>',
        'graduation' => '<path d="m2 9 10-5 10 5-10 5L2 9Z"/><path d="M6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5"/>',
        'play' => '<path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor" stroke="none"/>',
        'quote' => '<path d="M9 7c-3 1-4 3.5-4 6.5V17h5v-5H7c0-1.8.7-3 2.5-3.7L9 7Zm10 0c-3 1-4 3.5-4 6.5V17h5v-5h-3c0-1.8.7-3 2.5-3.7L19 7Z"/>',
        'doc' => '<path d="M6 3h8l4 4v14H6V3Z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
        'globe' => '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.4 3.8 5.4 3.8 9s-1.3 6.6-3.8 9c-2.5-2.4-3.8-5.4-3.8-9S9.5 5.4 12 3Z"/>',
        'x' => '<path d="m5 5 14 14M19 5 5 19"/>',
        'instagram' => '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none"/>',
        'facebook' => '<path d="M14 8h3V4h-3a5 5 0 0 0-5 5v3H6v4h3v6h4v-6h3l1-4h-4V9a1 1 0 0 1 1-1Z"/>',
        'youtube' => '<rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="m10 9 5 3-5 3V9Z" fill="currentColor" stroke="none"/>',
    ];
    $inner = $paths[$name] ?? $paths['sparkle'];
    return '<svg class="icon" viewBox="0 0 24 24" width="' . $size . '" height="' . $size . '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' . $inner . '</svg>';
}

function platform_icon_name(string $slug): string
{
    return match ($slug) {
        'youtube' => 'youtube',
        'facebook' => 'facebook',
        'instagram' => 'instagram',
        'x' => 'x',
        'linkedin' => 'linkedin',
        default => 'globe',
    };
}

$serviceIcons = ['layout', 'code', 'wrench', 'palette', 'film', 'megaphone', 'clipboard'];
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?= e($siteTitle) ?></title>
    <meta name="description" content="<?= e($metaDescription) ?>">
    <meta name="author" content="<?= e((string) $profile['full_name']) ?>">
    <meta name="theme-color" content="#F7F7FA">
    <link rel="canonical" href="<?= e($canonical) ?>">

    <meta property="og:type" content="website">
    <meta property="og:title" content="<?= e($siteTitle) ?>">
    <meta property="og:description" content="<?= e($metaDescription) ?>">
    <meta property="og:url" content="<?= e($canonical) ?>">
    <meta property="og:site_name" content="<?= e((string) $profile['full_name']) ?>">
    <?php if ($ogImage !== ''): ?>
        <meta property="og:image" content="<?= e($ogImage) ?>">
    <?php endif; ?>
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="<?= e($siteTitle) ?>">
    <meta name="twitter:description" content="<?= e($metaDescription) ?>">

    <link rel="icon" href="<?= e(url('assets/favicon.svg')) ?>" type="image/svg+xml">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="<?= e(url('assets/css/site.css')) ?>">
    <script src="<?= e(url('assets/js/site.js')) ?>" defer></script>
</head>
<body class="site-body">
<a class="skip-link" href="#main">Skip to content</a>

<header class="site-header" data-site-header>
    <div class="container header-inner">
        <a class="brand" href="#home" aria-label="<?= e((string) $profile['full_name']) ?> — home">
            <span class="brand-mark" aria-hidden="true">TZ</span>
            <span class="brand-text">
                <strong><?= e((string) $profile['full_name']) ?></strong>
                <small>Web · Design · Content</small>
            </span>
        </a>

        <nav class="site-nav" id="site-nav" aria-label="Primary navigation">
            <a href="#work">Work</a>
            <a href="#about">About</a>
            <a href="#skills">Skills</a>
            <a href="#services">Services</a>
            <a href="#experience">Experience</a>
            <a href="#contact">Contact</a>
            <a class="btn btn--primary btn--sm" href="#contact">Let's talk</a>
        </nav>

        <button type="button" class="nav-toggle" aria-expanded="false" aria-controls="site-nav" aria-label="Open navigation menu" data-nav-toggle>
            <span></span><span></span><span></span>
        </button>
    </div>
</header>

<main id="main">

    <!-- HERO -->
    <section class="hero" id="home">
        <div class="hero-glow hero-glow--one" aria-hidden="true"></div>
        <div class="hero-glow hero-glow--two" aria-hidden="true"></div>
        <div class="container hero-grid">
            <div class="hero-copy">
                <p class="hero-badge"><span class="status-dot" aria-hidden="true"></span> Available for remote work &amp; freelance</p>
                <h1 class="hero-title"><?= e((string) $profile['full_name']) ?></h1>
                <p class="hero-roles"><?= e((string) $profile['roles']) ?></p>
                <p class="hero-desc"><?= e((string) $profile['hero_description']) ?></p>
                <p class="hero-location"><?= site_icon('pin', 18) ?><span><?= e((string) $profile['location']) ?></span></p>

                <div class="hero-actions">
                    <a class="btn btn--primary btn--lg" href="#work">View my work <?= site_icon('arrow', 18) ?></a>
                    <a class="btn btn--ghost btn--lg" href="#contact">Contact me</a>
                </div>

                <div class="hero-links" aria-label="Direct contact and social links">
                    <a class="hero-link" href="mailto:<?= e($email) ?>"><?= site_icon('mail', 17) ?><span><?= e($email) ?></span></a>
                    <a class="hero-link" href="<?= e($phoneHref) ?>"><?= site_icon('phone', 17) ?><span><?= e($phone) ?></span></a>
                    <?php if ($linkedin): ?>
                        <a class="hero-link" href="<?= e($linkedin) ?>" target="_blank" rel="noopener noreferrer"><?= site_icon('linkedin', 17) ?><span>LinkedIn</span></a>
                    <?php endif; ?>
                    <?php if ($github): ?>
                        <a class="hero-link" href="<?= e($github) ?>" target="_blank" rel="noopener noreferrer"><?= site_icon('github', 17) ?><span>GitHub</span></a>
                    <?php endif; ?>
                </div>

                <nav class="role-strip" aria-label="Jump to a role-specific view">
                    <span class="role-strip__label">Jump to a role</span>
                    <a class="role-chip" href="#web" data-role-link="web"><?= site_icon('code', 16) ?> Web Development <?= site_icon('arrow', 13) ?></a>
                    <a class="role-chip" href="#graphics" data-role-link="graphics"><?= site_icon('pen', 16) ?> Digital Design <?= site_icon('arrow', 13) ?></a>
                    <a class="role-chip" href="#video-social" data-role-link="video-social"><?= site_icon('video', 16) ?> Content Creation <?= site_icon('arrow', 13) ?></a>
                </nav>
            </div>

            <div class="hero-visual">
                <div class="hero-orbit" aria-hidden="true"></div>
                <div class="hero-portrait-card">
                    <?php if ($heroImage): ?>
                        <img src="<?= e($heroImage) ?>" alt="Portrait of <?= e((string) $profile['full_name']) ?>" width="1024" height="1024" fetchpriority="high">
                    <?php else: ?>
                        <div class="hero-portrait-fallback" aria-hidden="true"><span>TZ</span></div>
                    <?php endif; ?>

                    <div class="hero-float hero-float--top">
                        <span class="hero-float__icon"><?= site_icon('code', 18) ?></span>
                        <div><strong>4+ years</strong><small>Building for the web</small></div>
                    </div>
                    <div class="hero-float hero-float--bottom">
                        <span class="hero-float__icon"><?= site_icon('check', 18) ?></span>
                        <div><strong>20+ projects</strong><small>Nigeria · Germany · India</small></div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- ABOUT -->
    <section class="section band-white" id="about">
        <div class="container about-grid">
            <div class="about-visual reveal">
                <div class="about-photo-frame">
                    <?php if ($aboutImage): ?>
                        <img src="<?= e($aboutImage) ?>" alt="<?= e((string) $profile['full_name']) ?> — portrait" loading="lazy" width="1024" height="1280">
                    <?php else: ?>
                        <div class="hero-portrait-fallback" aria-hidden="true"><span>TZ</span></div>
                    <?php endif; ?>
                    <div class="about-location-badge"><?= site_icon('globe', 16) ?><span><?= e((string) $profile['location']) ?></span></div>
                </div>
            </div>

            <div class="about-copy">
                <div class="section-head section-head--left reveal">
                    <p class="eyebrow">About me</p>
                    <h2>A developer-designer who sees the whole picture.</h2>
                </div>

                <div class="about-body reveal">
                    <?= render_paragraphs((string) $profile['about_body']) ?>
                </div>

                <dl class="fact-grid reveal">
                    <div class="fact">
                        <dt>Education</dt>
                        <dd><?= site_icon('graduation', 18) ?><span><?= e((string) $profile['about_degree']) ?></span></dd>
                    </div>
                    <div class="fact">
                        <dt>Experience</dt>
                        <dd><?= site_icon('sparkle', 18) ?><span><?= e((string) $profile['about_experience']) ?></span></dd>
                    </div>
                    <div class="fact">
                        <dt>Projects</dt>
                        <dd><?= site_icon('globe', 18) ?><span><?= e((string) $profile['about_projects']) ?></span></dd>
                    </div>
                    <div class="fact">
                        <dt>Languages</dt>
                        <dd><?= site_icon('check', 18) ?><span><?= e((string) $profile['about_languages']) ?></span></dd>
                    </div>
                </dl>

                <p class="availability-pill reveal"><?= site_icon('check', 18) ?><span><?= e((string) $profile['about_availability']) ?></span></p>
            </div>
        </div>
    </section>

    <!-- SKILLS -->
    <section class="section" id="skills">
        <div class="container">
            <div class="section-head reveal">
                <div>
                    <p class="eyebrow">Skills &amp; tools</p>
                    <h2>A practical toolkit, from idea to launch.</h2>
                </div>
                <p class="section-head__sub">Ten focused skill groups spanning development, design, content, AI workflows and dependable digital support.</p>
            </div>

            <div class="skills-grid">
                <?php foreach ($skillGroups as $index => $group): ?>
                    <?php $groupItems = split_lines((string) $group['items']); ?>
                    <article class="skill-card reveal">
                        <div class="skill-card__top">
                            <span class="skill-card__num"><?= e(str_pad((string) ($index + 1), 2, '0', STR_PAD_LEFT)) ?></span>
                            <h3><?= e((string) $group['title']) ?></h3>
                        </div>
                        <ul class="skill-tags">
                            <?php foreach ($groupItems as $skill): ?>
                                <li><?= e($skill) ?></li>
                            <?php endforeach; ?>
                        </ul>
                    </article>
                <?php endforeach; ?>
            </div>
        </div>
    </section>

    <!-- SERVICES -->
    <section class="section band-white" id="services">
        <div class="container">
            <div class="section-head reveal">
                <div>
                    <p class="eyebrow">Services</p>
                    <h2>How I can help your business grow online.</h2>
                </div>
                <p class="section-head__sub">From a single landing page to ongoing content, design and digital support — pick what you need.</p>
            </div>

            <div class="services-grid">
                <?php foreach ($services as $index => $service): ?>
                    <?php $serviceIcon = $serviceIcons[$index % count($serviceIcons)]; ?>
                    <article class="service-card<?= $index === 0 ? ' service-card--featured' : '' ?> reveal">
                        <div class="service-card__top">
                            <span class="service-card__icon"><?= site_icon($serviceIcon, 22) ?></span>
                            <span class="service-card__num"><?= e(str_pad((string) ($index + 1), 2, '0', STR_PAD_LEFT)) ?></span>
                        </div>
                        <h3><?= e((string) $service['title']) ?></h3>
                        <p><?= e((string) $service['description']) ?></p>
                    </article>
                <?php endforeach; ?>
            </div>
        </div>
    </section>

    <!-- WORK / PORTFOLIO -->
    <section class="section" id="work">
        <div class="container">
            <div class="section-head reveal">
                <div>
                    <p class="eyebrow">Selected work</p>
                    <h2>Projects &amp; galleries.</h2>
                </div>
                <p class="section-head__sub">Live websites, design samples, video channels, social pages, writing and VA case studies. Filter by role to jump straight to what you need.</p>
            </div>

            <div class="filter-tabs reveal" role="group" aria-label="Filter projects by role">
                <?php foreach ($filters as $filterKey => $filterDef): ?>
                    <button type="button"
                            class="filter-tab<?= $filterKey === 'all' ? ' is-active' : '' ?>"
                            data-filter="<?= e($filterKey) ?>"
                            aria-pressed="<?= $filterKey === 'all' ? 'true' : 'false' ?>">
                        <?= e($filterDef['short']) ?>
                        <span class="filter-tab__count"><?= (int) ($counts[$filterKey] ?? 0) ?></span>
                    </button>
                <?php endforeach; ?>
            </div>

            <div class="work-groups" data-work-groups>
                <?php if ($groups['web']): ?>
                    <div class="work-group" data-group="web">
                        <div class="work-group__head reveal">
                            <h3>Websites &amp; web apps</h3>
                            <span><?= count($groups['web']) ?> project<?= count($groups['web']) === 1 ? '' : 's' ?></span>
                        </div>
                        <div class="work-grid work-grid--web">
                            <?php foreach ($groups['web'] as $item): ?>
                                <?php
                                $itemUrl = safe_url((string) ($item['url'] ?? ''));
                                $itemMedia = media_url((string) ($item['media_path'] ?? ''));
                                $itemDomain = $itemUrl ? link_domain($itemUrl) : '';
                                $itemTags = array_values(array_filter(array_map('trim', explode(',', (string) ($item['tags'] ?? '')))));
                                $isFeatured = (int) $item['is_featured'] === 1;
                                ?>
                                <article class="work-card work-card--web reveal<?= $isFeatured ? ' work-card--featured' : '' ?>">
                                    <div class="browser">
                                        <div class="browser__bar" aria-hidden="true">
                                            <span class="browser__dots"><i></i><i></i><i></i></span>
                                            <span class="browser__url"><?= site_icon('globe', 12) ?><span><?= e($itemDomain !== '' ? $itemDomain : 'project preview') ?></span></span>
                                            <?php if ($itemUrl): ?><span class="browser__ext"><?= site_icon('arrow', 13) ?></span><?php endif; ?>
                                        </div>
                                        <?php if ($itemUrl): ?>
                                            <a class="browser__viewport" href="<?= e($itemUrl) ?>" target="_blank" rel="noopener noreferrer" aria-label="Open <?= e((string) $item['title']) ?> in a new tab">
                                                <?php if ($itemMedia): ?>
                                                    <img class="preview-scroll" src="<?= e($itemMedia) ?>" alt="Preview of <?= e((string) $item['title']) ?>" loading="lazy">
                                                <?php else: ?>
                                                    <span class="preview-fallback"><strong><?= e((string) $item['title']) ?></strong><small><?= e($itemDomain) ?></small></span>
                                                <?php endif; ?>
                                                <span class="browser__hint">Hover to preview · Click to visit <?= site_icon('arrow', 13) ?></span>
                                            </a>
                                        <?php else: ?>
                                            <div class="browser__viewport">
                                                <?php if ($itemMedia): ?>
                                                    <img class="preview-scroll" src="<?= e($itemMedia) ?>" alt="Preview of <?= e((string) $item['title']) ?>" loading="lazy">
                                                <?php else: ?>
                                                    <span class="preview-fallback"><strong><?= e((string) $item['title']) ?></strong></span>
                                                <?php endif; ?>
                                            </div>
                                        <?php endif; ?>
                                    </div>
                                    <div class="work-card__body">
                                        <div class="work-card__meta">
                                            <span class="pill"><?= e(category_label((string) $item['category'])) ?></span>
                                            <?php if ($itemUrl): ?>
                                                <a class="ext-link" href="<?= e($itemUrl) ?>" target="_blank" rel="noopener noreferrer">Visit <?= e($itemDomain) ?> <?= site_icon('arrow', 14) ?></a>
                                            <?php endif; ?>
                                        </div>
                                        <h4><?= e((string) $item['title']) ?></h4>
                                        <?php if (trim((string) ($item['description'] ?? '')) !== ''): ?>
                                            <p><?= e((string) $item['description']) ?></p>
                                        <?php endif; ?>
                                        <?php if ($itemTags): ?>
                                            <ul class="tag-list">
                                                <?php foreach ($itemTags as $tag): ?><li><?= e($tag) ?></li><?php endforeach; ?>
                                            </ul>
                                        <?php endif; ?>
                                    </div>
                                </article>
                            <?php endforeach; ?>
                        </div>
                    </div>
                <?php endif; ?>

                <?php if ($groups['graphics']): ?>
                    <div class="work-group" data-group="graphics">
                        <div class="work-group__head reveal">
                            <h3>Digital design &amp; branding</h3>
                            <span><?= count($groups['graphics']) ?> project<?= count($groups['graphics']) === 1 ? '' : 's' ?></span>
                        </div>
                        <div class="work-grid work-grid--gallery">
                            <?php foreach ($groups['graphics'] as $item): ?>
                                <?php
                                $itemUrl = safe_url((string) ($item['url'] ?? ''));
                                $itemMedia = media_url((string) ($item['media_path'] ?? ''));
                                $itemTags = array_values(array_filter(array_map('trim', explode(',', (string) ($item['tags'] ?? '')))));
                                ?>
                                <article class="work-card work-card--graphic reveal">
                                    <?php if ($itemMedia): ?>
                                        <button type="button"
                                                class="gallery-media"
                                                data-lightbox
                                                data-lightbox-src="<?= e($itemMedia) ?>"
                                                data-lightbox-title="<?= e((string) $item['title']) ?>"
                                                data-lightbox-desc="<?= e((string) ($item['description'] ?? '')) ?>"
                                                aria-label="View <?= e((string) $item['title']) ?> larger">
                                            <img src="<?= e($itemMedia) ?>" alt="<?= e((string) $item['title']) ?>" loading="lazy">
                                            <span class="gallery-zoom"><?= site_icon('sparkle', 15) ?> View</span>
                                        </button>
                                    <?php else: ?>
                                        <div class="gallery-media gallery-media--empty"><span><?= e((string) $item['title']) ?></span></div>
                                    <?php endif; ?>
                                    <div class="work-card__body">
                                        <div class="work-card__meta">
                                            <span class="pill">Graphic Design</span>
                                            <?php if ($itemUrl): ?>
                                                <a class="ext-link" href="<?= e($itemUrl) ?>" target="_blank" rel="noopener noreferrer">View project <?= site_icon('arrow', 14) ?></a>
                                            <?php endif; ?>
                                        </div>
                                        <h4><?= e((string) $item['title']) ?></h4>
                                        <?php if (trim((string) ($item['description'] ?? '')) !== ''): ?>
                                            <p><?= e((string) $item['description']) ?></p>
                                        <?php endif; ?>
                                        <?php if ($itemTags): ?>
                                            <ul class="tag-list">
                                                <?php foreach ($itemTags as $tag): ?><li><?= e($tag) ?></li><?php endforeach; ?>
                                            </ul>
                                        <?php endif; ?>
                                    </div>
                                </article>
                            <?php endforeach; ?>
                        </div>
                    </div>
                <?php endif; ?>

                <?php if ($groups['video-social']): ?>
                    <div class="work-group" data-group="video-social">
                        <div class="work-group__head reveal">
                            <h3>Video channels &amp; social media</h3>
                            <span><?= count($groups['video-social']) ?> project<?= count($groups['video-social']) === 1 ? '' : 's' ?></span>
                        </div>
                        <div class="work-grid work-grid--social">
                            <?php foreach ($groups['video-social'] as $item): ?>
                                <?php
                                $itemUrl = safe_url((string) ($item['url'] ?? ''));
                                $itemTags = array_values(array_filter(array_map('trim', explode(',', (string) ($item['tags'] ?? '')))));
                                $platform = $itemUrl ? link_platform($itemUrl) : ['name' => 'Social', 'slug' => 'web'];
                                $platformIcon = platform_icon_name($platform['slug']);
                                $itemDomain = $itemUrl ? link_domain($itemUrl) : '';
                                ?>
                                <article class="work-card work-card--social reveal">
                                    <div class="social-banner platform--<?= e($platform['slug']) ?>">
                                        <span class="social-banner__icon"><?= site_icon($platformIcon, 24) ?></span>
                                        <span class="social-banner__platform"><?= e($platform['name']) ?></span>
                                        <span class="social-banner__handle"><?= e($itemDomain) ?></span>
                                    </div>
                                    <div class="work-card__body">
                                        <div class="work-card__meta">
                                            <span class="pill"><?= e($platform['name']) ?></span>
                                        </div>
                                        <h4><?= e((string) $item['title']) ?></h4>
                                        <?php if (trim((string) ($item['description'] ?? '')) !== ''): ?>
                                            <p><?= e((string) $item['description']) ?></p>
                                        <?php endif; ?>
                                        <?php if ($itemTags): ?>
                                            <ul class="tag-list">
                                                <?php foreach ($itemTags as $tag): ?><li><?= e($tag) ?></li><?php endforeach; ?>
                                            </ul>
                                        <?php endif; ?>
                                        <?php if ($itemUrl): ?>
                                            <a class="card-link" href="<?= e($itemUrl) ?>" target="_blank" rel="noopener noreferrer">
                                                <?= site_icon($platformIcon, 16) ?><span>Open <?= e($platform['name']) ?></span><?= site_icon('arrow', 14) ?>
                                            </a>
                                        <?php endif; ?>
                                    </div>
                                </article>
                            <?php endforeach; ?>
                        </div>
                    </div>
                <?php endif; ?>

                <?php if ($groups['va-writing']): ?>
                    <div class="work-group" data-group="va-writing">
                        <div class="work-group__head reveal">
                            <h3>Writing, virtual assistance &amp; admin</h3>
                            <span><?= count($groups['va-writing']) ?> project<?= count($groups['va-writing']) === 1 ? '' : 's' ?></span>
                        </div>
                        <div class="work-grid work-grid--text">
                            <?php foreach ($groups['va-writing'] as $item): ?>
                                <?php
                                $itemUrl = safe_url((string) ($item['url'] ?? ''));
                                $itemTags = array_values(array_filter(array_map('trim', explode(',', (string) ($item['tags'] ?? '')))));
                                $isWriting = (string) $item['category'] === 'writing';
                                $itemDomain = $itemUrl ? link_domain($itemUrl) : '';
                                ?>
                                <article class="work-card work-card--text reveal">
                                    <div class="text-card__icon"><?= site_icon($isWriting ? 'quote' : 'doc', 22) ?></div>
                                    <div class="work-card__body">
                                        <div class="work-card__meta">
                                            <span class="pill"><?= e($isWriting ? 'Writing' : 'Virtual Assistance') ?></span>
                                        </div>
                                        <h4><?= e((string) $item['title']) ?></h4>
                                        <?php if (trim((string) ($item['description'] ?? '')) !== ''): ?>
                                            <p><?= e((string) $item['description']) ?></p>
                                        <?php endif; ?>
                                        <?php if ($itemTags): ?>
                                            <ul class="tag-list">
                                                <?php foreach ($itemTags as $tag): ?><li><?= e($tag) ?></li><?php endforeach; ?>
                                            </ul>
                                        <?php endif; ?>
                                        <?php if ($itemUrl): ?>
                                            <a class="card-link" href="<?= e($itemUrl) ?>" target="_blank" rel="noopener noreferrer">
                                                <?= site_icon('arrow', 15) ?><span><?= $isWriting ? 'Read on ' : 'View ' ?><?= e($itemDomain) ?></span><?= site_icon('arrow', 13) ?>
                                            </a>
                                        <?php endif; ?>
                                    </div>
                                </article>
                            <?php endforeach; ?>
                        </div>
                    </div>
                <?php endif; ?>
            </div>

            <div class="work-empty<?= $portfolioItems ? '' : ' is-visible' ?>" data-work-empty <?= $portfolioItems ? 'hidden' : '' ?>>
                <strong>Nothing published in this view yet.</strong>
                <p>Try another role tab — or check back soon for new work.</p>
            </div>
        </div>
    </section>

    <!-- EXPERIENCE -->
    <section class="section band-white" id="experience">
        <div class="container">
            <div class="section-head reveal">
                <div>
                    <p class="eyebrow">Experience</p>
                    <h2>Where I've worked &amp; what I've built.</h2>
                </div>
                <p class="section-head__sub">Freelance and in-house roles across web development, design, content and digital operations.</p>
            </div>

            <ol class="timeline">
                <?php foreach ($experiences as $experience): ?>
                    <li class="timeline__item reveal">
                        <div class="timeline__marker" aria-hidden="true"><span></span></div>
                        <div class="timeline__period"><?= e((string) $experience['period_label']) ?></div>
                        <div class="timeline__card">
                            <div class="timeline__head">
                                <h3><?= e((string) $experience['role_title']) ?></h3>
                                <span class="timeline__company"><?= e((string) $experience['company']) ?></span>
                            </div>
                            <p><?= e((string) $experience['description']) ?></p>
                        </div>
                    </li>
                <?php endforeach; ?>
            </ol>
        </div>
    </section>

    <!-- EDUCATION -->
    <section class="section" id="education">
        <div class="container education-grid">
            <div class="section-head section-head--left reveal">
                <p class="eyebrow">Education</p>
                <h2>The foundation behind the work.</h2>
                <p class="section-head__sub">Formal computer science training, sharpened by years of hands-on client projects.</p>
            </div>

            <div class="education-cards">
                <?php foreach ($education as $entry): ?>
                    <article class="education-card reveal">
                        <div class="education-card__icon"><?= site_icon('graduation', 26) ?></div>
                        <div>
                            <span class="pill"><?= e(trim((string) $entry['period_label']) !== '' ? (string) $entry['period_label'] : 'Qualification') ?></span>
                            <h3><?= e((string) $entry['degree']) ?></h3>
                            <p class="education-card__inst"><?= e((string) $entry['institution']) ?></p>
                            <?php if (trim((string) $entry['details']) !== ''): ?>
                                <p class="education-card__details"><?= e((string) $entry['details']) ?></p>
                            <?php endif; ?>
                        </div>
                    </article>
                <?php endforeach; ?>
            </div>
        </div>
    </section>

    <!-- CONTACT -->
    <section class="section section--contact" id="contact">
        <div class="container">
            <div class="contact-shell reveal">
                <div class="contact-panel">
                    <p class="eyebrow eyebrow--light">Contact</p>
                    <h2>Have a project in mind? Let's build something great.</h2>
                    <p class="contact-panel__sub">Tell me about your website, brand or content goals — I usually reply within one business day.</p>

                    <ul class="contact-list">
                        <li>
                            <span class="contact-list__icon"><?= site_icon('mail', 18) ?></span>
                            <div><small>Email</small><a href="mailto:<?= e($email) ?>"><?= e($email) ?></a></div>
                        </li>
                        <li>
                            <span class="contact-list__icon"><?= site_icon('phone', 18) ?></span>
                            <div><small>Phone</small><a href="<?= e($phoneHref) ?>"><?= e($phone) ?></a></div>
                        </li>
                        <li>
                            <span class="contact-list__icon"><?= site_icon('pin', 18) ?></span>
                            <div><small>Location</small><span><?= e((string) $profile['location']) ?></span></div>
                        </li>
                    </ul>

                    <div class="contact-socials">
                        <?php if ($linkedin): ?>
                            <a class="social-pill" href="<?= e($linkedin) ?>" target="_blank" rel="noopener noreferrer"><?= site_icon('linkedin', 16) ?><span>LinkedIn</span><?= site_icon('arrow', 13) ?></a>
                        <?php endif; ?>
                        <?php if ($github): ?>
                            <a class="social-pill" href="<?= e($github) ?>" target="_blank" rel="noopener noreferrer"><?= site_icon('github', 16) ?><span>GitHub</span><?= site_icon('arrow', 13) ?></a>
                        <?php endif; ?>
                    </div>
                </div>

                <div class="contact-form-wrap">
                    <h3>Send a message</h3>

                    <?php foreach ($flashes as $flash): ?>
                        <?php $flashType = in_array($flash['type'] ?? '', ['success', 'error', 'info'], true) ? $flash['type'] : 'info'; ?>
                        <div class="form-alert form-alert--<?= e($flashType) ?>" role="<?= $flashType === 'error' ? 'alert' : 'status' ?>">
                            <?= e((string) ($flash['message'] ?? '')) ?>
                        </div>
                    <?php endforeach; ?>

                    <form method="post" action="<?= e(url('index.php')) ?>#contact" class="contact-form">
                        <input type="hidden" name="form" value="contact">
                        <?= csrf_field() ?>

                        <div class="hp-field" aria-hidden="true">
                            <label>Website <input type="text" name="website" tabindex="-1" autocomplete="off"></label>
                        </div>

                        <div class="field-row">
                            <label class="field">
                                <span>Your name</span>
                                <input type="text" name="name" value="<?= e((string) $contactOld['name']) ?>" required maxlength="100" autocomplete="name" placeholder="Your full name">
                            </label>
                            <label class="field">
                                <span>Email address</span>
                                <input type="email" name="email" value="<?= e((string) $contactOld['email']) ?>" required maxlength="190" autocomplete="email" placeholder="you@company.com">
                            </label>
                        </div>

                        <label class="field">
                            <span>Message</span>
                            <textarea name="message" rows="5" required minlength="10" maxlength="5000" placeholder="Tell me a little about your project, timeline and goals..."><?= e((string) $contactOld['message']) ?></textarea>
                        </label>

                        <button type="submit" class="btn btn--primary btn--lg btn--block">Send message <?= site_icon('arrow', 18) ?></button>
                        <p class="form-note">Your details are only used to reply to your inquiry. No spam, ever.</p>
                    </form>
                </div>
            </div>
        </div>
    </section>

</main>

<footer class="site-footer">
    <div class="container footer-inner">
        <div class="footer-brand">
            <a class="brand" href="#home" aria-label="<?= e((string) $profile['full_name']) ?> — back to top">
                <span class="brand-mark" aria-hidden="true">TZ</span>
                <span class="brand-text">
                    <strong><?= e((string) $profile['full_name']) ?></strong>
                    <small>Web · Design · Content</small>
                </span>
            </a>
            <p><?= e((string) $profile['roles']) ?></p>
        </div>

        <nav class="footer-nav" aria-label="Footer navigation">
            <a href="#work">Work</a>
            <a href="#about">About</a>
            <a href="#skills">Skills</a>
            <a href="#services">Services</a>
            <a href="#experience">Experience</a>
            <a href="#contact">Contact</a>
        </nav>

        <div class="footer-meta">
            <span>&copy; <?= e($year) ?> <?= e((string) $profile['full_name']) ?>. All rights reserved.</span>
            <a class="footer-admin" href="<?= e(url('admin/')) ?>">Admin</a>
        </div>
    </div>
</footer>

<!-- Lightbox for graphic design samples -->
<div class="lightbox" data-lightbox-modal hidden>
    <div class="lightbox__backdrop" data-lightbox-close></div>
    <figure class="lightbox__figure" role="dialog" aria-modal="true" aria-label="Enlarged project image">
        <button type="button" class="lightbox__close" data-lightbox-close aria-label="Close image viewer"><?= site_icon('x', 22) ?></button>
        <img src="" alt="" data-lightbox-img>
        <figcaption>
            <strong data-lightbox-caption></strong>
            <span data-lightbox-text></span>
        </figcaption>
    </figure>
</div>

</body>
</html>
