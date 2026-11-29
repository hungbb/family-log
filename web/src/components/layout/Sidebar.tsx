import {
  ApartmentOutlined,
  IdcardOutlined,
  PartitionOutlined,
  SafetyOutlined,
  SearchOutlined,
  SettingOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { Menu } from 'antd';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';

import { useActiveClan } from '../../hooks/useActiveClan';

import { Brand, BrandMark, BrandName, SiderFooter, Sider } from './styles';

interface SidebarProps {
  collapsed: boolean;
  /** Float over the page rather than take its width — the open sidebar on a phone. */
  overlay?: boolean;
  /** Called after an item is picked, so a floating sidebar can get out of the way. */
  onNavigate?: () => void;
}

/**
 * Navigation.
 *
 * Items are enabled as the phases that own them land. Members and Branches are real from Phase 2,
 * Permissions from Phase 3, the tree and the search from Phase 4, and claims from Phase 6. An item
 * whose screen does not exist yet stays disabled rather than linking nowhere — a dead end is worse
 * than a greyed-out label.
 *
 * With no clan selected, every clan-scoped item is disabled: there is nothing for them to point at
 * until the person creates or joins one.
 */
export function Sidebar({ collapsed, overlay = false, onNavigate }: SidebarProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { clanId, can } = useActiveClan();

  const clanBase = clanId === null ? null : `/clans/${clanId}`;
  const selected = location.pathname.split('/').at(-1) ?? '';

  // No `theme="light"` on `Sider`: it is a styled component, and a `theme` prop replaces the design
  // tokens for every interpolation inside it. See the note on `Sider` in ./styles.
  return (
    <Sider
      $overlay={overlay}
      collapsible
      collapsed={collapsed}
      trigger={null}
      width={240}
      collapsedWidth={64}
    >
      <Brand $collapsed={collapsed}>
        <BrandMark aria-hidden="true">G</BrandMark>
        {!collapsed && <BrandName>{t('app.name')}</BrandName>}
      </Brand>

      <Menu
        mode="inline"
        selectedKeys={[selected]}
        onClick={({ key }) => {
          if (clanBase !== null) {
            void navigate(`${clanBase}/${key}`);
          }
          onNavigate?.();
        }}
        items={[
          {
            key: 'tree',
            icon: <PartitionOutlined />,
            label: t('nav.tree'),
            disabled: clanBase === null,
          },
          {
            key: 'search',
            icon: <SearchOutlined />,
            label: t('nav.search'),
            disabled: clanBase === null,
          },
          {
            key: 'members',
            icon: <TeamOutlined />,
            label: t('nav.members'),
            disabled: clanBase === null,
          },
          {
            key: 'branches',
            icon: <ApartmentOutlined />,
            label: t('nav.branches'),
            disabled: clanBase === null,
          },
          {
            key: 'permissions',
            icon: <SafetyOutlined />,
            label: t('nav.permissions'),
            // Visible to every member, and enabled for every member: somebody who cannot manage
            // roles still gets a page naming what they do hold and who to ask (F3.7), which is
            // more use than a greyed-out label.
            disabled: clanBase === null,
          },
          {
            key: 'claims',
            icon: <IdcardOutlined />,
            label: t('nav.claims'),
            // Enabled for every member, not just approvers: the page's first tab is how somebody
            // finds themselves in the tree (F6.1), which is the reason most people open it.
            disabled: clanBase === null,
          },
          {
            key: 'settings',
            icon: <SettingOutlined />,
            label: t('nav.settings'),
            // Hiding it would be worse: a member who cannot edit the clan should still be able to
            // see that a settings page exists and who to ask. The server decides either way.
            disabled: clanBase === null || !can('CLAN_ADMIN'),
          },
        ]}
      />

      {!collapsed && <SiderFooter>{t('app.tagline')}</SiderFooter>}
    </Sider>
  );
}
