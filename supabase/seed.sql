-- ============================================================================
-- Zion Portfolio — Supabase seed data (idempotent)
-- Generated from data/seed.json. Run AFTER supabase/schema.sql.
-- Includes only seeded content (no scanned private/draft flyers).
-- ============================================================================

begin;

-- Profile
insert into public.profile (id, full_name, roles, hero_description, location, email, phone, linkedin_url, github_url, hero_image, about_image, about_degree, about_experience, about_projects, about_languages, about_availability, about_body)
values (1, 'Timehin Zion', 'Web Developer, Digital Designer and Content Creator', 'I build websites and web apps, design brands and create content that helps businesses grow online.', 'Lagos, Nigeria (Remote)', 'timehinzionolamide@gmail.com', '+234 913 503 7695', 'https://ng.linkedin.com/in/zion-olamide-zn679134', 'https://github.com/zionolamide', 'assets/pictures/timehin-zion-portrait.jpg', 'assets/pictures/timehin-zion-about.jpg', 'B.Sc. Computer Science — OAUSTECH', '4+ years of experience', '20+ delivered projects in Nigeria, Germany and India', 'English — C2 proficiency', 'Open to remote jobs, contracts and freelance projects.', 'I''m Timehin Zion — a Lagos-based web developer, digital designer and content creator with 4+ years of experience turning ideas into polished digital experiences. I''ve delivered 20+ projects for clients in Nigeria, Germany and India, from business websites and web apps to brand identities, content and social media.

I studied Computer Science at Olusegun Agagu University of Science and Technology (OAUSTECH) and work comfortably in remote, async teams. Whether you need a website built, a brand refreshed or content that connects, I bring clear communication, dependable delivery and a sharp eye for detail.')
on conflict (id) do nothing;

-- Skill groups
insert into public.skill_groups (id, title, items, sort_order) values (1, 'Web Development', 'HTML5 & CSS3
JavaScript (ES6+)
React
Next.js
PHP 8
WordPress theme development
Responsive, mobile-first UI
Accessibility basics', 1) on conflict (id) do nothing;
insert into public.skill_groups (id, title, items, sort_order) values (2, 'Databases & APIs', 'MySQL & MariaDB
Supabase
REST APIs
PDO & prepared statements
JSON data handling
Authentication & sessions', 2) on conflict (id) do nothing;
insert into public.skill_groups (id, title, items, sort_order) values (3, 'CMS & E-commerce', 'WordPress
WooCommerce
Elementor
Shopify
Product catalogues & checkout flows
Content migration', 3) on conflict (id) do nothing;
insert into public.skill_groups (id, title, items, sort_order) values (4, 'Hosting, Git & QA', 'cPanel & hosting setup
DNS & domain management
SSL certificates
Website migrations
Git & GitHub
Vercel deployments
Testing & QA checklists', 4) on conflict (id) do nothing;
insert into public.skill_groups (id, title, items, sort_order) values (5, 'Graphic Design', 'Brand identity
Logo design
Flyers & posters
Social media graphics
Menu & print layouts
Canva
Adobe Photoshop', 5) on conflict (id) do nothing;
insert into public.skill_groups (id, title, items, sort_order) values (6, 'Video & Motion', 'Short-form video (Reels, TikTok, Shorts)
AI video generation
Video editing & captions
YouTube channel content
Motion graphics', 6) on conflict (id) do nothing;
insert into public.skill_groups (id, title, items, sort_order) values (7, 'Content & Social Media', 'Content writing & blogging
Copywriting
Social media management
Content calendars
Community engagement', 7) on conflict (id) do nothing;
insert into public.skill_groups (id, title, items, sort_order) values (8, 'Digital Support & Admin', 'Virtual assistance
Data entry & research
Calendar & inbox management
SOPs & documentation
Spreadsheets & reporting', 8) on conflict (id) do nothing;
insert into public.skill_groups (id, title, items, sort_order) values (9, 'AI Tools', 'Claude
ChatGPT
AI video & voice tools
Prompt engineering
AI-assisted workflow automation', 9) on conflict (id) do nothing;
insert into public.skill_groups (id, title, items, sort_order) values (10, 'Languages', 'English — C2 (proficient)
Clear written & verbal communication
Technical documentation', 10) on conflict (id) do nothing;

-- Services
insert into public.services (id, title, description, sort_order, is_visible) values (1, 'Website Design & Development', 'Business websites, landing pages and portfolios built with WordPress, WooCommerce or custom code — responsive, fast and easy to manage.', 1, true) on conflict (id) do nothing;
insert into public.services (id, title, description, sort_order, is_visible) values (2, 'Web Apps', 'Custom web applications with React, Next.js and Supabase — dashboards, forms, authentication and real-time data.', 2, true) on conflict (id) do nothing;
insert into public.services (id, title, description, sort_order, is_visible) values (3, 'Fixes, Hosting & Migrations', 'Bug fixes, speed clean-ups, hosting setup, DNS, SSL certificates and safe moves between hosts or domains.', 3, true) on conflict (id) do nothing;
insert into public.services (id, title, description, sort_order, is_visible) values (4, 'Graphic Design & Branding', 'Logos, brand identities, flyers, menus and social graphics that make your business look sharp and consistent.', 4, true) on conflict (id) do nothing;
insert into public.services (id, title, description, sort_order, is_visible) values (5, 'Short-form & AI Video', 'Scroll-stopping short-form videos, AI-assisted video production and channel-ready edits for YouTube and social platforms.', 5, true) on conflict (id) do nothing;
insert into public.services (id, title, description, sort_order, is_visible) values (6, 'Content Writing & Social Media', 'Clear website copy, articles, captions and content calendars — plus day-to-day social media management.', 6, true) on conflict (id) do nothing;
insert into public.services (id, title, description, sort_order, is_visible) values (7, 'Virtual Assistance & Admin Support', 'Reliable remote support with research, documentation, scheduling, data entry and repeatable operating procedures.', 7, true) on conflict (id) do nothing;

-- Experience
insert into public.experiences (id, role_title, company, period_label, description, sort_order) values (1, 'Web Developer, Digital Designer & Content Creator', 'Freelance', 'Jun 2023 – Present', 'Partner with businesses and founders to plan, design and build websites, web apps and brand assets. Manage projects end to end — from UI design and development to hosting, DNS, SSL and post-launch support.', 1) on conflict (id) do nothing;
insert into public.experiences (id, role_title, company, period_label, description, sort_order) values (2, 'Digital & Creative Support', 'Four Ventures', 'Dec 2024 – Jun 2026', 'Supported digital operations across the company''s ventures — producing web content, graphics and social media assets while keeping publishing and admin workflows organised.', 2) on conflict (id) do nothing;
insert into public.experiences (id, role_title, company, period_label, description, sort_order) values (3, 'Content Writer & Social Media', 'Fire9ja', 'Feb 2022 – Aug 2024', 'Wrote and published news and feature articles, managed social media updates and contributed visual content for the Fire9ja brand.', 3) on conflict (id) do nothing;
insert into public.experiences (id, role_title, company, period_label, description, sort_order) values (4, 'IT & Digital Support', 'Ministry of Science and Technology, Lagos', 'Mar 2023 – Sep 2023', 'Supported digital documentation, IT tasks and day-to-day technology operations within the ministry.', 4) on conflict (id) do nothing;
insert into public.experiences (id, role_title, company, period_label, description, sort_order) values (5, 'Graphic Designer', 'Procrea8', 'Jan 2022 – Dec 2022', 'Designed logos, flyers, social media graphics and brand materials for clients, working from brief to final print-ready artwork.', 5) on conflict (id) do nothing;
insert into public.experiences (id, role_title, company, period_label, description, sort_order) values (6, 'Graphic Designer & Content Creator', 'Sogbadero', 'Dec 2021 – Jul 2022', 'Created campaign flyers, social media designs and promotional content for the Sogbadero brand.', 6) on conflict (id) do nothing;

-- Education
insert into public.education (id, degree, institution, period_label, details, sort_order) values (1, 'B.Sc. Computer Science', 'Olusegun Agagu University of Science and Technology (OAUSTECH)', '', 'Bachelor of Science in Computer Science — coursework across software development, databases, networking and computing fundamentals.', 1) on conflict (id) do nothing;

-- Portfolio items (25 visible + 2 hidden legacy short-link drafts)
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (1, 'web-wedding-rsvp', 'Wedding RSVP & Guest Management App', 'web', 'A live RSVP and guest-management web app for King David & Esther''s wedding — designed for a smooth guest experience on every screen.', 'https://king-david-wed-esther.vercel.app', 'assets/previews/king-david-wed-esther.svg', 'Web App, RSVP, Vercel', true, true, false, 1) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (2, 'web-jobverify', 'JobVerify AI', 'github', 'A job-verification web app built with React and the Claude API to help users check opportunities with AI-assisted research.', 'https://github.com/zionolamide', 'assets/previews/jobverify-ai.svg', 'React, Claude API, AI', true, true, true, 2) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (3, 'web-brand-for-you', 'Brand For You', 'web', 'A conversion-focused website for Brand For You, a brand and digital solutions company serving clients in India.', 'https://brandforyou.in', 'assets/previews/brand-for-you.svg', 'Website, Branding, India', true, true, false, 3) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (4, 'web-schoozy', 'Schoozy Infotech', 'web', 'Corporate website for Schoozy Infotech, an education technology company — clear service pages and a mobile-first layout.', 'https://schoozy.in', 'assets/previews/schoozy-infotech.svg', 'Website, EdTech, India', false, true, false, 4) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (5, 'web-pant-project', 'The Pant Project', 'web', 'E-commerce storefront for a made-to-measure trousers brand, focused on product discovery and a smooth shopping flow.', 'https://pantproject.com', 'assets/previews/the-pant-project.svg', 'E-commerce, WooCommerce, Retail', false, true, false, 5) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (6, 'writing-fire9ja', 'Fire9ja — Author Archive', 'writing', 'Published articles, news stories and feature writing for Fire9ja — browse the full author archive online.', 'https://fire9ja.com/author/zion2024/', NULL, 'Writing, Blogging, Editorial', false, true, false, 10) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (7, 'video-weareuno', 'We Are Uno — AI Music Channel', 'video_social', 'AI-powered music channel — concept, visuals and short-form video content built for YouTube.', 'https://www.youtube.com/@weareuno-music', NULL, 'YouTube, AI Music, Video', true, true, false, 20) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (8, 'video-learn-with-flix', 'Learn With Flix — AI Video Channel', 'video_social', 'Educational AI video content — scripts, visuals and edits designed for engaging short-form learning.', 'https://www.youtube.com/@learn-with-flix', NULL, 'YouTube, AI Video, Education', false, true, false, 21) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (9, 'video-legacy-uno', 'Uno Music — legacy short link (needs direct URL)', 'video_social', 'Legacy short URL kept for reference only. Replace it with the channel''s direct URL or delete this draft.', 'https://shorturl.at/DljTv', NULL, 'Needs direct URL', false, false, true, 22) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (10, 'video-legacy-flix', 'Learn With Flix — legacy short link (needs direct URL)', 'video_social', 'Legacy short URL kept for reference only. Replace it with the channel''s direct URL or delete this draft.', 'https://shorturl.at/1Ryvw', NULL, 'Needs direct URL', false, false, true, 23) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (11, 'social-iamfestusobk', 'Festus OBK — Facebook Page', 'video_social', 'Social media content and page support for Festus OBK on Facebook.', 'https://www.facebook.com/Iamfestusobk', NULL, 'Facebook, Social Media', false, true, false, 24) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (12, 'social-gsfiteosustech', 'GSF ITEOS USTECH — Facebook', 'video_social', 'Social media content and community updates for GSF ITEOS USTECH.', 'https://www.facebook.com/gsfiteosustech', NULL, 'Facebook, Content', false, true, false, 25) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (13, 'social-gsf-zionhill', 'GSF Zion Hill — Instagram', 'video_social', 'Instagram content and visual storytelling for GSF Zion Hill.', 'https://www.instagram.com/gsf_zionhill?igsh=YzljYTk1ODg3Zg==', NULL, 'Instagram, Graphics', false, true, false, 26) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (14, 'social-fire9info', 'Fire9 Info — X', 'video_social', 'News and information updates published on X for Fire9.', 'https://x.com/Fire9Info', NULL, 'X, Social Media', false, true, false, 27) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (15, 'social-fire9ja-fb', 'Fire9ja — Facebook', 'video_social', 'The Fire9ja Facebook page — news, entertainment and community content.', 'https://www.facebook.com/p/Fire9ja-61560246290010/?wtsid=rdr_0gJYiZgOKsfirLNdA&refsrc=deprecated', NULL, 'Facebook, Media', false, true, false, 28) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (16, 'social-caydenmiles', 'Cayden Miles Blog — Instagram', 'video_social', 'Blog-style Instagram content and visual posts for Cayden Miles.', 'https://www.instagram.com/caydenmilesblog/', NULL, 'Instagram, Blog', false, true, false, 29) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (17, 'social-profile-100092112635174', 'Client Facebook Profile', 'video_social', 'Social media content and profile management support on Facebook.', 'https://www.facebook.com/profile.php?id=100092112635174', NULL, 'Facebook, Social Media', false, true, false, 30) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (18, 'graphics-food-palace', 'Food Palace — Menu Design', 'graphics', 'Restaurant menu design for Food Palace with bold typography and appetising dish photography.', NULL, 'assets/graphics/food-palace-menu.jpg', 'Menu Design, Print, Branding', false, true, false, 40) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (19, 'graphics-dg-consult', 'D&G Consult — Logo & Brand Mark', 'graphics', 'Agriculture consultancy logo combining a tractor mark with a confident wordmark and tagline.', NULL, 'assets/graphics/dg-consult-logo.jpg', 'Logo, Brand Identity', false, true, false, 41) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (20, 'graphics-keynest-realty', 'Keynest Realty — Real Estate Promo', 'graphics', 'Social media promo for a luxury real estate listing, designed with bold pricing and feature highlights.', NULL, 'assets/graphics/keynest-realty-flyer.jpg', 'Social Graphic, Real Estate', false, true, false, 42) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (21, 'graphics-techmorph', 'Techmorph Technology — Logo Design', 'graphics', 'Modern technology logo with a circuit-inspired monogram on a dark canvas.', NULL, 'assets/graphics/techmorph-logo.jpg', 'Logo, Technology', false, true, false, 43) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (22, 'graphics-luxeskin', 'LuxeSkin — Spa & Beauty Logo', 'graphics', 'Elegant beauty salon identity pairing a soft botanical mark with refined serif lettering.', NULL, 'assets/graphics/luxeskin-logo.jpg', 'Logo, Beauty', false, true, false, 44) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (23, 'graphics-ingoude', 'Ingoude Kitchen — Restaurant Logo', 'graphics', 'Restaurant logo with a bold wordmark and a warm, playful food motif.', NULL, 'assets/graphics/ingoude-kitchen-logo.jpg', 'Logo, Restaurant', false, true, false, 45) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (24, 'va-executive-admin', 'Executive Admin & Operations Workbooks', 'va', 'Built practical workbooks for budgeting, cost tracking, scheduling and multi-venture operations — structured for busy executives and small teams.', NULL, NULL, 'Spreadsheets, Operations, Reporting', false, true, false, 50) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (25, 'va-sop-docs', 'SOPs & Onboarding Documentation', 'va', 'Clear standard operating procedures, checklists and onboarding guides that keep teams consistent and make handovers painless.', NULL, NULL, 'Documentation, SOP, Onboarding', false, true, false, 51) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (26, 'va-crm-onboarding', 'CRM & Client Onboarding Automation', 'va', 'Designed repeatable onboarding flows and client tracking templates to organise follow-ups, documents and handoffs.', NULL, NULL, 'CRM, Workflow, Admin', false, true, false, 52) on conflict (id) do nothing;
insert into public.portfolio_items (id, seed_key, title, category, description, url, media_path, tags, is_featured, is_visible, needs_url, sort_order) values (27, 'va-research', 'Market Intelligence & Research Briefs', 'va', 'Structured research briefings and weekly update decks that turn scattered information into decision-ready summaries.', NULL, NULL, 'Research, Briefings, Presentations', false, true, false, 53) on conflict (id) do nothing;

-- Keep identity sequences in sync after explicit-id inserts
select setval(pg_get_serial_sequence('public.skill_groups', 'id'), greatest(coalesce((select max(id) from public.skill_groups), 1), 1), true);
select setval(pg_get_serial_sequence('public.services', 'id'), greatest(coalesce((select max(id) from public.services), 1), 1), true);
select setval(pg_get_serial_sequence('public.experiences', 'id'), greatest(coalesce((select max(id) from public.experiences), 1), 1), true);
select setval(pg_get_serial_sequence('public.education', 'id'), greatest(coalesce((select max(id) from public.education), 1), 1), true);
select setval(pg_get_serial_sequence('public.portfolio_items', 'id'), greatest(coalesce((select max(id) from public.portfolio_items), 1), 1), true);

commit;
