import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../App';
import { sanitizeName, sanitizeTree } from '../../utils';

vi.mock('../../components/Editor', () => ({
  default: function MockEditor() {
    return <div data-testid="mock-editor" />;
  },
}));

describe('SSDLC security regression tests', () => {
  it('escapes XSS payloads in node names loaded from localStorage instead of executing HTML', () => {
    const xssPayload = '<img src=x onerror="window.__xss=true" />';
    localStorage.setItem(
      'nottaa:workspace:local',
      JSON.stringify([{ id: 'xss-1', type: 'file', name: xssPayload, content: '' }])
    );

    render(<App />);

    expect(window.__xss).toBeUndefined();
    expect(screen.getByText(xssPayload)).toBeInTheDocument();
    expect(document.querySelector('img[src="x"]')).toBeNull();
  });

  it('escapes XSS payloads in the delete confirmation modal', async () => {
    const user = userEvent.setup();
    const xssPayload = '<img src=x onerror="window.__xssDelete=true" />';
    localStorage.setItem(
      'nottaa:workspace:local',
      JSON.stringify([{ id: 'xss-del', type: 'file', name: xssPayload, content: '' }])
    );

    render(<App />);
    await user.click(screen.getByTitle('Delete'));

    const dialog = screen.getByRole('dialog', { name: /delete note/i });
    expect(dialog).toHaveTextContent(xssPayload);
    expect(window.__xssDelete).toBeUndefined();
    expect(document.querySelector('img[src="x"]')).toBeNull();
  });

  it('ignores invalid theme values stored in localStorage', () => {
    localStorage.setItem('theme', 'dark-theme"><script>alert(1)</script>');

    render(<App />);
    expect(document.documentElement.classList.contains('dark-theme')).toBe(false);
    expect(localStorage.getItem('theme')).toBe('light');
  });

  it('drops invalid or malformed node shapes loaded from untrusted localStorage', () => {
    localStorage.setItem(
      'nottaa:workspace:local',
      JSON.stringify([
        { id: 1, type: 'file', name: 'BadId' },
        { id: '2', type: 'script', name: 'BadType' },
        { id: '3', type: 'file', name: 'Valid\u0000\u0008Name', content: 'ok' },
      ])
    );

    render(<App />);
    expect(screen.queryByText('BadId')).not.toBeInTheDocument();
    expect(screen.queryByText('BadType')).not.toBeInTheDocument();
    expect(screen.getByText('ValidName')).toBeInTheDocument();
  });

  it('prevents control-char injection and excessive length in names and file payloads', () => {
    const nastyName = `\u0000\u001b[31m${'A'.repeat(300)}\u007f`;
    expect(sanitizeName(nastyName)).toBe(`[31m${'A'.repeat(196)}`);

    const [sanitized] = sanitizeTree([
      { id: 'dos-1', type: 'file', name: nastyName, content: 'B'.repeat(1_200_000) },
    ]);
    expect(sanitized.name).toHaveLength(200);
    expect(sanitized.content).toHaveLength(1_000_000);
  });

  it('prevents unbounded recursion DoS on deeply nested localStorage payloads', () => {
    let nested = { id: 'deep-leaf', type: 'file', name: 'Deep', content: '' };
    for (let i = 0; i < 40; i++) {
      nested = { id: `d-${i}`, type: 'folder', name: `D${i}`, expanded: true, children: [nested] };
    }
    const clean = sanitizeTree([nested]);
    expect(clean).toHaveLength(1);

    let depth = 0;
    let cur = clean[0];
    while (cur?.children?.length) {
      depth += 1;
      cur = cur.children[0];
    }
    expect(depth).toBeLessThanOrEqual(20);
  });

  it('fails gracefully when localStorage access throws SecurityError', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Access denied', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Access denied', 'SecurityError');
    });

    render(<App />);
    expect(screen.getByText('Getting Started')).toBeInTheDocument();
    expect(warnSpy).toHaveBeenCalled();
  });

  it('alerts the user when saving to localStorage fails (QuotaExceededError)', async () => {
    const user = userEvent.setup();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });

    render(<App />);
    await user.click(screen.getByTitle('New item'));
    await user.type(screen.getByPlaceholderText(/ideas, notes, tasks/i), 'Unsaved Note');
    await user.click(screen.getByRole('button', { name: /create file/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/could not save changes locally/i);
  });
});
