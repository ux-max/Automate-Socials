import { z } from 'zod';

/**
 * Validator schema for creating or scheduling a Post.
 */
export const createPostSchema = z.object({
  text: z.string().max(3000, 'Text content cannot exceed 3000 characters').optional().or(z.literal('')),
  mediaUrls: z.array(z.string().url('Invalid media URL format')).max(10, 'Cannot exceed 10 media items').optional(),
  status: z.enum(['sent', 'queue', 'draft']),
  scheduledFor: z
    .string()
    .nullable()
    .optional()
    .refine((val) => {
      if (!val) return true;
      const date = new Date(val);
      return !isNaN(date.getTime());
    }, 'Invalid scheduled date format')
    .transform((val) => (val ? new Date(val) : null)),
  channelIds: z.array(z.string().uuid('Invalid channel ID format')).optional(),
  instagramType: z.enum(['post', 'reel', 'story']).optional(),
  googlePostType: z.enum(['STANDARD', 'EVENT', 'OFFER']).optional(),
  googleOffer: z.object({
    couponCode: z.string().optional().nullable().or(z.literal('')),
    termsConditions: z.string().optional().nullable().or(z.literal('')),
    startDate: z.string().optional().nullable().or(z.literal('')),
    startTime: z.string().optional().nullable().or(z.literal('')),
    endDate: z.string().optional().nullable().or(z.literal('')),
    endTime: z.string().optional().nullable().or(z.literal('')),
  }).optional().nullable(),
  googleEvent: z.object({
    title: z.string().optional().nullable().or(z.literal('')),
    startDate: z.string().optional().nullable().or(z.literal('')),
    startTime: z.string().optional().nullable().or(z.literal('')),
    endDate: z.string().optional().nullable().or(z.literal('')),
    endTime: z.string().optional().nullable().or(z.literal('')),
  }).optional().nullable(),
  googleCta: z.object({
    ctaType: z.string().optional().nullable().or(z.literal('')),
    ctaUrl: z.string().optional().nullable().or(z.literal('')),
  }).optional().nullable(),
})
.refine((data) => {
  // If not draft, it must have text or media
  if (data.status !== 'draft') {
    const hasText = data.text && data.text.trim().length > 0;
    const hasMedia = data.mediaUrls && data.mediaUrls.length > 0;
    return hasText || hasMedia;
  }
  return true;
}, {
  message: 'Post must contain commentary text or media.',
  path: ['text'],
})
.refine((data) => {
  // If status is queue, scheduledFor must be provided
  if (data.status === 'queue') {
    return !!data.scheduledFor;
  }
  return true;
}, {
  message: 'Scheduled date is required when scheduling a post.',
  path: ['scheduledFor'],
})
.refine((data) => {
  // If status is queue, scheduledFor must be in the future (allowing 1 min grace period for clock skew)
  if (data.status === 'queue' && data.scheduledFor) {
    return data.scheduledFor.getTime() > Date.now() - 60000;
  }
  return true;
}, {
  message: 'Scheduled date must be in the future.',
  path: ['scheduledFor'],
});

/**
 * Validator schema for replying to a Comment.
 */
export const commentReplySchema = z.object({
  text: z.string().min(1, 'Reply text is required').max(1000, 'Reply text cannot exceed 1000 characters'),
});

/**
 * Validator schema for ElevenLabs voice generation.
 */
export const voiceSchema = z.object({
  text: z.string().min(1, 'Text content is required').max(5000, 'Text content cannot exceed 5000 characters'),
  voiceId: z.string().max(100, 'Invalid voice ID').optional().nullable(),
});

/**
 * Validator schema for AI Image & Content generation.
 */
export const aiGenerationSchema = z.object({
  prompt: z.string().min(1, 'Prompt content is required').max(1000, 'Prompt content cannot exceed 1000 characters'),
  generateText: z.boolean().optional().default(true),
  workspaceId: z.string().uuid('Invalid workspace ID format'),
});

/**
 * Validator schema for creating or updating a Product in the catalog.
 */
export const productSchema = z.object({
  name: z.string().min(1, 'Product name is required').max(100, 'Product name cannot exceed 100 characters'),
  usp: z.string().min(1, 'USP is required').max(200, 'USP cannot exceed 200 characters'),
  description: z.string().min(1, 'Description is required').max(1000, 'Description cannot exceed 1000 characters'),
  imageUrl: z.string().url('Invalid image URL format'),
});

/**
 * Validator schema for generating posts from a catalog product.
 */
export const generateProductPostSchema = z.object({
  shootWith: z.enum(['Product', 'Model']).optional().default('Product'),
  style: z.string().min(1, 'Style is required').max(100, 'Style cannot exceed 100 characters'),
  additionalInstructions: z.string().max(1000, 'Additional instructions cannot exceed 1000 characters').optional().nullable(),
  generateText: z.boolean().optional().default(true),
});
/**
 * Validator schema for creating or updating a Landing Page.
 */
export const landingPageSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100, 'Title cannot exceed 100 characters'),
  slug: z.string().min(1, 'Slug is required').max(50, 'Slug cannot exceed 50 characters').regex(/^[a-z0-9-_]+$/, 'Slug can only contain lowercase letters, numbers, hyphens, and underscores'),
  description: z.string().max(500, 'Description cannot exceed 500 characters').optional().nullable().or(z.literal('')),
  avatarUrl: z.string().optional().nullable().or(z.literal('')),
  theme: z.any().optional(),
  links: z.any().optional(),
  socials: z.any().optional(),
  settings: z.any().optional(),
  published: z.boolean().optional().default(true),
});

/**
 * Validator schema for AI landing page generation.
 */
export const aiPageGenerationSchema = z.object({
  prompt: z.string().min(1, 'Prompt is required').max(1000, 'Prompt cannot exceed 1000 characters'),
});

/**
 * Validator schema for Content Hub Ideas Board.
 */
export const ideaSchema = z.object({
  text: z.string().min(1, 'Idea description/text is required').max(10000, 'Idea text is too long'),
  columnId: z.string().uuid('Invalid column ID format'),
  type: z.enum(['Text', 'Video', 'Carousel', 'Reel']).default('Text'),
  tags: z.array(z.string()).optional().default([]),
  imageUrl: z.string().url('Invalid image URL format').optional().nullable().or(z.literal('')),
  position: z.number().int().nonnegative().optional().default(0),
});

export const ideaColumnSchema = z.object({
  title: z.string().min(1, 'Group title is required').max(100, 'Title is too long'),
  color: z.string().max(50, 'Color format is invalid').optional().default('bg-gray-100'),
  position: z.number().int().nonnegative().optional().default(0),
});

export const ideaTagSchema = z.object({
  name: z.string().min(1, 'Tag name is required').max(50, 'Tag name is too long'),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Tag color must be a valid hex color code (e.g. #FF0000)'),
});

