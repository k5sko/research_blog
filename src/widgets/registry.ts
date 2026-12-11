import { mountEdgeOfStability } from './edge-of-stability';

export type WidgetMountFn = (
  container: HTMLElement,
  props: Record<string, string>,
) => void;

type WidgetModule = {
  default?: WidgetMountFn;
  mount?: WidgetMountFn;
};

/**
 * Shared interactive widgets available to every post.
 */
const SHARED_WIDGETS: Record<string, WidgetMountFn> = {
  'edge-of-stability': mountEdgeOfStability,
};

/**
 * Auto-discover post-local widgets placed inside any post directory:
 *   src/content/posts/<post-slug>/widgets/<widget-name>.ts
 *
 * Each module should export a default function `(container, props) => void`
 * (or named `export function mount(container, props)`).
 * Reference it in Markdown as `:::widget{name="<widget-name>"}` or `name="<post-slug>/<widget-name>"`.
 */
const localWidgetModules = import.meta.glob<WidgetModule>(
  ['../content/posts/*/widgets/*.{ts,js}', '!../content/posts/_*/**'],
  { eager: true },
);

export const WIDGET_REGISTRY: Record<string, WidgetMountFn> = {
  ...SHARED_WIDGETS,
};

for (const [filePath, mod] of Object.entries(localWidgetModules)) {
  const fn = mod.default || mod.mount;
  if (typeof fn !== 'function') continue;

  const match = filePath.match(/content\/posts\/([^/]+)\/widgets\/([^/]+)\.[jt]s$/);
  if (!match) continue;
  const [, postSlug, widgetName] = match;
  WIDGET_REGISTRY[`${postSlug}/${widgetName}`] = fn;
  if (!(widgetName in WIDGET_REGISTRY)) {
    WIDGET_REGISTRY[widgetName] = fn;
  }
}

export function mountWidgets(): void {
  const figures = document.querySelectorAll<HTMLElement>('[data-widget]');
  figures.forEach((figure) => {
    const name = figure.dataset.widget || '';
    const mountFn = WIDGET_REGISTRY[name];
    const target = figure.querySelector<HTMLElement>('.widget-mount') || figure;

    if (!mountFn) {
      target.innerHTML = `<div class="widget-loading">Unknown widget: <code>${name}</code></div>`;
      return;
    }

    let props: Record<string, string> = {};
    try {
      if (figure.dataset.props) {
        props = JSON.parse(figure.dataset.props);
      }
    } catch {
      props = {};
    }

    mountFn(target, props);
  });
}
