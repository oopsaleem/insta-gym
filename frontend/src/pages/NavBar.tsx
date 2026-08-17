import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LayoutDashboard, Dumbbell, Compass, ListTree, User } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { Button } from '@/styles/base-nova/ui-rtl/button';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerFooter,
  DrawerClose,
  DrawerTrigger,
} from '@/styles/base-nova/ui-rtl/drawer';

export default function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  const tabs = [
    { to: '/', label: t('nav.dashboard'), icon: LayoutDashboard },
    { to: '/explore', label: t('nav.explore'), icon: Compass },
    { to: '/exercises', label: t('nav.exercises'), icon: ListTree },
    { to: '/programs', label: t('nav.programs'), icon: Dumbbell },
  ];

  function isActive(to: string): boolean {
    return to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);
  }

  return (
    <>
      {/* Top menu — large screens only */}
      <header className="hidden w-full lg:block">
        <div className="flex items-center justify-between gap-4 border-b border-border px-4 py-3">
          <Button variant="ghost" render={<Link to="/" />}>
            {t('app.name')}
          </Button>
          <nav className="flex items-center gap-1">
            {tabs.map((tab) => (
              <Button
                key={tab.to}
                variant={isActive(tab.to) ? 'secondary' : 'ghost'}
                render={<Link to={tab.to} />}
              >
                {tab.label}
              </Button>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">{user?.username}</span>
            <ThemeToggle />
            <LanguageSwitcher />
            <Button variant="ghost" onClick={handleLogout}>
              {t('nav.logout')}
            </Button>
          </div>
        </div>
      </header>

      {/* Top header — mobile / small screens only */}
      <header className="flex w-full items-center justify-between gap-2 border-b border-border px-4 py-3 lg:hidden">
        <Button variant="ghost" render={<Link to="/" />}>
          {t('app.name')}
        </Button>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LanguageSwitcher />
        </div>
      </header>

      {/* Bottom tab bar — mobile / small screens only */}
      <nav className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-around border-t border-border bg-background px-2 py-2 lg:hidden">
        {tabs.map((tab) => {
          const active = isActive(tab.to);
          return (
            <Button
              key={tab.to}
              variant="ghost"
              className={cn('h-auto flex-1 flex-col gap-1 py-1.5', active && 'bg-secondary')}
              render={<Link to={tab.to} />}
            >
              <tab.icon className={active ? 'text-primary dark:text-chart-3' : 'text-muted-foreground'} />
              <span
                className={
                  active
                    ? 'text-xs font-medium text-primary dark:text-chart-3'
                    : 'text-xs text-muted-foreground'
                }
              >
                {tab.label}
              </span>
            </Button>
          );
        })}
        <Drawer showSwipeHandle swipeDirection="down">
          <DrawerTrigger
            render={
              <Button variant="ghost" className="h-auto flex-1 flex-col gap-1 py-1.5" />
            }
          >
            <User className="text-muted-foreground" />
            <span className="text-xs text-muted-foreground">{user?.username}</span>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>{user?.username}</DrawerTitle>
            </DrawerHeader>
            <DrawerFooter>
              <DrawerClose render={<Button variant="outline" onClick={handleLogout} />}>
                {t('nav.logout')}
              </DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      </nav>
    </>
  );
}
