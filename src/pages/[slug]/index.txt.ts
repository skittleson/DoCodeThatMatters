import { getCollection, type CollectionEntry } from 'astro:content';
import type { GetStaticPaths } from 'astro';
import { markdownToPlainText, stripExt } from '../../lib/markdownToText';

export const getStaticPaths: GetStaticPaths = async () => {
  const posts = await getCollection('blog');
  return posts.map((post) => ({
    params: { slug: stripExt(post.id) },
    props: { post },
  }));
};

export async function GET({
  props,
  site,
}: {
  props: { post: CollectionEntry<'blog'> };
  site?: URL;
}) {
  const { post } = props;
  const siteUrl = site ? site.href.replace(/\/$/, '') : 'https://docodethatmatters.com';
  const slug = stripExt(post.id);
  const date = post.data.date?.toISOString().slice(0, 10) ?? '';
  const header = `# ${post.data.title}\n\nURL: ${siteUrl}/${slug}/ | Date: ${date}\n\n`;
  const text = header + markdownToPlainText(post.body);
  return new Response(text, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
