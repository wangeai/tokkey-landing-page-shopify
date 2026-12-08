import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Liquid } from 'liquidjs';

export const themeRoot = fileURLToPath(new URL('../', import.meta.url));
export const previewRoot = fileURLToPath(new URL('./', import.meta.url));
export const routes = new Map([
  ['/', { template: 'index', title: 'Tokkey' }],
  ['/pages/software', { template: 'page.software', title: 'Software' }],
  ['/pages/about', { template: 'page.about', title: 'About' }],
  ['/pages/blog', { template: 'page.blog', title: 'Blog' }],
  ['/pages/docs', { template: 'page.docs', title: 'Docs' }],
  ['/pages/faq', { template: 'page.faq', title: 'FAQ' }],
  ['/pages/running-large-moe-models-faster-on-mac', {
    template: 'page.running-large-moe-models-faster-on-mac', title: 'Running Large MoE Models Faster on Mac',
  }],
  ['/products/tokkey-deposit-reservation', { template: 'product.deposit', title: 'Reserve Tokkey', product: true }],
]);

export function parseThemeJSON(source) {
  return JSON.parse(source.replace(/^\s*\/\*[\s\S]*?\*\//, ''));
}

// Only adapt Shopify's authoring tags; markup, styles and animation scripts stay in their original files.
function adapt(source, filename) {
  return source
    .replace(/{%-?\s*doc\s*-?%}[\s\S]*?{%-?\s*enddoc\s*-?%}/g, '')
    .replace(/{%-?\s*schema\s*-?%}[\s\S]*?{%-?\s*endschema\s*-?%}/g, '')
    .replace(/{%-?\s*(stylesheet|style)\s*-?%}/g, `<style data-theme-source="${filename}">`)
    .replace(/{%-?\s*end(stylesheet|style)\s*-?%}/g, '</style>')
    .replace(/{%-?\s*layout\s+none\s*-?%}/g, '');
}

async function templates() {
  const result = {};
  for (const directory of ['snippets', 'sections', 'layout', 'templates']) {
    for (const filename of await fs.readdir(path.join(themeRoot, directory))) {
      if (!filename.endsWith('.liquid')) continue;
      const name = filename.slice(0, -7);
      const source = adapt(await fs.readFile(path.join(themeRoot, directory, filename), 'utf8'), `${directory}/${filename}`);
      result[`${directory}/${name}`] = source;
      if (directory === 'snippets') result[name] = source;
    }
  }
  return result;
}

function createEngine(source, globals, translations) {
  const engine = new Liquid({ templates: source, globals, strictFilters: true, cache: false });
  const localAsset = name => `/assets/${encodeURIComponent(String(name))}`;
  engine.registerFilter('asset_url', localAsset);
  engine.registerFilter('file_url', name => `/__preview/files/${encodeURIComponent(String(name))}`);
  engine.registerFilter('stylesheet_tag', url => `<link rel="stylesheet" href="${url}">`);
  engine.registerFilter('script_tag', url => `<script src="${url}"></script>`);
  engine.registerFilter('json', value => JSON.stringify(value ?? null).replaceAll('<', '\\u003c'));
  engine.registerFilter('image_url', value => typeof value === 'string' ? value : value?.src || '');
  engine.registerFilter('money_without_currency', value => (Number(value || 0) / 100).toFixed(2));
  engine.registerFilter('t', key => String(key).split('.').reduce((value, part) => value?.[part], translations) ?? key);
  return engine;
}

export async function renderPage(pathname, origin) {
  const route = routes.get(pathname);
  if (!route) return null;
  const [source, config, translations] = await Promise.all([
    templates(),
    fs.readFile(path.join(themeRoot, 'config/settings_data.json'), 'utf8').then(parseThemeJSON),
    fs.readFile(path.join(themeRoot, 'locales/en.default.json'), 'utf8').then(parseThemeJSON),
  ]);
  const globals = {
    settings: config.current,
    request: { locale: { iso_code: 'en' }, origin, path: pathname, page_type: route.product ? 'product' : pathname === '/' ? 'index' : 'page', design_mode: false },
    routes: { root_url: '/', cart_url: '/cart' },
    shop: { name: 'Tokkey', description: 'Your AI, on your Mac.' },
    cart: { currency: { iso_code: 'USD' } },
    page_title: route.title, page_description: '', current_page: 1, canonical_url: `${origin}${pathname}`,
    product: { title: 'Tokkey Deposit Reservation', price: 500, selected_or_first_available_variant: { id: 'preview-reservation' } },
    content_for_header: '',
  };
  if (route.product) {
    return createEngine(source, globals, translations).renderFile('templates/product.deposit', globals);
  }
  const composition = parseThemeJSON(await fs.readFile(path.join(themeRoot, `templates/${route.template}.json`), 'utf8'));
  let content = '';
  for (const id of composition.order) {
    const definition = composition.sections[id];
    if (definition.disabled) continue;
    const section = {
      id, settings: definition.settings || {},
      blocks: (definition.block_order || Object.keys(definition.blocks || {})).map(blockId => ({
        id: blockId, ...definition.blocks[blockId], shopify_attributes: '',
      })),
    };
    const context = { ...globals, section };
    const markup = await createEngine(source, context, translations).renderFile(`sections/${definition.type}`, context);
    content += `<div id="shopify-section-${id}" class="shopify-section" data-preview-section="${definition.type}">${markup}</div>`;
  }
  const context = { ...globals, content_for_layout: content };
  return createEngine(source, context, translations).renderFile(`layout/${composition.layout || 'tokkey'}`, context);
}
