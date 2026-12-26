<?php
declare(strict_types=1);

/**
 * Zion Portfolio — schema + idempotent seed
 * Usage: php database/seed.php
 *
 * Creates the database (if missing), applies database/schema.sql and inserts
 * default content once. Re-running never duplicates rows and never overwrites
 * edits made in the admin panel (seed rows are keyed by unique seed_key).
 */

if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit("CLI only.\n");
}

require_once dirname(__DIR__) . '/config/bootstrap.php';

$host = (string) env('DB_HOST', '127.0.0.1');
$port = (string) env('DB_PORT', '3306');
$dbName = (string) env('DB_NAME', 'zion_portfolio');
$user = (string) env('DB_USER', 'root');
$pass = (string) env('DB_PASS', '');

if (!preg_match('/^[A-Za-z0-9_]+$/', $dbName)) {
    fwrite(STDERR, "Invalid DB_NAME. Use letters, numbers and underscores only.\n");
    exit(1);
}

$options = [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
];

try {
    $pdo = new PDO("mysql:host={$host};port={$port};dbname={$dbName};charset=utf8mb4", $user, $pass, $options);
} catch (PDOException $exception) {
    $unknownDb = (int) $exception->getCode() === 1049
        || stripos($exception->getMessage(), 'Unknown database') !== false;
    if (!$unknownDb) {
        fwrite(STDERR, "Database connection failed: {$exception->getMessage()}\n");
        exit(1);
    }
    try {
        $server = new PDO("mysql:host={$host};port={$port};charset=utf8mb4", $user, $pass, $options);
        $server->exec("CREATE DATABASE IF NOT EXISTS `{$dbName}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
        $pdo = new PDO("mysql:host={$host};port={$port};dbname={$dbName};charset=utf8mb4", $user, $pass, $options);
        echo "Created database `{$dbName}`.\n";
    } catch (Throwable $inner) {
        fwrite(STDERR, "Could not create database `{$dbName}`: {$inner->getMessage()}\n");
        exit(1);
    }
}

function run_sql_file(PDO $pdo, string $file): void
{
    $sql = file_get_contents($file);
    if ($sql === false) {
        throw new RuntimeException("Could not read {$file}");
    }
    $sql = preg_replace('/^\s*--.*$/m', '', $sql) ?? $sql;
    foreach (array_filter(array_map('trim', explode(';', $sql))) as $statement) {
        $pdo->exec($statement);
    }
}

run_sql_file($pdo, APP_ROOT . '/database/schema.sql');
echo "Schema ready.\n";

/* --------------------------------------------------------------------------
 * Profile
 * ----------------------------------------------------------------------- */

$aboutBody = <<<'TXT'
I'm Timehin Zion — a Lagos-based web developer, digital designer and content creator with 4+ years of experience turning ideas into polished digital experiences. I've delivered 20+ projects for clients in Nigeria, Germany and India, from business websites and web apps to brand identities, content and social media.

I studied Computer Science at Olusegun Agagu University of Science and Technology (OAUSTECH) and work comfortably in remote, async teams. Whether you need a website built, a brand refreshed or content that connects, I bring clear communication, dependable delivery and a sharp eye for detail.
TXT;

$profile = [
    'full_name' => 'Timehin Zion',
    'roles' => 'Web Developer, Digital Designer and Content Creator',
    'hero_description' => 'I build websites and web apps, design brands and create content that helps businesses grow online.',
    'location' => 'Lagos, Nigeria (Remote)',
    'email' => 'timehinzionolamide@gmail.com',
    'phone' => '+234 913 503 7695',
    'linkedin_url' => 'https://ng.linkedin.com/in/zion-olamide-zn679134',
    'github_url' => 'https://github.com/zionolamide',
    'hero_image' => 'assets/pictures/timehin-zion-portrait.jpg',
    'about_image' => 'assets/pictures/timehin-zion-about.jpg',
    'about_degree' => 'B.Sc. Computer Science — OAUSTECH',
    'about_experience' => '4+ years of experience',
    'about_projects' => '20+ delivered projects in Nigeria, Germany and India',
    'about_languages' => 'English — C2 proficiency',
    'about_availability' => 'Open to remote jobs, contracts and freelance projects.',
    'about_body' => $aboutBody,
];

/* --------------------------------------------------------------------------
 * Skills
 * ----------------------------------------------------------------------- */

$skillGroups = [
    [
        'seed_key' => 'skills-web',
        'title' => 'Web Development',
        'items' => "HTML5 & CSS3\nJavaScript (ES6+)\nReact\nNext.js\nPHP 8\nWordPress theme development\nResponsive, mobile-first UI\nAccessibility basics",
        'sort_order' => 1,
    ],
    [
        'seed_key' => 'skills-databases',
        'title' => 'Databases & APIs',
        'items' => "MySQL & MariaDB\nSupabase\nREST APIs\nPDO & prepared statements\nJSON data handling\nAuthentication & sessions",
        'sort_order' => 2,
    ],
    [
        'seed_key' => 'skills-cms',
        'title' => 'CMS & E-commerce',
        'items' => "WordPress\nWooCommerce\nElementor\nShopify\nProduct catalogues & checkout flows\nContent migration",
        'sort_order' => 3,
    ],
    [
        'seed_key' => 'skills-hosting',
        'title' => 'Hosting, Git & QA',
        'items' => "cPanel & hosting setup\nDNS & domain management\nSSL certificates\nWebsite migrations\nGit & GitHub\nVercel deployments\nTesting & QA checklists",
        'sort_order' => 4,
    ],
    [
        'seed_key' => 'skills-graphics',
        'title' => 'Graphic Design',
        'items' => "Brand identity\nLogo design\nFlyers & posters\nSocial media graphics\nMenu & print layouts\nCanva\nAdobe Photoshop",
        'sort_order' => 5,
    ],
    [
        'seed_key' => 'skills-video',
        'title' => 'Video & Motion',
        'items' => "Short-form video (Reels, TikTok, Shorts)\nAI video generation\nVideo editing & captions\nYouTube channel content\nMotion graphics",
        'sort_order' => 6,
    ],
    [
        'seed_key' => 'skills-content',
        'title' => 'Content & Social Media',
        'items' => "Content writing & blogging\nCopywriting\nSocial media management\nContent calendars\nCommunity engagement",
        'sort_order' => 7,
    ],
    [
        'seed_key' => 'skills-support',
        'title' => 'Digital Support & Admin',
        'items' => "Virtual assistance\nData entry & research\nCalendar & inbox management\nSOPs & documentation\nSpreadsheets & reporting",
        'sort_order' => 8,
    ],
    [
        'seed_key' => 'skills-ai',
        'title' => 'AI Tools',
        'items' => "Claude\nChatGPT\nAI video & voice tools\nPrompt engineering\nAI-assisted workflow automation",
        'sort_order' => 9,
    ],
    [
        'seed_key' => 'skills-languages',
        'title' => 'Languages',
        'items' => "English — C2 (proficient)\nClear written & verbal communication\nTechnical documentation",
        'sort_order' => 10,
    ],
];

/* --------------------------------------------------------------------------
 * Services
 * ----------------------------------------------------------------------- */

$services = [
    [
        'seed_key' => 'service-websites',
        'title' => 'Website Design & Development',
        'description' => 'Business websites, landing pages and portfolios built with WordPress, WooCommerce or custom code — responsive, fast and easy to manage.',
        'sort_order' => 1,
    ],
    [
        'seed_key' => 'service-webapps',
        'title' => 'Web Apps',
        'description' => 'Custom web applications with React, Next.js and Supabase — dashboards, forms, authentication and real-time data.',
        'sort_order' => 2,
    ],
    [
        'seed_key' => 'service-fixes-hosting',
        'title' => 'Fixes, Hosting & Migrations',
        'description' => 'Bug fixes, speed clean-ups, hosting setup, DNS, SSL certificates and safe moves between hosts or domains.',
        'sort_order' => 3,
    ],
    [
        'seed_key' => 'service-graphics',
        'title' => 'Graphic Design & Branding',
        'description' => 'Logos, brand identities, flyers, menus and social graphics that make your business look sharp and consistent.',
        'sort_order' => 4,
    ],
    [
        'seed_key' => 'service-video',
        'title' => 'Short-form & AI Video',
        'description' => 'Scroll-stopping short-form videos, AI-assisted video production and channel-ready edits for YouTube and social platforms.',
        'sort_order' => 5,
    ],
    [
        'seed_key' => 'service-content',
        'title' => 'Content Writing & Social Media',
        'description' => 'Clear website copy, articles, captions and content calendars — plus day-to-day social media management.',
        'sort_order' => 6,
    ],
    [
        'seed_key' => 'service-va',
        'title' => 'Virtual Assistance & Admin Support',
        'description' => 'Reliable remote support with research, documentation, scheduling, data entry and repeatable operating procedures.',
        'sort_order' => 7,
    ],
];

/* --------------------------------------------------------------------------
 * Experience (newest first)
 * ----------------------------------------------------------------------- */

$experiences = [
    [
        'seed_key' => 'exp-freelance',
        'role_title' => 'Web Developer, Digital Designer & Content Creator',
        'company' => 'Freelance',
        'period_label' => 'Jun 2023 – Present',
        'description' => 'Partner with businesses and founders to plan, design and build websites, web apps and brand assets. Manage projects end to end — from UI design and development to hosting, DNS, SSL and post-launch support.',
        'sort_order' => 1,
    ],
    [
        'seed_key' => 'exp-four-ventures',
        'role_title' => 'Digital & Creative Support',
        'company' => 'Four Ventures',
        'period_label' => 'Dec 2024 – Jun 2026',
        'description' => "Supported digital operations across the company's ventures — producing web content, graphics and social media assets while keeping publishing and admin workflows organised.",
        'sort_order' => 2,
    ],
    [
        'seed_key' => 'exp-fire9ja',
        'role_title' => 'Content Writer & Social Media',
        'company' => 'Fire9ja',
        'period_label' => 'Feb 2022 – Aug 2024',
        'description' => 'Wrote and published news and feature articles, managed social media updates and contributed visual content for the Fire9ja brand.',
        'sort_order' => 3,
    ],
    [
        'seed_key' => 'exp-ministry',
        'role_title' => 'IT & Digital Support',
        'company' => 'Ministry of Science and Technology, Lagos',
        'period_label' => 'Mar 2023 – Sep 2023',
        'description' => 'Supported digital documentation, IT tasks and day-to-day technology operations within the ministry.',
        'sort_order' => 4,
    ],
    [
        'seed_key' => 'exp-procrea8',
        'role_title' => 'Graphic Designer',
        'company' => 'Procrea8',
        'period_label' => 'Jan 2022 – Dec 2022',
        'description' => 'Designed logos, flyers, social media graphics and brand materials for clients, working from brief to final print-ready artwork.',
        'sort_order' => 5,
    ],
    [
        'seed_key' => 'exp-sogbadero',
        'role_title' => 'Graphic Designer & Content Creator',
        'company' => 'Sogbadero',
        'period_label' => 'Dec 2021 – Jul 2022',
        'description' => 'Created campaign flyers, social media designs and promotional content for the Sogbadero brand.',
        'sort_order' => 6,
    ],
];

/* --------------------------------------------------------------------------
 * Education
 * ----------------------------------------------------------------------- */

$education = [
    [
        'seed_key' => 'edu-oaustech',
        'degree' => 'B.Sc. Computer Science',
        'institution' => 'Olusegun Agagu University of Science and Technology (OAUSTECH)',
        'period_label' => '',
        'details' => 'Bachelor of Science in Computer Science — coursework across software development, databases, networking and computing fundamentals.',
        'sort_order' => 1,
    ],
];

/* --------------------------------------------------------------------------
 * Portfolio items
 * Columns: seed_key, title, category, description, url, media_path, tags,
 *          is_featured, is_visible, needs_url, sort_order
 * ----------------------------------------------------------------------- */

$portfolio = [
    // Live websites & web apps
    [
        'web-wedding-rsvp',
        'Wedding RSVP & Guest Management App',
        'web',
        "A live RSVP and guest-management web app for King David & Esther's wedding — designed for a smooth guest experience on every screen.",
        'https://king-david-wed-esther.vercel.app',
        'assets/previews/king-david-wed-esther.svg',
        'Web App, RSVP, Vercel',
        1,
        1,
        0,
        1,
    ],
    [
        'web-jobverify',
        'JobVerify AI',
        'github',
        'A job-verification web app built with React and the Claude API to help users check opportunities with AI-assisted research.',
        'https://github.com/zionolamide',
        'assets/previews/jobverify-ai.svg',
        'React, Claude API, AI',
        1,
        1,
        1,
        2,
    ],
    [
        'web-brand-for-you',
        'Brand For You',
        'web',
        'A conversion-focused website for Brand For You, a brand and digital solutions company serving clients in India.',
        'https://brandforyou.in',
        'assets/previews/brand-for-you.svg',
        'Website, Branding, India',
        1,
        1,
        0,
        3,
    ],
    [
        'web-schoozy',
        'Schoozy Infotech',
        'web',
        'Corporate website for Schoozy Infotech, an education technology company — clear service pages and a mobile-first layout.',
        'https://schoozy.in',
        'assets/previews/schoozy-infotech.svg',
        'Website, EdTech, India',
        0,
        1,
        0,
        4,
    ],
    [
        'web-pant-project',
        'The Pant Project',
        'web',
        'E-commerce storefront for a made-to-measure trousers brand, focused on product discovery and a smooth shopping flow.',
        'https://pantproject.com',
        'assets/previews/the-pant-project.svg',
        'E-commerce, WooCommerce, Retail',
        0,
        1,
        0,
        5,
    ],

    // Writing
    [
        'writing-fire9ja',
        'Fire9ja — Author Archive',
        'writing',
        'Published articles, news stories and feature writing for Fire9ja — browse the full author archive online.',
        'https://fire9ja.com/author/zion2024/',
        null,
        'Writing, Blogging, Editorial',
        0,
        1,
        0,
        10,
    ],

    // AI video channels
    [
        'video-weareuno',
        'We Are Uno — AI Music Channel',
        'video_social',
        'AI-powered music channel — concept, visuals and short-form video content built for YouTube.',
        'https://www.youtube.com/@weareuno-music',
        null,
        'YouTube, AI Music, Video',
        1,
        1,
        0,
        20,
    ],
    [
        'video-learn-with-flix',
        'Learn With Flix — AI Video Channel',
        'video_social',
        'Educational AI video content — scripts, visuals and edits designed for engaging short-form learning.',
        'https://www.youtube.com/@learn-with-flix',
        null,
        'YouTube, AI Video, Education',
        0,
        1,
        0,
        21,
    ],
    [
        'video-legacy-uno',
        'Uno Music — legacy short link (needs direct URL)',
        'video_social',
        'Legacy short URL kept for reference only. Replace it with the channel\'s direct URL or delete this draft.',
        'https://shorturl.at/DljTv',
        null,
        'Needs direct URL',
        0,
        0,
        1,
        22,
    ],
    [
        'video-legacy-flix',
        'Learn With Flix — legacy short link (needs direct URL)',
        'video_social',
        'Legacy short URL kept for reference only. Replace it with the channel\'s direct URL or delete this draft.',
        'https://shorturl.at/1Ryvw',
        null,
        'Needs direct URL',
        0,
        0,
        1,
        23,
    ],

    // Social media pages
    [
        'social-iamfestusobk',
        'Festus OBK — Facebook Page',
        'video_social',
        'Social media content and page support for Festus OBK on Facebook.',
        'https://www.facebook.com/Iamfestusobk',
        null,
        'Facebook, Social Media',
        0,
        1,
        0,
        24,
    ],
    [
        'social-gsfiteosustech',
        'GSF ITEOS USTECH — Facebook',
        'video_social',
        'Social media content and community updates for GSF ITEOS USTECH.',
        'https://www.facebook.com/gsfiteosustech',
        null,
        'Facebook, Content',
        0,
        1,
        0,
        25,
    ],
    [
        'social-gsf-zionhill',
        'GSF Zion Hill — Instagram',
        'video_social',
        'Instagram content and visual storytelling for GSF Zion Hill.',
        'https://www.instagram.com/gsf_zionhill?igsh=YzljYTk1ODg3Zg==',
        null,
        'Instagram, Graphics',
        0,
        1,
        0,
        26,
    ],
    [
        'social-fire9info',
        'Fire9 Info — X',
        'video_social',
        'News and information updates published on X for Fire9.',
        'https://x.com/Fire9Info',
        null,
        'X, Social Media',
        0,
        1,
        0,
        27,
    ],
    [
        'social-fire9ja-fb',
        'Fire9ja — Facebook',
        'video_social',
        'The Fire9ja Facebook page — news, entertainment and community content.',
        'https://www.facebook.com/p/Fire9ja-61560246290010/?wtsid=rdr_0gJYiZgOKsfirLNdA&refsrc=deprecated',
        null,
        'Facebook, Media',
        0,
        1,
        0,
        28,
    ],
    [
        'social-caydenmiles',
        'Cayden Miles Blog — Instagram',
        'video_social',
        'Blog-style Instagram content and visual posts for Cayden Miles.',
        'https://www.instagram.com/caydenmilesblog/',
        null,
        'Instagram, Blog',
        0,
        1,
        0,
        29,
    ],
    [
        'social-profile-100092112635174',
        'Client Facebook Profile',
        'video_social',
        'Social media content and profile management support on Facebook.',
        'https://www.facebook.com/profile.php?id=100092112635174',
        null,
        'Facebook, Social Media',
        0,
        1,
        0,
        30,
    ],

    // Curated graphic design samples (all other local graphics stay hidden drafts)
    [
        'graphics-food-palace',
        'Food Palace — Menu Design',
        'graphics',
        'Restaurant menu design for Food Palace with bold typography and appetising dish photography.',
        null,
        'assets/graphics/food-palace-menu.jpg',
        'Menu Design, Print, Branding',
        0,
        1,
        0,
        40,
    ],
    [
        'graphics-dg-consult',
        'D&G Consult — Logo & Brand Mark',
        'graphics',
        'Agriculture consultancy logo combining a tractor mark with a confident wordmark and tagline.',
        null,
        'assets/graphics/dg-consult-logo.jpg',
        'Logo, Brand Identity',
        0,
        1,
        0,
        41,
    ],
    [
        'graphics-keynest-realty',
        'Keynest Realty — Real Estate Promo',
        'graphics',
        'Social media promo for a luxury real estate listing, designed with bold pricing and feature highlights.',
        null,
        'assets/graphics/keynest-realty-flyer.jpg',
        'Social Graphic, Real Estate',
        0,
        1,
        0,
        42,
    ],
    [
        'graphics-techmorph',
        'Techmorph Technology — Logo Design',
        'graphics',
        'Modern technology logo with a circuit-inspired monogram on a dark canvas.',
        null,
        'assets/graphics/techmorph-logo.jpg',
        'Logo, Technology',
        0,
        1,
        0,
        43,
    ],
    [
        'graphics-luxeskin',
        'LuxeSkin — Spa & Beauty Logo',
        'graphics',
        'Elegant beauty salon identity pairing a soft botanical mark with refined serif lettering.',
        null,
        'assets/graphics/luxeskin-logo.jpg',
        'Logo, Beauty',
        0,
        1,
        0,
        44,
    ],
    [
        'graphics-ingoude',
        'Ingoude Kitchen — Restaurant Logo',
        'graphics',
        'Restaurant logo with a bold wordmark and a warm, playful food motif.',
        null,
        'assets/graphics/ingoude-kitchen-logo.jpg',
        'Logo, Restaurant',
        0,
        1,
        0,
        45,
    ],

    // Virtual assistance case studies
    [
        'va-executive-admin',
        'Executive Admin & Operations Workbooks',
        'va',
        'Built practical workbooks for budgeting, cost tracking, scheduling and multi-venture operations — structured for busy executives and small teams.',
        null,
        null,
        'Spreadsheets, Operations, Reporting',
        0,
        1,
        0,
        50,
    ],
    [
        'va-sop-docs',
        'SOPs & Onboarding Documentation',
        'va',
        'Clear standard operating procedures, checklists and onboarding guides that keep teams consistent and make handovers painless.',
        null,
        null,
        'Documentation, SOP, Onboarding',
        0,
        1,
        0,
        51,
    ],
    [
        'va-crm-onboarding',
        'CRM & Client Onboarding Automation',
        'va',
        'Designed repeatable onboarding flows and client tracking templates to organise follow-ups, documents and handoffs.',
        null,
        null,
        'CRM, Workflow, Admin',
        0,
        1,
        0,
        52,
    ],
    [
        'va-research',
        'Market Intelligence & Research Briefs',
        'va',
        'Structured research briefings and weekly update decks that turn scattered information into decision-ready summaries.',
        null,
        null,
        'Research, Briefings, Presentations',
        0,
        1,
        0,
        53,
    ],
];

/* --------------------------------------------------------------------------
 * Insert everything inside a transaction (idempotent via INSERT IGNORE)
 * ----------------------------------------------------------------------- */

$pdo->beginTransaction();
try {
    $counts = [
        'profile' => 0,
        'admin' => 0,
        'skills' => 0,
        'services' => 0,
        'experiences' => 0,
        'education' => 0,
        'portfolio' => 0,
    ];

    // Admin: only created when no admin exists yet.
    $adminCount = (int) $pdo->query('SELECT COUNT(*) FROM admins')->fetchColumn();
    if ($adminCount === 0) {
        $adminEmail = trim((string) env('ADMIN_EMAIL', ''));
        $adminPassword = (string) env('ADMIN_PASSWORD', '');
        if ($adminEmail === '' || !filter_var($adminEmail, FILTER_VALIDATE_EMAIL)) {
            throw new RuntimeException('Set ADMIN_EMAIL to a valid email address in .env before seeding.');
        }
        if (strlen($adminPassword) < 8) {
            throw new RuntimeException('Set ADMIN_PASSWORD (at least 8 characters) in .env before seeding.');
        }
        $stmt = $pdo->prepare('INSERT INTO admins (email, password_hash) VALUES (?, ?)');
        $stmt->execute([$adminEmail, password_hash($adminPassword, PASSWORD_DEFAULT)]);
        $counts['admin'] = 1;
    }

    // Profile
    $stmt = $pdo->prepare(
        'INSERT IGNORE INTO profile
            (id, full_name, roles, hero_description, location, email, phone, linkedin_url, github_url,
             hero_image, about_image, about_degree, about_experience, about_projects, about_languages,
             about_availability, about_body)
         VALUES
            (1, :full_name, :roles, :hero_description, :location, :email, :phone, :linkedin_url, :github_url,
             :hero_image, :about_image, :about_degree, :about_experience, :about_projects, :about_languages,
             :about_availability, :about_body)'
    );
    $stmt->execute([
        ':full_name' => $profile['full_name'],
        ':roles' => $profile['roles'],
        ':hero_description' => $profile['hero_description'],
        ':location' => $profile['location'],
        ':email' => $profile['email'],
        ':phone' => $profile['phone'],
        ':linkedin_url' => $profile['linkedin_url'],
        ':github_url' => $profile['github_url'],
        ':hero_image' => $profile['hero_image'],
        ':about_image' => $profile['about_image'],
        ':about_degree' => $profile['about_degree'],
        ':about_experience' => $profile['about_experience'],
        ':about_projects' => $profile['about_projects'],
        ':about_languages' => $profile['about_languages'],
        ':about_availability' => $profile['about_availability'],
        ':about_body' => $profile['about_body'],
    ]);
    $counts['profile'] = $stmt->rowCount();

    // Skill groups
    $stmt = $pdo->prepare('INSERT IGNORE INTO skill_groups (seed_key, title, items, sort_order) VALUES (?, ?, ?, ?)');
    foreach ($skillGroups as $row) {
        $stmt->execute([$row['seed_key'], $row['title'], $row['items'], $row['sort_order']]);
        $counts['skills'] += $stmt->rowCount();
    }

    // Services
    $stmt = $pdo->prepare(
        'INSERT IGNORE INTO services (seed_key, title, description, sort_order, is_visible)
         VALUES (?, ?, ?, ?, 1)'
    );
    foreach ($services as $row) {
        $stmt->execute([$row['seed_key'], $row['title'], $row['description'], $row['sort_order']]);
        $counts['services'] += $stmt->rowCount();
    }

    // Experience
    $stmt = $pdo->prepare(
        'INSERT IGNORE INTO experiences (seed_key, role_title, company, period_label, description, sort_order)
         VALUES (?, ?, ?, ?, ?, ?)'
    );
    foreach ($experiences as $row) {
        $stmt->execute([
            $row['seed_key'],
            $row['role_title'],
            $row['company'],
            $row['period_label'],
            $row['description'],
            $row['sort_order'],
        ]);
        $counts['experiences'] += $stmt->rowCount();
    }

    // Education
    $stmt = $pdo->prepare(
        'INSERT IGNORE INTO education (seed_key, degree, institution, period_label, details, sort_order)
         VALUES (?, ?, ?, ?, ?, ?)'
    );
    foreach ($education as $row) {
        $stmt->execute([
            $row['seed_key'],
            $row['degree'],
            $row['institution'],
            $row['period_label'],
            $row['details'],
            $row['sort_order'],
        ]);
        $counts['education'] += $stmt->rowCount();
    }

    // Portfolio
    $stmt = $pdo->prepare(
        'INSERT IGNORE INTO portfolio_items
            (seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order)
         VALUES
            (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    foreach ($portfolio as $row) {
        $stmt->execute($row);
        $counts['portfolio'] += $stmt->rowCount();
    }

    $pdo->commit();
} catch (Throwable $exception) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    fwrite(STDERR, 'Seeding failed: ' . $exception->getMessage() . PHP_EOL);
    exit(1);
}

echo "Seed complete (new rows — existing rows are never overwritten):\n";
foreach ($counts as $label => $count) {
    echo sprintf("  %-12s %d\n", $label, $count);
}
if ($counts['admin'] === 0) {
    echo "Admin account already exists — password left unchanged.\n";
}
echo "Next step: php database/sync-assets.php\n";
