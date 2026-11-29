import { Layout } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet } from 'react-router';

import { useAuth } from '../../hooks/useAuth';
import { useMediaQuery } from '../../hooks/useMediaQuery';

import { Sidebar } from './Sidebar';
import { Content, RailSpacer, Shell, SidebarBackdrop, VerificationBanner } from './styles';
import { AppTopBar } from './TopBar';
import { NARROW_VIEWPORT_QUERY, sidebarStartsCollapsed } from './viewport';

/**
 * The application chrome: sidebar, top bar, and a content area the router fills.
 *
 * Built from Ant Design's `Layout` primitives, styled entirely with styled-components (doc 07 §3.2)
 * — there is no CSS file for this component and there will not be one.
 *
 * Sidebar collapse is local state on purpose. Doc 07 §6 puts anything that must survive a route
 * change in `useUiStore`; this does not, so a `useState` is the honest amount of machinery. Its
 * initial value depends on the viewport (see `viewport.ts`): a 240 px sidebar on a 390 px phone
 * leaves no page to look at.
 *
 * On a phone the open sidebar is an overlay: it slides over the page with a backdrop behind it, and
 * closes when the person picks a page, taps the backdrop or presses Escape. The 64 px rail stays in
 * the flow underneath, so opening it does not shift the page.
 */
export function AppShell() {
  const { t } = useTranslation();
  // Open on a desktop, the icon rail on a phone — decided once, when the shell mounts. After that
  // the toggle is the person's, and a rotation or a resize does not overrule them.
  const [collapsed, setCollapsed] = useState(() => sidebarStartsCollapsed(window.innerWidth));
  const narrow = useMediaQuery(NARROW_VIEWPORT_QUERY);
  const { user } = useAuth();

  const needsVerification = user !== null && !user.emailVerified;
  const overlay = narrow && !collapsed;

  useEffect(() => {
    if (!overlay) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCollapsed(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [overlay]);

  return (
    <Shell hasSider>
      <Sidebar
        collapsed={collapsed}
        overlay={overlay}
        onNavigate={() => {
          if (narrow) setCollapsed(true);
        }}
      />
      {overlay && (
        <>
          <RailSpacer />
          <SidebarBackdrop
            type="button"
            tabIndex={-1}
            aria-label={t('shell.collapseSidebar')}
            onClick={() => {
              setCollapsed(true);
            }}
          />
        </>
      )}
      <Layout>
        <AppTopBar
          collapsed={collapsed}
          onToggleSidebar={() => {
            setCollapsed((previous) => !previous);
          }}
        />
        {needsVerification && (
          <VerificationBanner role="status">{t('shell.verifyEmailBanner')}</VerificationBanner>
        )}
        <Content>
          <Outlet />
        </Content>
      </Layout>
    </Shell>
  );
}
