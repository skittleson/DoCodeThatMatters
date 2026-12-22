const API_BASE = 'https://api.github.com';
const OWNER = 'skittleson';
const REPO = 'DoCodeThatMatters';
const BRANCH = 'master';

export interface PostFile {
  name: string;
  path: string;
  sha: string;
  download_url: string;
  modified?: Date;
  date: Date;
}

export async function authenticate(token: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/user`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function getBranchSha(token: string): Promise<string> {
  const res = await fetch(`${API_BASE}/repos/${OWNER}/${REPO}/branches/${BRANCH}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const json = await res.json();
  return json.commit.sha;
}

function parseFrontmatterFromContent(content: string): { date: Date; modified?: Date } {
  const fmMatch = content.match(/^---\n([\s\S]*?)\n---/);
  if (!fmMatch) throw new Error('No frontmatter found');
  const fm = fmMatch[1];
  const dateLine = fm.match(/^date:\s*(.+)$/m);
  const modifiedLine = fm.match(/^modified:\s*(.+)$/m);
  return {
    date: new Date(dateLine ? dateLine[1].trim() : '1970-01-01'),
    modified: modifiedLine ? new Date(modifiedLine[1].trim()) : undefined,
  };
}

export async function getBlogPosts(token: string): Promise<PostFile[]> {
  const res = await fetch(`${API_BASE}/repos/${OWNER}/${REPO}/contents/src/content/blog`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`GitHub API error ${res.status}: ${err}`);
  }
  const items: PostFile[] = await res.json();
  if (!Array.isArray(items)) {
    throw new Error('Unexpected response from GitHub API: not an array');
  }
  const mdPosts = items.filter((i: PostFile) => i.name.endsWith('.md'));
  const results = mdPosts.map((post) => {
    let content: string;
    try {
      content = Buffer.from(post.content, 'base64').toString('utf-8');
    } catch {
      content = '';
    }
    let date = new Date('1970-01-01');
    let modified: Date | undefined;
    try {
      ({ date, modified } = parseFrontmatterFromContent(content));
    } catch {
      date = new Date('1970-01-01');
    }
    return { ...post, date, modified };
  });
  return results.sort(
    (a, b) =>
      (b.modified?.valueOf() ?? b.date?.valueOf() ?? 0) -
      (a.modified?.valueOf() ?? a.date?.valueOf() ?? 0),
  );
}

export async function createOrUpdatePost(
  token: string,
  slug: string,
  content: string,
  message: string,
  existingSha?: string,
): Promise<void> {
  const path = `src/content/blog/${slug}.md`;
  const body: Record<string, unknown> = {
    message,
    content: btoa(unescape(encodeURIComponent(content))),
    branch: BRANCH,
  };
  if (existingSha) {
    body.sha = existingSha;
  } else {
    const branchSha = await getBranchSha(token);
    body.sha = branchSha;
  }
  const res = await fetch(`${API_BASE}/repos/${OWNER}/${REPO}/contents/${path}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`GitHub API error ${res.status}: ${err}`);
  }
}

export async function getPostContent(token: string, slug: string): Promise<string> {
  const res = await fetch(`${API_BASE}/repos/${OWNER}/${REPO}/contents/src/content/blog/${slug}.md`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`GitHub API error ${res.status}: ${err}`);
  }
  const json = await res.json();
  const bytes = Uint8Array.from(atob((json.content as string).replace(/\n/g, '')), c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
