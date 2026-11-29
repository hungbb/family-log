import { Card, Table } from 'antd';
import styled from 'styled-components';

/** The lineage screens' styled parts (doc 07 §3.2 — all styling lives in styled-components). */

export const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space(6)};
`;

export const PageHeader = styled.header`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: ${({ theme }) => theme.space(3)};
`;

export const PageTitle = styled.h1`
  margin: 0;
  font-family: ${({ theme }) => theme.font.serif};
  font-size: ${({ theme }) => theme.fontSize.xxl};
  font-weight: ${({ theme }) => theme.fontWeight.semibold};
  letter-spacing: -0.01em;
  color: ${({ theme }) => theme.color.ink};
`;

export const PageSubtitle = styled.p`
  margin: ${({ theme }) => `${theme.space(1)} 0 0`};
  max-width: 60ch;
  color: ${({ theme }) => theme.color.inkMuted};
  font-size: ${({ theme }) => theme.fontSize.md};
  line-height: ${({ theme }) => theme.lineHeight.normal};
`;

export const SectionCard = styled(Card)`
  border-color: ${({ theme }) => theme.color.border};
  box-shadow: ${({ theme }) => theme.shadow.card};
`;

export const FilterBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space(3)};
  margin-bottom: ${({ theme }) => theme.space(4)};
`;

/**
 * The list view of the tree (F4.6).
 *
 * The permanent accessible alternative to the canvas Phase 5 brings, not a placeholder: NFR-7 wants
 * a keyboard- and screen-reader-navigable route to every node, and a table is that. It scrolls
 * horizontally on a narrow screen rather than crushing the columns.
 */
export const TreeTable = styled(Table)`
  .ant-table-thead > tr > th {
    background: ${({ theme }) => theme.color.surfaceAlt};
    color: ${({ theme }) => theme.color.inkMuted};
    font-weight: ${({ theme }) => theme.fontWeight.medium};
  }
` as typeof Table;

/** A person's name in a row, dimmed when the caller cannot edit them (F4.8). */
export const PersonName = styled.span<{ $readOnly?: boolean }>`
  color: ${({ theme, $readOnly }) => ($readOnly ? theme.color.inkMuted : theme.color.ink)};
  font-size: ${({ theme }) => theme.fontSize.md};
  font-weight: ${({ theme }) => theme.fontWeight.medium};
`;

export const PersonMeta = styled.span`
  display: block;
  color: ${({ theme }) => theme.color.inkSubtle};
  font-size: ${({ theme }) => theme.fontSize.xs};
`;

export const RowActions = styled.div`
  display: flex;
  gap: ${({ theme }) => theme.space(1)};
  justify-content: flex-end;
`;

/** The year/month/day inputs of `PartialDateInput`, wrapping on a narrow screen. */
/**
 * The partial-date input's frame, and the container its precision control measures itself against.
 *
 * A container query rather than a media query because the input lives inside a dialog, and it is
 * the dialog's width that decides whether five precision options fit side by side — not the
 * screen's.
 */
export const DateField = styled.div`
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space(2)};
  width: 100%;
  min-width: 0;
`;

/**
 * Below this the precision options do not fit in one row ("Không rõ | Năm | Tháng | Ngày cụ thể |
 * Khoảng giữa" is 417 px in Vietnamese), so the segmented control gives way to a select. A phone's
 * dialog body is about 310 px; the desktop dialog's is 592 px.
 */
const PRECISION_SEGMENTED_MIN_WIDTH = '440px';

/** The precision as segmented buttons, where they fit. */
export const PrecisionWide = styled.div`
  @container (max-width: ${PRECISION_SEGMENTED_MIN_WIDTH}) {
    display: none;
  }
`;

/** The precision as a select, where the buttons would run off the edge. */
export const PrecisionNarrow = styled.div`
  display: none;

  /* Wide enough for the longest option ("Ngày cụ thể") without the select sizing to its value. */
  & > * {
    min-width: 160px;
  }

  @container (max-width: ${PRECISION_SEGMENTED_MIN_WIDTH}) {
    display: block;
  }
`;

export const DateFieldRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ theme }) => theme.space(2)};
`;

/** A block of related people in the detail drawer — parents, spouses, children, siblings. */
export const RelationGroup = styled.section`
  margin-top: ${({ theme }) => theme.space(5)};
`;

export const RelationTitle = styled.h3`
  margin: ${({ theme }) => `0 0 ${theme.space(2)}`};
  color: ${({ theme }) => theme.color.inkMuted};
  font-size: ${({ theme }) => theme.fontSize.sm};
  font-weight: ${({ theme }) => theme.fontWeight.medium};
  text-transform: uppercase;
  letter-spacing: 0.06em;
`;

export const RelationRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.space(2)};
  padding: ${({ theme }) => `${theme.space(2)} 0`};
  border-bottom: 1px solid ${({ theme }) => theme.color.border};

  &:last-child {
    border-bottom: none;
  }
`;

export const RelationPerson = styled.button`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${({ theme }) => theme.space(0.5)};
  padding: 0;
  border: none;
  background: none;
  cursor: pointer;
  text-align: left;

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.color.primary};
    outline-offset: 2px;
  }
`;

/** The note body in the drawer. Sanitized server-side; rendered as the family wrote it. */
export const NoteBody = styled.div`
  color: ${({ theme }) => theme.color.ink};
  font-size: ${({ theme }) => theme.fontSize.md};
  line-height: ${({ theme }) => theme.lineHeight.normal};

  p {
    margin: ${({ theme }) => `0 0 ${theme.space(2)}`};
  }

  ul,
  ol {
    margin: ${({ theme }) => `0 0 ${theme.space(2)}`};
    padding-left: ${({ theme }) => theme.space(5)};
  }
`;

export const StatGrid = styled.div`
  display: grid;
  /* Two columns even on a phone card (~230 px): at 140 px minimum the four counts stacked into a
     column that pushed the tree a screen further down (#74). */
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 96px), 1fr));
  gap: ${({ theme }) => theme.space(3)};
`;

/**
 * Help text under a textarea that shows its character count.
 *
 * AntD draws the count on the line under the textarea, at the right-hand end, in the same place as
 * the help. On a phone the help wraps to two lines and ran under the count ("83 / 4000" printed over
 * "Định dạng được…", #74). Keeping the help clear of that corner leaves room for "4000 / 4000".
 */
export const HelpBesideCount = styled.span`
  display: block;
  padding-inline-end: 96px;
`;

/**
 * A button's visible label, hidden on a phone so the button shows only its icon. The button must
 * carry an `aria-label` too, so it keeps its name once this text is gone.
 */
export const ActionLabel = styled.span`
  @media (max-width: 640px) {
    display: none;
  }
`;
