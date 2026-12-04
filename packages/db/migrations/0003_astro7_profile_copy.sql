-- Astro 站群升级到 7 后，主站作品卡的默认技术栈文案跟随更新。
-- 只替换旧默认串，后台自定义过的值不会被覆盖。
UPDATE profile_entries
SET value_json = replace(
  value_json,
  '"stack":"Astro 5 · Cloudflare Workers · D1"',
  '"stack":"Astro 7 · Cloudflare Workers · D1"'
)
WHERE site = 'web' AND section = 'works' AND key = 'meark-main';

UPDATE profile_entries
SET value_json = replace(
  value_json,
  '"stack":"Astro 5 · D1 · Cloudflare"',
  '"stack":"Astro 7 · D1 · Cloudflare"'
)
WHERE site = 'web' AND section = 'works' AND key = 'wiki';

UPDATE profile_entries
SET value_json = replace(value_json, 'Astro 5 服务端输出', 'Astro 7 服务端输出')
WHERE site = 'web' AND section = 'works' AND key = 'wiki';
