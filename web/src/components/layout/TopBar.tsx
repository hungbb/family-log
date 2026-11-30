import {
  CheckOutlined,
  ControlOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { Avatar, Button, Dropdown, Segmented, Space } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';

import { useAuth } from '../../hooks/useAuth';
import { useChooseLanguage } from '../../hooks/useLanguage';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useSuperAdmin } from '../../hooks/useSuperAdmin';
import { SUPPORTED_LOCALES, toSupportedLocale } from '../../i18n/locale';

import { ClanSwitcher } from './ClanSwitcher';
import { NotificationBell } from './NotificationBell';
import { AccountButton, TopBar as Bar, TopBarSpacer, UserName } from './styles';
import { COMPACT_TOP_BAR_QUERY } from './viewport';

/** Menu keys for the language items the account menu carries on a phone. */
const LOCALE_KEY_PREFIX = 'locale:';

interface TopBarProps {
  collapsed: boolean;
  onToggleSidebar: () => void;
}

/**
 * The top bar.
 *
 * The account menu is real from Phase 1: it shows who is signed in and offers the two things a
 * person wants from it — their profile, and the way out. The clan switcher is real from Phase 2,
 * and the bell from Phase 6: claim decisions are the first thing that happens to somebody while
 * they are looking at another screen.
 *
 * On a phone (`COMPACT_TOP_BAR_QUERY`) the language switch moves into the account menu: inline it
 * is 150 px, and with it the bar was wider than the screen and the account menu was pushed off it.
 */
export function AppTopBar({ collapsed, onToggleSidebar }: TopBarProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, endSession } = useAuth();
  const { isSuperAdmin } = useSuperAdmin();
  const compact = useMediaQuery(COMPACT_TOP_BAR_QUERY);
  const chooseLanguage = useChooseLanguage();
  const currentLocale = toSupportedLocale(i18n.language);

  const languageItems = compact
    ? [
        { type: 'divider' as const },
        {
          type: 'group' as const,
          key: 'language',
          label: t('language.label'),
          children: SUPPORTED_LOCALES.map((locale) => ({
            key: `${LOCALE_KEY_PREFIX}${locale}`,
            // A tick rather than a selected highlight, which reads as hover on a touch screen.
            icon: locale === currentLocale ? <CheckOutlined /> : <span aria-hidden />,
            label: t(`language.${locale}`),
            lang: locale,
          })),
        },
      ]
    : [];

  return (
    <Bar>
      <Button
        type="text"
        icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
        onClick={onToggleSidebar}
        aria-label={collapsed ? t('shell.expandSidebar') : t('shell.collapseSidebar')}
      />

      <ClanSwitcher />

      <TopBarSpacer />

      <NotificationBell />

      {!compact && (
        <Segmented
          size="small"
          aria-label={t('language.label')}
          value={currentLocale}
          onChange={(value) => {
            chooseLanguage(value);
          }}
          options={SUPPORTED_LOCALES.map((locale) => ({
            value: locale,
            label: t(`language.${locale}`),
          }))}
        />
      )}

      <Dropdown
        trigger={['click']}
        menu={{
          items: [
            { key: 'profile', icon: <UserOutlined />, label: t('shell.profile') },
            // Only for the people it works for; everyone else would get a 404 page.
            ...(isSuperAdmin
              ? [{ key: 'admin', icon: <ControlOutlined />, label: t('shell.administration') }]
              : []),
            ...languageItems,
            { type: 'divider' as const },
            { key: 'signOut', icon: <LogoutOutlined />, label: t('shell.signOut'), danger: true },
          ],
          onClick: ({ key }) => {
            if (key.startsWith(LOCALE_KEY_PREFIX)) {
              chooseLanguage(toSupportedLocale(key.slice(LOCALE_KEY_PREFIX.length)));
              return;
            }
            if (key === 'profile') {
              void navigate('/me');
            }
            if (key === 'admin') {
              void navigate('/admin');
            }
            if (key === 'signOut') {
              // The guard sends us to /login once the store goes anonymous; no navigation here.
              void endSession();
            }
          },
        }}
      >
        <AccountButton type="text" aria-label={t('shell.accountMenu')}>
          <Space size={8}>
            <Avatar size="small">{initialsOf(user?.displayName)}</Avatar>
            <UserName>{user?.displayName ?? ''}</UserName>
          </Space>
        </AccountButton>
      </Dropdown>
    </Bar>
  );
}

/**
 * Up to two initials from a display name.
 *
 * Takes the first and last words, which is what reads as a person's initials in both the Vietnamese
 * order (Nguyễn Văn An gives NA) and the English one. Falls back to an icon-free blank rather than
 * guessing when there is no name yet.
 */
function initialsOf(displayName: string | undefined): string {
  if (displayName === undefined || displayName.trim() === '') {
    return '';
  }
  const words = displayName.trim().split(/\s+/);
  const first = words[0] ?? '';
  const last = words.length > 1 ? (words[words.length - 1] ?? '') : '';
  return (first.charAt(0) + last.charAt(0)).toUpperCase();
}
