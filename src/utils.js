export const generateId = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40; // RFC 4122 version 4
    bytes[8] = (bytes[8] & 0x3f) | 0x80; // RFC 4122 variant 10
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"));
    return `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-${hex.slice(10, 16).join("")}`;
  }
  throw new Error("Cryptographically secure random number generator is unavailable.");
};

export const MAX_DEPTH = 20;
const MAX_ID_LENGTH = 128;
const MAX_CONTENT_LENGTH = 1000000;

export function sanitizeName(name) {
  if (typeof name !== 'string') return 'Untitled';
  // Strip control chars, trim, and limit to 200 chars
  return Array.from(name)
    .filter((char) => {
      const code = char.charCodeAt(0);
      return !((code >= 0 && code <= 31) || (code >= 127 && code <= 159));
    })
    .join('')
    .trim()
    .substring(0, 200) || 'Untitled';
}

export function findNode(tree, id, depth = 0) {
  if (depth > MAX_DEPTH) return null;
  for (const node of tree) {
    if (node.id === id) return node;
    if (node.type === "folder" && node.children) {
      const found = findNode(node.children, id, depth + 1);
      if (found) return found;
    }
  }
  return null;
}

export function getNodeDepth(tree, id, depth = 0) {
  if (depth > MAX_DEPTH) return -1;
  for (const node of tree) {
    if (node.id === id) return depth;
    if (node.type === "folder" && node.children) {
      const found = getNodeDepth(node.children, id, depth + 1);
      if (found !== -1) return found;
    }
  }
  return -1;
}

export function updateNode(tree, id, updater, depth = 0) {
  if (depth > MAX_DEPTH) return tree;
  return tree.map((node) => {
    if (node.id === id) return updater(node);
    if (node.type === "folder" && node.children) {
      return { ...node, children: updateNode(node.children, id, updater, depth + 1) };
    }
    return node;
  });
}

export function deleteNode(tree, id, depth = 0) {
  if (depth > MAX_DEPTH) return tree;
  return tree
    .filter((n) => n.id !== id)
    .map((node) => {
      if (node.type === "folder" && node.children) {
        return { ...node, children: deleteNode(node.children, id, depth + 1) };
      }
      return node;
    });
}

export function addNodeToFolder(tree, folderId, newNode, depth = 0) {
  if (depth > MAX_DEPTH) return tree;
  return tree.map((node) => {
    if (node.id === folderId && node.type === "folder") {
      if (depth >= MAX_DEPTH) return node;
      return {
        ...node,
        expanded: true,
        children: [...(node.children || []), newNode],
      };
    }
    if (node.type === "folder" && node.children) {
      return {
        ...node,
        children: addNodeToFolder(node.children, folderId, newNode, depth + 1),
      };
    }
    return node;
  });
}

export function validateTreeNode(node) {
  if (!node || typeof node !== 'object') return false;
  if (typeof node.id !== 'string' || node.id.trim().length === 0 || node.id.length > MAX_ID_LENGTH) return false;
  if (node.type !== 'file' && node.type !== 'folder') return false;
  if (typeof node.name !== 'string') return false;
  if (node.type === 'file' && typeof node.content !== 'string' && typeof node.content !== 'undefined') return false;
  if (node.type === 'folder' && node.children && !Array.isArray(node.children)) return false;
  return true;
}

export function sanitizeTree(tree, depth = 0, seenIds = new Set()) {
  if (!Array.isArray(tree)) return [];
  if (depth > MAX_DEPTH) return []; // Truncate at max depth

  const result = [];
  for (const node of tree) {
    if (!validateTreeNode(node)) continue;
    if (seenIds.has(node.id)) continue;
    seenIds.add(node.id);

    if (node.type === 'file') {
      result.push({
        id: node.id,
        type: 'file',
        name: sanitizeName(node.name),
        content: typeof node.content === 'string' ? node.content.substring(0, MAX_CONTENT_LENGTH) : '',
      });
    } else {
      result.push({
        id: node.id,
        type: 'folder',
        name: sanitizeName(node.name),
        expanded: !!node.expanded,
        children: sanitizeTree(node.children || [], depth + 1, seenIds),
      });
    }
  }
  return result;
}
