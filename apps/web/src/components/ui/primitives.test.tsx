import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axeViolations } from '../../test/axe.ts';
import { renderWithProviders } from '../../test/render.tsx';
import { Button } from './Button.tsx';
import { ConfirmDialog } from './ConfirmDialog.tsx';
import { Table } from './Table.tsx';
import { Tabs } from './Tabs.tsx';
import { Tooltip } from './Tooltip.tsx';

describe('Tabs', () => {
  const items = [
    { id: 'day', label: 'Day', content: <p>Day panel</p> },
    { id: 'week', label: 'Week', content: <p>Week panel</p> },
    { id: 'month', label: 'Month', content: <p>Month panel</p> },
  ];

  it('moves with arrow keys, Home and End, and shows one panel', async () => {
    renderWithProviders(<Tabs label="Period" items={items} />);
    const user = userEvent.setup();
    const day = screen.getByRole('tab', { name: 'Day' });
    expect(day).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Day panel');

    day.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Week' })).toHaveFocus();
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Week panel');
    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'Month' })).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Day' })).toHaveFocus();
    expect(screen.getAllByRole('tab').filter((t) => t.tabIndex === 0)).toHaveLength(1);
  });
});

describe('ConfirmDialog', () => {
  function Harness({ onConfirm }: { onConfirm: () => void }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Delete reading</Button>
        <ConfirmDialog
          open={open}
          title="Delete this reading?"
          description="This cannot be undone."
          confirmLabel="Delete"
          tone="danger"
          onConfirm={() => {
            onConfirm();
            setOpen(false);
          }}
          onCancel={() => setOpen(false)}
        />
      </>
    );
  }

  it('focuses the safe choice and only confirms on explicit action', async () => {
    const onConfirm = vi.fn();
    renderWithProviders(<Harness onConfirm={onConfirm} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Delete reading' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete this reading?' });
    expect(dialog).toHaveAccessibleDescription('This cannot be undone.');
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete reading' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});

describe('Tooltip', () => {
  it('describes its trigger on focus and hides on Escape', async () => {
    renderWithProviders(
      <Tooltip content="Time in Range needs CGM data">
        {(props) => (
          <button type="button" {...props}>
            Info
          </button>
        )}
      </Tooltip>,
    );
    const user = userEvent.setup();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Info' })).toHaveAccessibleDescription(
      'Time in Range needs CGM data',
    );
    expect(screen.getByRole('tooltip')).toBeVisible();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});

describe('Table', () => {
  it('renders a captioned, scrollable data table without violations', async () => {
    const { container } = renderWithProviders(
      <Table
        caption="Example table"
        rowKey={(r) => r.id}
        columns={[
          { key: 'name', header: 'Name', cell: (r) => r.name },
          { key: 'value', header: 'Value', cell: (r) => r.value, numeric: true },
        ]}
        rows={[{ id: '1', name: 'A', value: 12 }]}
      />,
    );
    expect(screen.getByRole('table', { name: 'Example table' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Example table' })).toHaveAttribute('tabindex', '0');
    expect(await axeViolations(container)).toEqual([]);
  });

  it('shows the empty state instead of an empty table', () => {
    renderWithProviders(
      <Table
        caption="Readings"
        rowKey={() => 'x'}
        columns={[]}
        rows={[]}
        empty={<p>No readings yet</p>}
      />,
    );
    expect(screen.getByText('No readings yet')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});
