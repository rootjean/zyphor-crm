'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Users, MessageSquare, Settings, LogOut, BarChart3, Zap } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/leads',  icon: Users,         label: 'Leads'         },
  { href: '/chats',  icon: MessageSquare,  label: 'Chats'         },
  { href: '/admin',  icon: Settings,       label: 'Administrador' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <aside className="w-[220px] shrink-0 h-screen border-r bg-white flex flex-col">
      {/* Brand */}
      <div className="h-14 flex items-center gap-3 px-4 border-b">
        <div className="h-8 w-8 rounded-xl bg-primary text-white text-sm font-bold grid place-items-center flex-shrink-0">
          C
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold text-foreground leading-none">CRM SaaS</div>
          <div className="text-[10px] text-muted-foreground truncate mt-0.5">{user?.name}</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
        {NAV.map(({ href, icon: Icon, label }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
                active
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground',
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t space-y-1">
        <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg">
          <div className="h-7 w-7 rounded-full bg-gradient-to-br from-primary/20 to-blue-500/20 grid place-items-center text-[11px] font-semibold text-primary shrink-0">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium truncate">{user?.name}</div>
            <div className="text-[10px] text-muted-foreground capitalize">{user?.role?.replace('_', ' ')}</div>
          </div>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
