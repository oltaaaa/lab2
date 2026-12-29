import { z } from 'zod';

const line = z.string().trim().max(160);
const text = z.string().trim().max(4000);
export const HOME_SECTIONS = ['welcome', 'categories', 'featured', 'steps', 'reviews', 'locations', 'cta'];

/** Every editable block of the website and its fields. */
export const cmsSchemas = {
  announcement: z.object({ enabled: z.boolean(), text: line }),
  hero: z.object({ badge: line, title: line.min(1), subtitle: text, button_text: line.min(1) }),
  welcome: z.object({ title: line, text }),
  steps: z.object({ title: line, items: z.array(z.object({ title: line.min(1), text: line })).min(1).max(6) }),
  cta: z.object({ title: line, text: line, button_text: line.min(1) }),
  about: z.object({ title: line.min(1), body: text }),
  footer: z.object({ text: line }),
  theme: z.object({ primary_color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Choose a color'), rounded: z.boolean() }),
  sections: z.object({
    order: z.array(z.object({ key: z.enum(HOME_SECTIONS), visible: z.boolean() }))
      .length(HOME_SECTIONS.length)
      .refine((a) => new Set(a.map((s) => s.key)).size === a.length, 'Each section can appear once'),
  }),
};
