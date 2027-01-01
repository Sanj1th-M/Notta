import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import InlineInput from '../../components/InlineInput';
import CreateModal from '../../components/CreateModal';
import SettingsModal from '../../components/SettingsModal';
import ConfirmDeleteModal from '../../components/ConfirmDeleteModal';
import TreeNode from '../../components/TreeNode';
import ErrorBoundary from '../../components/ErrorBoundary';
import Icon from '../../components/Icon';

describe('components — unit tests', () => {
  describe('InlineInput', () => {
    it('confirms trimmed value on Enter and cancels on Escape', async () => {
      const user = userEvent.setup();
      const onConfirm = vi.fn();
      const onCancel = vi.fn();

      render(<InlineInput defaultValue="Note" onConfirm={onConfirm} onCancel={onCancel} />);
      const input = screen.getByRole('textbox');

      await user.clear(input);
      await user.type(input, '  Renamed Note  {Enter}');
      expect(onConfirm).toHaveBeenCalledWith('Renamed Note');

      await user.keyboard('{Escape}');
      expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('cancels on blur when value is whitespace-only', async () => {
      const user = userEvent.setup();
      const onConfirm = vi.fn();
      const onCancel = vi.fn();

      render(<InlineInput defaultValue="" onConfirm={onConfirm} onCancel={onCancel} />);
      const input = screen.getByRole('textbox');
      await user.type(input, '   ');
      await user.tab();

      expect(onConfirm).not.toHaveBeenCalled();
      expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('enforces maxLength={200} on the input element', () => {
      render(<InlineInput defaultValue="" onConfirm={vi.fn()} onCancel={vi.fn()} />);
      expect(screen.getByRole('textbox')).toHaveAttribute('maxLength', '200');
    });
  });

  describe('CreateModal', () => {
    const tree = [
      { id: 'folder-1', type: 'folder', name: 'Work', expanded: true, children: [] },
    ];

    it('creates a file or folder inside a chosen location', async () => {
      const user = userEvent.setup();
      const onCreate = vi.fn();
      const onClose = vi.fn();

      render(<CreateModal tree={tree} onCreate={onCreate} onClose={onClose} />);

      const createBtn = screen.getByRole('button', { name: /create file/i });
      expect(createBtn).toBeDisabled();

      await user.click(screen.getByRole('button', { name: /^folder$/i }));
      await user.type(screen.getByPlaceholderText(/personal, work/i), '  Sprint Plan  ');
      await user.click(screen.getByRole('combobox'));
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(onClose).not.toHaveBeenCalled();

      await user.click(screen.getByRole('combobox'));
      await user.click(screen.getByRole('option', { name: 'Work' }));
      await user.click(screen.getByRole('button', { name: /create folder/i }));

      expect(onCreate).toHaveBeenCalledWith({
        type: 'folder',
        name: 'Sprint Plan',
        target: 'folder-1',
      });
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('preselects initialType and initialTarget when provided', async () => {
      const user = userEvent.setup();
      const onCreate = vi.fn();
      const onClose = vi.fn();

      render(
        <CreateModal
          tree={tree}
          initialType="folder"
          initialTarget="folder-1"
          onCreate={onCreate}
          onClose={onClose}
        />
      );

      expect(screen.getByRole('button', { name: /^folder$/i })).toHaveClass('active');
      const combobox = screen.getByRole('combobox');
      expect(combobox).toHaveAttribute('data-value', 'folder-1');
      expect(combobox).toHaveTextContent('Work');

      await user.type(screen.getByLabelText('Name'), 'Nested Folder');
      await user.click(screen.getByRole('button', { name: /create folder/i }));

      expect(onCreate).toHaveBeenCalledWith({
        type: 'folder',
        name: 'Nested Folder',
        target: 'folder-1',
      });
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('shows only the name textbox and actions when nameOnly is true', async () => {
      const user = userEvent.setup();
      const onCreate = vi.fn();
      const onClose = vi.fn();

      render(
        <CreateModal
          tree={tree}
          initialType="file"
          initialTarget="folder-1"
          nameOnly
          onCreate={onCreate}
          onClose={onClose}
        />
      );

      expect(screen.queryByRole('heading', { name: /create new item/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /^folder$/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument();

      const input = screen.getByLabelText('Name');
      expect(input).toHaveAttribute('placeholder', 'e.g., Ideas, Notes, Tasks...');

      await user.type(input, 'Quick Note');
      await user.click(screen.getByRole('button', { name: /create file/i }));

      expect(onCreate).toHaveBeenCalledWith({
        type: 'file',
        name: 'Quick Note',
        target: 'folder-1',
      });
      expect(onClose).toHaveBeenCalledTimes(1);
    });
    it('moves focus into Location listbox on ArrowDown so Enter selects the option', async () => {
      const user = userEvent.setup();
      const onCreate = vi.fn();
      const onClose = vi.fn();

      render(<CreateModal tree={tree} onCreate={onCreate} onClose={onClose} />);

      const combobox = screen.getByRole('combobox');
      combobox.focus();
      await user.keyboard('{ArrowDown}');
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'Workspace Root' })).toHaveFocus();

      await user.keyboard('{ArrowDown}');
      expect(screen.getByRole('option', { name: 'Work' })).toHaveFocus();

      await user.keyboard('{Enter}');
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      expect(combobox).toHaveAttribute('data-value', 'folder-1');
      expect(combobox).toHaveTextContent('Work');
      expect(onClose).not.toHaveBeenCalled();
    });
  });

  describe('SettingsModal', () => {
    it('switches theme and closes cleanly', async () => {
      const user = userEvent.setup();
      const setTheme = vi.fn();
      const onClose = vi.fn();

      render(<SettingsModal theme="light" setTheme={setTheme} onClose={onClose} />);

      await user.click(screen.getByRole('button', { name: /dark mode/i }));
      expect(setTheme).toHaveBeenCalledWith('dark');

      await user.keyboard('{Escape}');
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('ConfirmDeleteModal', () => {
    it('focuses Cancel by default, warns for non-empty folders, and supports Escape and confirm', async () => {
      const user = userEvent.setup();
      const onCancel = vi.fn();
      const onConfirm = vi.fn();
      const folderNode = {
        id: 'folder-1',
        type: 'folder',
        name: 'Work',
        children: [{ id: 'f-1', type: 'file', name: 'Draft', content: '' }],
      };

      render(<ConfirmDeleteModal node={folderNode} onCancel={onCancel} onConfirm={onConfirm} />);

      const cancelBtn = screen.getByRole('button', { name: 'Cancel' });
      const deleteBtn = screen.getByRole('button', { name: 'Delete' });
      expect(cancelBtn).toHaveFocus();
      expect(screen.getByRole('dialog', { name: /delete folder/i })).toHaveTextContent(
        /all items inside this folder will also be deleted/i
      );

      await user.tab();
      expect(deleteBtn).toHaveFocus();
      await user.tab();
      expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();

      await user.keyboard('{Escape}');
      expect(onCancel).toHaveBeenCalledTimes(1);

      await user.click(deleteBtn);
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });
  });

  describe('TreeNode', () => {
    it('renders folder actions, toggles expansion, and delegates delete requests', async () => {
      const user = userEvent.setup();
      const onUpdate = vi.fn();
      const onDelete = vi.fn();
      const onAddFile = vi.fn();
      const onAddFolder = vi.fn();
      const node = { id: 'f1', type: 'folder', name: 'Projects', expanded: false, children: [] };

      render(
        <TreeNode
          node={node}
          depth={0}
          selectedId={null}
          onSelect={vi.fn()}
          onUpdate={onUpdate}
          onDelete={onDelete}
          onAddFile={onAddFile}
          onAddFolder={onAddFolder}
        />
      );

      await user.click(screen.getByText('Projects'));
      expect(onUpdate).toHaveBeenCalledTimes(1);
      const [updatedId, updater] = onUpdate.mock.calls[0];
      expect(updatedId).toBe('f1');
      expect(updater({ ...node, expanded: false }).expanded).toBe(true);
      expect(updater({ ...node, expanded: true }).expanded).toBe(false);

      await user.click(screen.getByTitle('New file'));
      expect(onAddFile).toHaveBeenCalledWith('f1');

      await user.click(screen.getByTitle('New folder'));
      expect(onAddFolder).toHaveBeenCalledWith('f1');

      await user.click(screen.getByTitle('Delete'));
      expect(onDelete).toHaveBeenCalledWith('f1');
    });

    it('disables New file and New folder buttons at MAX_DEPTH', () => {
      const node = { id: 'deep', type: 'folder', name: 'Deep Folder', expanded: false, children: [] };
      render(
        <TreeNode
          node={node}
          depth={20}
          selectedId={null}
          onSelect={vi.fn()}
          onUpdate={vi.fn()}
          onDelete={vi.fn()}
          onAddFile={vi.fn()}
          onAddFolder={vi.fn()}
        />
      );

      expect(screen.getByRole('button', { name: 'New file' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'New folder' })).toBeDisabled();
    });

    it('does not select a file or toggle a folder when clicking inside the rename input', async () => {
      const user = userEvent.setup();
      const onSelect = vi.fn();
      const onUpdate = vi.fn();
      const fileNode = { id: 'n1', type: 'file', name: 'Draft', content: '' };

      render(
        <TreeNode
          node={fileNode}
          depth={0}
          selectedId={null}
          onSelect={onSelect}
          onUpdate={onUpdate}
          onDelete={vi.fn()}
          onAddFile={vi.fn()}
          onAddFolder={vi.fn()}
        />
      );

      await user.click(screen.getByTitle('Rename'));
      const input = screen.getByRole('textbox');
      await user.click(input);
      expect(onSelect).not.toHaveBeenCalled();

      await user.clear(input);
      await user.type(input, 'Final Draft{Enter}');
      expect(onUpdate).toHaveBeenCalledTimes(1);
      expect(onSelect).not.toHaveBeenCalled();
    });
  });

  describe('ErrorBoundary', () => {
    it('catches render errors without exposing raw internal error messages', () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const secretMsg = 'INTERNAL_SECRET_STACK_TRACE_TOKEN';

      function Boom() {
        throw new Error(secretMsg);
      }

      const { container } = render(
        <ErrorBoundary>
          <Boom />
        </ErrorBoundary>
      );

      expect(screen.getByText(/something went wrong loading this file/i)).toBeInTheDocument();
      expect(container.textContent).not.toContain(secretMsg);
      expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
      expect(consoleSpy).toHaveBeenCalled();
    });
  });

  describe('Icon', () => {
    it('ignores Object.prototype keys instead of rendering inherited properties', () => {
      const { container: c1 } = render(<Icon name="constructor" />);
      const { container: c2 } = render(<Icon name="toString" />);
      expect(c1.innerHTML).toBe('');
      expect(c2.innerHTML).toBe('');
    });
  });
});
