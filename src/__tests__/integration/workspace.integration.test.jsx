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

  it('renames a file inline and deletes it cleanly when confirmed', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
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

    expect(screen.queryByText('Sprint Checklist')).not.toBeInTheDocument();
    expect(screen.queryByTestId('mock-editor')).not.toBeInTheDocument();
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
