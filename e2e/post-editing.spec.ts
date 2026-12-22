import { test, expect } from '@playwright/test';

// Fixed throwaway post. The editor derives the slug from the title, so
// TEST_TITLE must slugify to TEST_SLUG.
const TEST_SLUG = 'e2e-dctm-throwaway';
const TEST_TITLE = 'e2e dctm throwaway';
// A second title used only by the "renamed title" test; its slug must never
// appear as a file (the post keeps TEST_SLUG).
const RENAMED_TITLE = 'e2e renamed title zz';
const RENAMED_SLUG = 'e2e-renamed-title-zz';

const API = 'https://api.github.com/repos/skittleson/DoCodeThatMatters';

function ghHeaders(): Record<string, string> {
  return {
    Authorization: `Bearer ${process.env.GH_TOKEN}`,
    'Content-Type': 'application/json',
  };
}

// Delete a blog file via the GitHub contents API (GET for sha, then DELETE).
// No-op when the file does not exist. Keeps master clean between runs.
async function deletePostFile(slug: string): Promise<void> {
  const url = `${API}/contents/src/content/blog/${slug}.md`;
  const res = await fetch(`${url}?ref=master`, { headers: ghHeaders() });
  if (res.status === 404) return;
  if (!res.ok) throw new Error(`GitHub GET ${slug} failed: ${res.status}`);
  const json = (await res.json()) as { sha: string };
  const del = await fetch(url, {
    method: 'DELETE',
    headers: ghHeaders(),
    body: JSON.stringify({
      message: `e2e: remove ${slug}`,
      sha: json.sha,
      branch: 'master',
    }),
  });
  if (!del.ok && del.status !== 404) {
    throw new Error(`GitHub DELETE ${slug} failed: ${del.status}`);
  }
}

async function listBlogFileNames(): Promise<string[]> {
  const res = await fetch(`${API}/contents/src/content/blog`, { headers: ghHeaders() });
  if (!res.ok) throw new Error(`GitHub list failed: ${res.status}`);
  const items = (await res.json()) as Array<{ name: string }>;
  return items.map((i) => i.name);
}

// Inject the token before any page script runs, then load the editor and make
// the metadata <details> panel reachable for fill().
async function openEditor(page: import('@playwright/test').Page, url: string): Promise<void> {
  await page.addInitScript(
    (t) => localStorage.setItem('gh_blog_admin_token', t),
    process.env.GH_TOKEN,
  );
  await page.goto(url);
  await page.waitForSelector('.CodeMirror');
  if (url.includes('slug=')) {
    await page.waitForFunction(
      () => {
        const wrap = document.querySelector('.CodeMirror');
        const cm = wrap && (wrap as any).CodeMirror;
        const title = document.getElementById('title') as HTMLInputElement | null;
        return !!cm && cm.getValue().length > 0 && !!title && title.value.length > 0;
      },
      undefined,
      { timeout: 15000 },
    );
  }
  await page.evaluate(() => {
    const d = document.querySelector('details');
    if (d) (d as HTMLDetailsElement).open = true;
  });
}

// Open every collapsed <details> panel — the "Edit Metadata" group lives inside
// one — so its inputs are visible before fill()/inputValue() act on them.
async function openMeta(page: import('@playwright/test').Page): Promise<void> {
  await page.evaluate(() => {
    document.querySelectorAll('details').forEach((d) => {
      (d as HTMLDetailsElement).open = true;
    });
  });
}

async function setBody(page: import('@playwright/test').Page, text: string): Promise<void> {
  await page.evaluate(
    (t) => {
      const wrap = document.querySelector('.CodeMirror');
      const cm = wrap && wrap.CodeMirror;
      if (!cm) throw new Error('CodeMirror instance not found');
      cm.setValue(t);
    },
    text,
  );
}

async function getBody(page: import('@playwright/test').Page): Promise<string> {
  return page.evaluate(() => {
    const wrap = document.querySelector('.CodeMirror');
    const cm = wrap && wrap.CodeMirror;
    if (!cm) throw new Error('CodeMirror instance not found');
    return cm.getValue();
  });
}

async function save(page: import('@playwright/test').Page): Promise<void> {
  await page.locator('.btn-row button[type=submit]').click();
  await page.waitForURL(/\/admin\/?$/, { timeout: 20000 });
}

test.describe('post create + edit (live GitHub write)', () => {
  test.skip(!!process.env.GH_TOKEN === false, 'GH_TOKEN required for live-write E2E');

  test.beforeAll(async () => {
    await deletePostFile(TEST_SLUG);
    await deletePostFile(RENAMED_SLUG);
  });

  test.afterAll(async () => {
    await deletePostFile(TEST_SLUG);
    await deletePostFile(RENAMED_SLUG);
  });

  test('create then re-open preserves body', async ({ page }) => {
    const UNIQUE_A =
      'e2e unique marker ALPHA-7f3c.\n\nSecond paragraph after a blank line.\n\nThird paragraph closes the document.';
    await openEditor(page, '/edit/');
    await openMeta(page);
    await page.fill('#title', TEST_TITLE);
    await setBody(page, UNIQUE_A);
    await save(page);

    await openEditor(page, `/edit/?slug=${TEST_SLUG}`);
    await openMeta(page);
    const body = await getBody(page);
    expect(body).toContain('ALPHA-7f3c');
    expect(body).toContain('Second paragraph after a blank line.');
    expect(await page.inputValue('#title')).toBe(TEST_TITLE);
  });

  test('edit body mid-document preserves the rest', async ({ page }) => {
    await openEditor(page, `/edit/?slug=${TEST_SLUG}`);
    await openMeta(page);
    await page.evaluate(() => {
      const wrap = document.querySelector('.CodeMirror');
      const cm = wrap && wrap.CodeMirror;
      if (!cm) throw new Error('CodeMirror instance not found');
      cm.setValue('line-one-alpha\nline-two-beta\nline-three-gamma');
      cm.setCursor({ line: 1, ch: 4 });
      cm.focus();
    });
    await page.keyboard.type('-inserted');

    const body = await getBody(page);
    expect(body).toContain('line-one-alpha');
    expect(body).toContain('line-three-gamma');
    expect(body).toContain('inserted');

    await save(page);

    await openEditor(page, `/edit/?slug=${TEST_SLUG}`);
    await openMeta(page);
    const persisted = await getBody(page);
    expect(persisted).toContain('line-one-alpha');
    expect(persisted).toContain('line-three-gamma');
    expect(persisted).toContain('inserted');
  });

  test('keywords round-trip', async ({ page }) => {
    await openEditor(page, `/edit/?slug=${TEST_SLUG}`);
    await openMeta(page);
    await page.fill('#keywords', 'alpha, beta');
    await save(page);

    await openEditor(page, `/edit/?slug=${TEST_SLUG}`);
    await openMeta(page);
    const keywords = await page.inputValue('#keywords');
    expect(keywords).toContain('alpha');
    expect(keywords).toContain('beta');
  });

  test('changed title does not create duplicate', async ({ page }) => {
    await openEditor(page, `/edit/?slug=${TEST_SLUG}`);
    await openMeta(page);
    await page.fill('#title', RENAMED_TITLE);
    await save(page);

    const names = await listBlogFileNames();
    expect(names).not.toContain(`${RENAMED_SLUG}.md`);
  });
});