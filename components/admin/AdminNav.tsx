'use client';

import { usePathname } from 'next/navigation';
import { AdminIcon } from './AdminIcon';

const NAV_ITEMS = [
  { href: '/admin', label: 'Overview', icon: 'overview', key: 'overview' },
  { href: '/admin/content', label: 'Hero, About & Contact', icon: 'content', key: 'content' },
  { href: '/admin/skills', label: 'Skills', icon: 'skills', key: 'skills' },
  { href: '/admin/services', label: 'Services', icon: 'services', key: 'services' },
  { href: '/admin/experience', label: 'Experience', icon: 'experience', key: 'experience' },
  { href: '/admin/education', label: 'Education', icon: 'education', key: 'education' },
  { href: '/admin/portfolio', label: 'Portfolio', icon: 'portfolio', key: 'portfolio' },
  { href: '/admin/inquiries', label: 'Inquiries', icon: 'inquiries', key: 'inquiries' },
  { href: '/admin/account', label: 'Account', icon: 'account', key: 'account' },
];

export function AdminNav({ unread }: { unread: number }) {
  const pathname = usePathname() ?? '';

  return (
    <nav className="admin-nav" aria-label="Main">
      {NAV_ITEMS.map((item) => {
        const active =
          item.href === '/admin'
            ? pathname === '/admin'
            : pathname === item.href || pathname.startsWith(item.href + '/');
        return (
          <a
            key={item.href}
            className={`admin-nav__link${active ? ' is-active' : ''}`}
            href={item.href}
            aria-current={active ? 'page' : undefined}
          >
            <AdminIcon name={item.icon} />
            <span>{item.label}</span>
            {item.key === 'inquiries' && unread > 0 ? (
              <em className="admin-nav__badge">{unread}</em>
            ) : null}
          </a>
        );
      })}
    </nav>
  );
}
