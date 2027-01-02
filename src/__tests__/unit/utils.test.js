import { describe, it, expect } from 'vitest';
import {
  generateId,
  sanitizeName,
  findNode,
  updateNode,
  deleteNode,
  addNodeToFolder,
  validateTreeNode,
  sanitizeTree,
} from '../../utils';

const sampleTree = () => [
  {
    id: 'folder-1',
    type: 'folder',
    name: 'Getting Started',
    expanded: true,
    children: [
      { id: 'file-1', type: 'file', name: 'Welcome', content: 'Hello world' },
      {
        id: 'folder-2',
        type: 'folder',
        name: 'Subfolder',
        expanded: false,
        children: [{ id: 'file-2', type: 'file', name: 'Deep Note', content: 'Nested' }],
      },
    ],
  },
  { id: 'file-root', type: 'file', name: 'Root Note', content: '' },
];

describe('utils — unit tests', () => {
  describe('generateId', () => {
    it('returns a non-empty unique UUID string', () => {
      const id1 = generateId();
      const id2 = generateId();
      expect(typeof id1).toBe('string');
      expect(id1.length).toBeGreaterThan(0);
      expect(id1).not.toBe(id2);
    });

    it('falls back to crypto.getRandomValues when crypto.randomUUID is unavailable', () => {
      const descriptor = Object.getOwnPropertyDescriptor(globalThis.crypto, 'randomUUID');
      Object.defineProperty(globalThis.crypto, 'randomUUID', {
        value: undefined,
        configurable: true,
      });
      try {
        const id1 = generateId();
        const id2 = generateId();
        const uuidV4Regex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
        expect(id1).toMatch(uuidV4Regex);
        expect(id2).toMatch(uuidV4Regex);
        expect(id1).not.toBe(id2);
      } finally {
        if (descriptor) {
          Object.defineProperty(globalThis.crypto, 'randomUUID', descriptor);
        } else {
          delete globalThis.crypto.randomUUID;
        }
      }
    });
  });

  describe('sanitizeName', () => {
    it('returns "Untitled" for non-string, empty, or whitespace-only inputs', () => {
      expect(sanitizeName(null)).toBe('Untitled');
      expect(sanitizeName(undefined)).toBe('Untitled');
      expect(sanitizeName(123)).toBe('Untitled');
      expect(sanitizeName('')).toBe('Untitled');
      expect(sanitizeName('   \t\n  ')).toBe('Untitled');
    });

    it('strips C0 and C1 control characters and trims surrounding whitespace', () => {
      expect(sanitizeName('  My\u0000\u0007\u001f\u007f\u009f Note  ')).toBe('My Note');
    });

    it('truncates names longer than 200 characters', () => {
      const longName = 'a'.repeat(250);
      const result = sanitizeName(longName);
      expect(result).toHaveLength(200);
      expect(result).toBe('a'.repeat(200));
    });
  });

  describe('findNode', () => {
    it('finds root and deeply nested nodes by id', () => {
      const tree = sampleTree();
      expect(findNode(tree, 'file-root')?.name).toBe('Root Note');
      expect(findNode(tree, 'file-2')?.name).toBe('Deep Note');
    });

    it('returns null when node id does not exist', () => {
      expect(findNode(sampleTree(), 'missing')).toBeNull();
    });
  });

  describe('updateNode', () => {
    it('updates a nested node immutably without mutating the original tree', () => {
      const original = sampleTree();
      const updated = updateNode(original, 'file-2', (n) => ({ ...n, name: 'Renamed' }));

      expect(findNode(updated, 'file-2')?.name).toBe('Renamed');
      expect(findNode(original, 'file-2')?.name).toBe('Deep Note');
      expect(updated).not.toBe(original);
    });
  });

  describe('deleteNode', () => {
    it('removes a root or nested node immutably', () => {
      const original = sampleTree();
      const withoutNested = deleteNode(original, 'file-2');
      expect(findNode(withoutNested, 'file-2')).toBeNull();
      expect(findNode(original, 'file-2')?.name).toBe('Deep Note');

      const withoutFolder = deleteNode(original, 'folder-1');
      expect(findNode(withoutFolder, 'folder-1')).toBeNull();
      expect(findNode(withoutFolder, 'file-root')?.name).toBe('Root Note');
    });
  });

  describe('addNodeToFolder', () => {
    it('appends a new node inside the target folder immutably', () => {
      const original = sampleTree();
      const newFile = { id: 'file-new', type: 'file', name: 'New', content: 'Body' };
      const updated = addNodeToFolder(original, 'folder-2', newFile);

      expect(findNode(updated, 'file-new')?.name).toBe('New');
      expect(findNode(original, 'file-new')).toBeNull();
    });
  });

  describe('validateTreeNode', () => {
    it('accepts valid file and folder nodes', () => {
      expect(validateTreeNode({ id: '1', type: 'file', name: 'Doc', content: 'abc' })).toBe(true);
      expect(validateTreeNode({ id: '2', type: 'file', name: 'NoContent' })).toBe(true);
      expect(validateTreeNode({ id: '3', type: 'folder', name: 'Dir', children: [] })).toBe(true);
    });

    it('rejects malformed nodes', () => {
      expect(validateTreeNode(null)).toBe(false);
      expect(validateTreeNode('str')).toBe(false);
      expect(validateTreeNode({ id: 123, type: 'file', name: 'BadId' })).toBe(false);
      expect(validateTreeNode({ id: '', type: 'file', name: 'EmptyId' })).toBe(false);
      expect(validateTreeNode({ id: '   ', type: 'file', name: 'BlankId' })).toBe(false);
      expect(validateTreeNode({ id: 'x'.repeat(129), type: 'file', name: 'TooLongId' })).toBe(false);
      expect(validateTreeNode({ id: '1', type: 'link', name: 'BadType' })).toBe(false);
      expect(validateTreeNode({ id: '1', type: 'file', name: 42 })).toBe(false);
      expect(validateTreeNode({ id: '1', type: 'file', name: 'Bad', content: {} })).toBe(false);
      expect(validateTreeNode({ id: '1', type: 'folder', name: 'Bad', children: 'nope' })).toBe(false);
    });
  });

  describe('sanitizeTree', () => {
    it('returns an empty array for non-array inputs', () => {
      expect(sanitizeTree(null)).toEqual([]);
      expect(sanitizeTree({})).toEqual([]);
      expect(sanitizeTree('invalid')).toEqual([]);
    });

    it('strips unexpected extra keys and deduplicates node IDs', () => {
      const dirty = [
        { id: 'dup', type: 'file', name: 'First', content: 'ok', evilExtra: 'drop-me' },
        { id: 'dup', type: 'file', name: 'Second', content: 'dupe' },
        { id: 'dir', type: 'folder', name: 'Dir', expanded: true, secretProp: 123, children: [
          { id: 'dup', type: 'file', name: 'Nested Dupe', content: 'skip' },
        ]},
      ];
      const clean = sanitizeTree(dirty);
      expect(clean).toEqual([
        { id: 'dup', type: 'file', name: 'First', content: 'ok' },
        { id: 'dir', type: 'folder', name: 'Dir', expanded: true, children: [] },
      ]);
      expect(Object.hasOwn(clean[0], 'evilExtra')).toBe(false);
      expect(Object.hasOwn(clean[1], 'secretProp')).toBe(false);
    });

    it('ignores addNodeToFolder when target id is missing or points to a file', () => {
      const original = sampleTree();
      const newFile = { id: 'f-x', type: 'file', name: 'X', content: '' };
      expect(addNodeToFolder(original, 'missing', newFile)).toEqual(original);
      expect(addNodeToFolder(original, 'file-root', newFile)).toEqual(original);
    });
    
    it('expands the target folder while inserting a child in one update', () => {
      const original = [{ id: 'collapsed', type: 'folder', name: 'Collapsed', expanded: false, children: [] }];
      const newFile = { id: 'child', type: 'file', name: 'Child', content: '' };
      const updated = addNodeToFolder(original, 'collapsed', newFile);
      expect(updated[0].expanded).toBe(true);
      expect(findNode(updated, 'child')).toEqual(newFile);
      expect(original[0].expanded).toBe(false);
    });

    it('rejects insertion into a folder at the maximum supported depth', () => {
      let tree = [{ id: 'deepest', type: 'folder', name: 'Deepest', expanded: false, children: [] }];
      for (let depth = 19; depth >= 0; depth -= 1) {
        tree = [{ id: `folder-${depth}`, type: 'folder', name: `Folder ${depth}`, expanded: true, children: tree }];
      }
      const child = { id: 'too-deep', type: 'file', name: 'Too deep', content: '' };
      const updated = addNodeToFolder(tree, 'deepest', child);
      expect(findNode(updated, 'too-deep')).toBeNull();
      expect(updated).toEqual(tree);
    });

    it('filters invalid nodes, sanitizes names, normalizes expanded flag and content', () => {
      const dirty = [
        null,
        { id: 'bad', type: 'symlink', name: 'Ignore' },
        { id: 'f1', type: 'folder', name: '\u0000Folder\n', expanded: 'yes', children: [
          { id: 'n1', type: 'file', name: '   ', content: undefined },
        ]},
      ];
      const clean = sanitizeTree(dirty);
      expect(clean).toHaveLength(1);
      expect(clean[0]).toEqual({
        id: 'f1',
        type: 'folder',
        name: 'Folder',
        expanded: true,
        children: [{ id: 'n1', type: 'file', name: 'Untitled', content: '' }],
      });
    });

    it('caps file content length at 1,000,000 characters', () => {
      const huge = 'x'.repeat(1_000_050);
      const [file] = sanitizeTree([{ id: 'big', type: 'file', name: 'Big', content: huge }]);
      expect(file.content).toHaveLength(1_000_000);
    });

    it('truncates nesting beyond MAX_DEPTH (20)', () => {
      let node = { id: 'leaf', type: 'file', name: 'Leaf', content: 'hi' };
      for (let i = 25; i >= 0; i--) {
        node = { id: `dir-${i}`, type: 'folder', name: `Dir ${i}`, expanded: true, children: [node] };
      }
      const clean = sanitizeTree([node]);
      let depth = 0;
      let cursor = clean[0];
      while (cursor && cursor.children && cursor.children.length > 0) {
        depth += 1;
        cursor = cursor.children[0];
      }
      expect(depth).toBeLessThanOrEqual(20);
      expect(findNode(clean, 'leaf')).toBeNull();
    });
  });
});
