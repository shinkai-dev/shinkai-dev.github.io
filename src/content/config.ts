import { defineCollection, z } from 'astro:content';

const sourceEnum = z.enum(['qiita', 'zenn', 'note', 'original']);

const blog = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    source: sourceEnum,
    sourceUrl: z.string().url().optional(),
    draft: z.boolean().default(false),
  }),
});

const works = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    description: z.string(),
    featured: z.boolean().default(false),
    order: z.number().default(999),
    tags: z.array(z.string()).default([]),
    repoUrl: z.string().url().optional(),
    demoUrl: z.string().optional(),
    marketplaceUrl: z.string().url().optional(),
    thumbnail: z.string().optional(),
    thumbnail2: z.string().optional(),
    demoTitle: z.string().optional(),
    demoCaption: z.string().optional(),
  }),
});

export const collections = { blog, works };
