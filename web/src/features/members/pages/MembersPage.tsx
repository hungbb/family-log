import { App as AntApp, Badge, Button, Input, Select, Table, Tabs, Tag } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';

import { flattenBranches } from '@/api/endpoints/branches.ts';
import { type Member } from '@/api/endpoints/members.ts';
import { useBranches } from '@/features/branch';
import { MemberPermissionsDrawer } from '@/features/permissions';
import { useActiveClan } from '@/hooks/useActiveClan.ts';
import { useDateFormat } from '@/hooks/useDateFormat.ts';
import { toMessage } from '@/lib/apiErrors.ts';

import { JoinRequestInbox } from '../components/JoinRequestInbox';
import {
  useClanJoinRequests,
  useLeaveClan,
  useMembers,
  useRemoveMember,
} from '../hooks/useMembers';

import {
  FilterBar,
  MemberEmail,
  MemberName,
  Page,
  PageHeader,
  PageSubtitle,
  PageTitle,
  SectionCard,
} from './styles';

/**
 * The member list and the approver's inbox (F2.7, F2.9).
 *
 * Two tabs rather than two routes: they are the same subject — who is in this family — seen once as
 * a roll and once as a queue, and an approver moves between them constantly.
 *
 * The inbox tab appears only for somebody who can act on it, and its badge is the reason: an
 * administrator opening this page should see straight away that three relatives are waiting.
 */
export function MembersPage() {
  const { t } = useTranslation();
  const { formatDate } = useDateFormat();
  const { message, modal } = AntApp.useApp();
  const navigate = useNavigate();
  const { clanId = '' } = useParams();
  const { can } = useActiveClan();

  const [search, setSearch] = useState('');
  const [branchId, setBranchId] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(0);
  const [inspecting, setInspecting] = useState<Member | null>(null);

  const filters = {
    ...(search !== '' ? { search } : {}),
    ...(branchId !== undefined ? { branchId } : {}),
    page,
    size: 20,
  };
  const { data: members, isPending } = useMembers(clanId, filters);
  const { data: branches } = useBranches(clanId);
  // Phase 3 splits what Phase 2 answered with one flag: approving people and managing roles are
  // different permissions, held by different relatives, and the page has to ask separately.
  const canApproveMembers = can('MEMBER_APPROVE');
  const canManageRoles = can('ROLE_MANAGE');
  const { data: pending } = useClanJoinRequests(canApproveMembers ? clanId : '', 'PENDING');

  const removeMember = useRemoveMember(clanId);
  const leaveClan = useLeaveClan(clanId);

  const branchOptions = flattenBranches(branches ?? []).map((branch) => ({
    value: branch.id,
    label: `${'  '.repeat(branch.depth)}${branch.name}`,
  }));

  const onRemove = (member: Member) => {
    modal.confirm({
      title: t('members.remove.confirmTitle', { name: member.displayName ?? '' }),
      content: t('members.remove.confirmBody'),
      okText: t('members.remove.confirmOk'),
      cancelText: t('common.cancel'),
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await removeMember.mutateAsync(member.userId);
          void message.success(t('members.remove.done'));
        } catch (failure) {
          void message.error(toMessage(failure, t));
        }
      },
    });
  };

  const onLeave = () => {
    modal.confirm({
      title: t('members.leave.confirmTitle'),
      content: t('members.leave.confirmBody'),
      okText: t('members.leave.confirmOk'),
      cancelText: t('common.cancel'),
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await leaveClan.mutateAsync();
          void message.success(t('members.leave.done'));
          void navigate('/');
        } catch (failure) {
          void message.error(toMessage(failure, t));
        }
      },
    });
  };

  const memberList = (
    <>
      <FilterBar>
        <Input.Search
          allowClear
          placeholder={t('members.searchPlaceholder')}
          onSearch={(value) => {
            setPage(0);
            setSearch(value.trim());
          }}
        />
        <Select
          allowClear
          showSearch
          optionFilterProp="label"
          placeholder={t('members.allBranches')}
          value={branchId}
          options={branchOptions}
          onChange={(value: string | undefined) => {
            setPage(0);
            setBranchId(value);
          }}
        />
      </FilterBar>

      <Table<Member>
        rowKey="userId"
        // Scrolls inside its card on a phone rather than widening the whole page (#74).
        scroll={{ x: 'max-content' }}
        loading={isPending}
        dataSource={members?.content ?? []}
        pagination={{
          current: page + 1,
          pageSize: members?.size ?? 20,
          total: members?.totalElements ?? 0,
          showSizeChanger: false,
          onChange: (next) => {
            setPage(next - 1);
          },
        }}
        columns={[
          {
            title: t('members.column.name'),
            dataIndex: 'displayName',
            render: (_value, member) => (
              <>
                <MemberName>{member.displayName ?? member.userId}</MemberName>
                {member.email !== undefined && <MemberEmail>{member.email}</MemberEmail>}
              </>
            ),
          },
          {
            title: t('members.column.branch'),
            dataIndex: 'homeBranchName',
            render: (_value, member) => member.homeBranchName ?? t('members.noBranch'),
          },
          {
            title: t('members.column.joined'),
            dataIndex: 'joinedAt',
            render: (_value, member) => formatDate(member.joinedAt),
          },
          {
            title: t('members.column.role'),
            dataIndex: 'isAdministrator',
            render: (_value, member) =>
              member.isAdministrator ? (
                <Tag color="processing">{t('members.administrator')}</Tag>
              ) : null,
          },
          {
            title: t('members.column.actions'),
            key: 'actions',
            render: (_value, member) => (
              <>
                {canManageRoles && (
                  // The drawer is where "what may this person actually do?" is answered in words
                  // (F3.5); it needs ROLE_MANAGE, because that is what reading the grant table
                  // needs, so offering it to anyone else would be offering a 403.
                  <Button
                    size="small"
                    type="link"
                    onClick={() => {
                      setInspecting(member);
                    }}
                  >
                    {t('members.viewPermissions')}
                  </Button>
                )}
                {canApproveMembers && !member.isAdministrator && (
                  <Button
                    size="small"
                    danger
                    type="text"
                    onClick={() => {
                      onRemove(member);
                    }}
                  >
                    {t('members.remove.action')}
                  </Button>
                )}
              </>
            ),
          },
        ]}
      />
    </>
  );

  const pendingCount = pending?.totalElements ?? 0;

  return (
    <Page>
      <PageHeader>
        <div>
          <PageTitle>{t('members.title')}</PageTitle>
          <PageSubtitle>{t('members.subtitle')}</PageSubtitle>
        </div>
        <Button danger onClick={onLeave} loading={leaveClan.isPending}>
          {t('members.leave.action')}
        </Button>
      </PageHeader>

      <SectionCard>
        <Tabs
          items={[
            { key: 'members', label: t('members.tab.members'), children: memberList },
            ...(canApproveMembers
              ? [
                  {
                    key: 'requests',
                    label: (
                      <Badge count={pendingCount} size="small" offset={[10, 0]}>
                        {t('members.tab.requests')}
                      </Badge>
                    ),
                    children: <JoinRequestInbox clanId={clanId} branches={branches ?? []} />,
                  },
                ]
              : []),
          ]}
        />
      </SectionCard>

      <MemberPermissionsDrawer
        clanId={clanId}
        member={inspecting}
        members={members?.content ?? []}
        onClose={() => {
          setInspecting(null);
        }}
      />
    </Page>
  );
}
