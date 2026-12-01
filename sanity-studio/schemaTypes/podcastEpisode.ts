import {defineType, defineField} from 'sanity'

/**
 * Future-ready Beyond Khaki Podcast Episode document (public "production" dataset).
 * Only episodes with status === "published" are surfaced on the public website.
 */
export const podcastEpisodeType = defineType({
  name: 'podcastEpisode',
  title: 'Beyond Khaki Episode',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Episode Title',
      type: 'string',
      validation: (Rule) => Rule.required().max(120),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: {source: 'title', maxLength: 96},
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'seasonNumber',
      title: 'Season Number',
      type: 'number',
      initialValue: 1,
      validation: (Rule) => Rule.required().integer().min(1),
    }),
    defineField({
      name: 'episodeNumber',
      title: 'Episode Number',
      type: 'number',
      validation: (Rule) => Rule.required().integer().min(1),
    }),
    defineField({
      name: 'coverArtwork',
      title: 'Cover Artwork',
      type: 'image',
      options: {hotspot: true},
      fields: [
        defineField({
          name: 'alt',
          title: 'Alt Text',
          type: 'string',
          validation: (Rule) => Rule.required(),
        }),
      ],
    }),
    defineField({
      name: 'description',
      title: 'Episode Description',
      type: 'text',
      rows: 4,
      validation: (Rule) => Rule.required().max(600),
    }),
    defineField({
      name: 'guestProfiles',
      title: 'Guest Profiles',
      type: 'array',
      of: [
        {
          type: 'object',
          name: 'guestProfile',
          fields: [
            defineField({name: 'name', title: 'Name', type: 'string', validation: (Rule) => Rule.required()}),
            defineField({name: 'role', title: 'Role / Background', type: 'string'}),
            defineField({name: 'bio', title: 'Short Bio', type: 'text', rows: 3}),
            defineField({
              name: 'photo',
              title: 'Photo',
              type: 'image',
              options: {hotspot: true},
              fields: [defineField({name: 'alt', title: 'Alt Text', type: 'string'})],
            }),
            defineField({name: 'socialUrl', title: 'Social / LinkedIn URL', type: 'url'}),
          ],
          preview: {
            select: {title: 'name', subtitle: 'role', media: 'photo'},
          },
        },
      ],
    }),
    defineField({
      name: 'youtubeUrl',
      title: 'YouTube Video URL',
      type: 'url',
    }),
    defineField({
      name: 'audioUrl',
      title: 'Audio / Spotify URL',
      type: 'url',
    }),
    defineField({
      name: 'transcript',
      title: 'Transcript',
      type: 'array',
      of: [{type: 'block'}],
    }),
    defineField({
      name: 'keyDiscussionPoints',
      title: 'Key Discussion Points',
      type: 'array',
      of: [{type: 'string'}],
    }),
    defineField({
      name: 'relatedArticles',
      title: 'Related NYSC Diary Articles',
      type: 'array',
      of: [{type: 'reference', to: [{type: 'post'}]}],
    }),
    defineField({
      name: 'publishedAt',
      title: 'Publication Date',
      type: 'datetime',
    }),
    defineField({
      name: 'seo',
      title: 'SEO Metadata',
      type: 'object',
      fields: [
        defineField({name: 'metaTitle', title: 'Meta Title', type: 'string', validation: (Rule) => Rule.max(70)}),
        defineField({name: 'metaDescription', title: 'Meta Description', type: 'text', rows: 2, validation: (Rule) => Rule.max(165)}),
        defineField({name: 'ogImage', title: 'Social Sharing Image', type: 'image'}),
      ],
    }),
    defineField({
      name: 'status',
      title: 'Publication Status',
      type: 'string',
      initialValue: 'draft',
      options: {
        list: [
          {title: 'Draft', value: 'draft'},
          {title: 'Approved (Ready)', value: 'approved'},
          {title: 'Published', value: 'published'},
          {title: 'Archived', value: 'archived'},
        ],
        layout: 'radio',
      },
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    select: {
      title: 'title',
      season: 'seasonNumber',
      episode: 'episodeNumber',
      status: 'status',
      media: 'coverArtwork',
    },
    prepare({title, season, episode, status, media}) {
      return {
        title,
        subtitle: `S${season ?? 1}E${episode ?? '?'} · ${status ?? 'draft'}`,
        media,
      }
    },
  },
  orderings: [
    {
      title: 'Season & Episode (newest first)',
      name: 'episodeDesc',
      by: [
        {field: 'seasonNumber', direction: 'desc'},
        {field: 'episodeNumber', direction: 'desc'},
      ],
    },
  ],
})
