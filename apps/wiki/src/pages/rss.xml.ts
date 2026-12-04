import rss from "@astrojs/rss";
import { SITE_DESCRIPTION, SITE_NAME, publishedPosts } from "../lib/site";

export async function GET(context: { site?: URL }) {
  const posts = await publishedPosts(100);

  return rss({
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    site: context.site ?? "https://wiki.meark.cn",
    items: posts.map((post) => ({
      title: post.title,
      description: post.description,
      pubDate: new Date(post.publishedAt ?? post.updatedAt),
      link: `/posts/${post.slug}/`,
      categories: [post.category, ...post.tags],
    })),
    customData: "<language>zh-cn</language>",
  });
}
