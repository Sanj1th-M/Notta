import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../App';

// Mock the BlockNote-backed Editor component so jsdom integration tests
// verify App orchestration, persistence, and state transitions reliably.
vi.mock('../../components/Editor', () => ({
  default: function MockEditor({ node, onSave, theme }) {
    return (
      <div data-testid="mock-editor" data-theme={theme}>
        <h1>{node.name}</h1>
        <p>{node.content}</p>
        <button type="button" onClick={() => onSave(node.id, `${node.name} (edited)`, 'Updated content')}>
          Mock Save
        </button>
      </div>
    );
  },
}));

describe('App workspace — integration tests', () => {
  it('loads the default workspace and opens a note when clicked', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByText('Getting Started')).toBeInTheDocument();
    expect(screen.getByText('Welcome')).toBeInTheDocument();

    await user.click(screen.getByText('Welcome'));
    const editor = screen.getByTestId('mock-editor');
    expect(within(editor).getByRole('heading', { name: 'Welcome' })).toBeInTheDocument();
  });

  it('creates a new file via CreateModal and persists it to localStorage', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByTitle('New item'));
    await user.type(screen.getByPlaceholderText(/ideas, notes, tasks/i), 'Integration Note');
    await user.click(screen.getByRole('button', { name: /create file/i }));

    expect(screen.getByRole('heading', { name: 'Integration Note' })).toBeInTheDocument();

    const stored = JSON.parse(localStorage.getItem('nottaa:workspace:local'));
    expect(stored.some((n) => n.name === 'Integration Note' && n.type === 'file')).toBe(true);
  });

  it('creates and opens an empty root file immediately from EmptyState without opening a modal', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /create new file/i }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const editor = screen.getByTestId('mock-editor');
    expect(within(editor).getByRole('heading', { name: 'Untitled Note' })).toBeInTheDocument();

    const stored = JSON.parse(localStorage.getItem('nottaa:workspace:local'));
    expect(stored.some((n) => n.name === 'Untitled Note' && n.type === 'file' && n.content === '')).toBe(true);
  });

  it('prompts for a name when clicking New file on a folder instead of creating Untitled Note', async () => {
    const user = userEvent.setup();
    render(<App />);

    const folderNode = screen.getByText('Getting Started').closest('.tree-node');
    await user.click(within(folderNode).getByTitle('New file'));

    expect(screen.getByRole('dialog', { name: /create new file/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^folder$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveAttribute('placeholder', 'e.g., Ideas, Notes, Tasks...');
    expect(screen.queryByText('Untitled Note')).not.toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText('Untitled Note')).not.toBeInTheDocument();

    await user.click(within(folderNode).getByTitle('New file'));
    await user.type(screen.getByLabelText('Name'), 'Named Note');
    await user.click(screen.getByRole('button', { name: /create file/i }));

    expect(screen.getByRole('heading', { name: 'Named Note' })).toBeInTheDocument();
    const stored = JSON.parse(localStorage.getItem('nottaa:workspace:local'));
    expect(stored[0].children.some((n) => n.name === 'Named Note' && n.type === 'file')).toBe(true);
    expect(stored[0].children.some((n) => n.name === 'Untitled Note')).toBe(false);
  });

  it('prompts for a name when clicking New folder on a folder instead of creating New Folder', async () => {
    const user = userEvent.setup();
    render(<App />);

    const folderNode = screen.getByText('Getting Started').closest('.tree-node');
    await user.click(within(folderNode).getByTitle('New folder'));

    expect(screen.getByRole('dialog', { name: /create new folder/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^file$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveAttribute('placeholder', 'e.g., Personal, Work...');
    expect(screen.queryByText('New Folder')).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Name'), 'Projects');
    await user.click(screen.getByRole('button', { name: /create folder/i }));

    const stored = JSON.parse(localStorage.getItem('nottaa:workspace:local'));
    expect(stored[0].children.some((n) => n.name === 'Projects' && n.type === 'folder')).toBe(true);
    expect(stored[0].children.some((n) => n.name === 'New Folder')).toBe(false);
  });

  it('saves editor changes and persists updated note content', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByText('Welcome'));
    await user.click(screen.getByRole('button', { name: /mock save/i }));

    expect(within(screen.getByTestId('mock-editor')).getByRole('heading', { name: 'Welcome (edited)' })).toBeInTheDocument();
    expect(within(document.querySelector('.sidebar-content')).getByText('Welcome (edited)')).toBeInTheDocument();
    const stored = JSON.parse(localStorage.getItem('nottaa:workspace:local'));
    const updatedFile = stored[0].children.find((c) => c.id === 'file-1');
    expect(updatedFile.content).toBe('Updated content');
  });

  it('renames a file inline and deletes it cleanly when confirmed in-app', async () => {
    const user = userEvent.setup();
    render(<App />);

    const noteNode = screen.getByText('To-do list').closest('.tree-node');
    await user.click(within(noteNode).getByTitle('Rename'));
    const input = screen.getByRole('textbox');
    await user.clear(input);
    await user.type(input, 'Sprint Checklist{Enter}');

    const sidebar = document.querySelector('.sidebar-content');
    expect(within(sidebar).getByText('Sprint Checklist')).toBeInTheDocument();

    await user.click(within(sidebar).getByText('Sprint Checklist'));
    expect(screen.getByTestId('mock-editor')).toBeInTheDocument();

    const renamedNode = within(sidebar).getByText('Sprint Checklist').closest('.tree-node');
    await user.click(within(renamedNode).getByTitle('Delete'));

    const dialog = screen.getByRole('dialog', { name: /delete note/i });
    expect(dialog).toHaveTextContent('Sprint Checklist');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(within(sidebar).getByText('Sprint Checklist')).toBeInTheDocument();

    await user.click(within(renamedNode).getByTitle('Delete'));
    const confirmDialog = screen.getByRole('dialog', { name: /delete note/i });
    await user.click(within(confirmDialog).getByRole('button', { name: 'Delete' }));

    expect(screen.queryByText('Sprint Checklist')).not.toBeInTheDocument();
    expect(screen.queryByTestId('mock-editor')).not.toBeInTheDocument();
  });

  it('deletes a non-empty folder via confirmation modal and closes any active note inside it', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByText('Welcome'));
    expect(screen.getByTestId('mock-editor')).toBeInTheDocument();

    const folderNode = screen.getByText('Getting Started').closest('.tree-node');
    await user.click(within(folderNode).getByTitle('Delete'));

    const dialog = screen.getByRole('dialog', { name: /delete folder/i });
    expect(dialog).toHaveTextContent(/all items inside this folder will also be deleted/i);
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(screen.queryByText('Getting Started')).not.toBeInTheDocument();
    expect(screen.queryByTestId('mock-editor')).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('nottaa:workspace:local'))).toEqual([]);
  });

  it('toggles theme through SettingsModal and persists it to localStorage and DOM', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getAllByText('Nottaa')[0]);
    await user.click(screen.getAllByRole('button', { name: /settings/i })[0]);
    await user.click(screen.getByRole('button', { name: /dark mode/i }));
    await user.click(screen.getByRole('button', { name: /done/i }));

    expect(localStorage.getItem('theme')).toBe('dark');
    expect(document.documentElement.classList.contains('dark-theme')).toBe(true);
    expect(document.body.classList.contains('dark-theme')).toBe(true);
  });

  it('recovers gracefully from corrupted localStorage JSON', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    localStorage.setItem('nottaa:workspace:local', '{not-valid-json');

    render(<App />);
    expect(screen.getByText('Getting Started')).toBeInTheDocument();
    expect(warnSpy).toHaveBeenCalled();
  });
});
