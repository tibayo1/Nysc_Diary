import {defineType, defineField} from 'sanity'

/**
 * PRIVATE Beyond Khaki guest application & story submission schema.
 *
 * CRITICAL SECURITY REQUIREMENT:
 * This schema MUST ONLY be registered in a PRIVATE Sanity dataset
 * (e.g. "beyond-khaki-private"), NEVER in the publicly readable "production" dataset.
 */
export const beyondKhakiSubmissionType = defineType({
  name: 'beyondKhakiSubmission',
  title: 'Beyond Khaki Submission (Private)',
  type: 'document',
  groups: [
    {name: 'applicant', title: 'Applicant', default: true},
    {name: 'story', title: 'Story & Participation'},
    {name: 'consent', title: 'Consent & Audit'},
    {name: 'editorial', title: 'Editorial Workflow'},
  ],
  fields: [
    defineField({
      name: 'submissionId',
      title: 'Submission ID',
      type: 'string',
      group: 'applicant',
      readOnly: true,
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'fullName',
      title: 'Full or Preferred Name',
      type: 'string',
      group: 'applicant',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'email',
      title: 'Email Address',
      type: 'string',
      group: 'applicant',
      validation: (Rule) => Rule.required().email(),
    }),
    defineField({
      name: 'whatsappNumber',
      title: 'WhatsApp Number (Optional)',
      type: 'string',
      group: 'applicant',
    }),
    defineField({
      name: 'nyscStatus',
      title: 'Current NYSC Status',
      type: 'string',
      group: 'applicant',
      options: {
        list: [
          {title: 'Prospective', value: 'prospective'},
          {title: 'Serving', value: 'serving'},
          {title: 'Completed', value: 'completed'},
          {title: 'Other', value: 'other'},
        ],
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'stateOfService',
      title: 'State of Service (Optional)',
      type: 'string',
      group: 'applicant',
    }),
    defineField({
      name: 'serviceYear',
      title: 'Service Year (Optional)',
      type: 'string',
      group: 'applicant',
    }),
    defineField({
      name: 'socialProfileUrl',
      title: 'Social Media or LinkedIn URL',
      type: 'url',
      group: 'applicant',
    }),
    defineField({
      name: 'storyCategory',
      title: 'Story Category',
      type: 'string',
      group: 'story',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'storySummary',
      title: 'Story Summary / Proposed Topic',
      type: 'text',
      rows: 5,
      group: 'story',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'additionalContext',
      title: 'Additional Context (Optional)',
      type: 'text',
      rows: 4,
      group: 'story',
    }),
    defineField({
      name: 'preferredParticipationType',
      title: 'Preferred Participation Type',
      type: 'string',
      group: 'story',
      options: {
        list: [
          {title: 'Podcast guest', value: 'guest'},
          {title: 'Share story without appearing', value: 'story_only'},
          {title: 'Open to either option', value: 'either'},
        ],
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'preferAnonymous',
      title: 'Preference for Anonymous Public Storytelling',
      type: 'boolean',
      description: 'Indicates the applicant prefers anonymity in any published story/episode. Internal editorial staff still review this record.',
      group: 'story',
      initialValue: false,
    }),
    defineField({
      name: 'interviewAvailability',
      title: 'Online Interview Availability',
      type: 'string',
      group: 'story',
    }),
    defineField({
      name: 'contactConsent',
      title: 'Consent to be Contacted',
      type: 'boolean',
      group: 'consent',
      readOnly: true,
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'privacyNoticeAccepted',
      title: 'Privacy Notice Confirmed',
      type: 'boolean',
      group: 'consent',
      readOnly: true,
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'privacyNoticeVersion',
      title: 'Privacy Notice Version',
      type: 'string',
      group: 'consent',
      readOnly: true,
    }),
    defineField({
      name: 'consentTimestamp',
      title: 'Consent Timestamp',
      type: 'datetime',
      group: 'consent',
      readOnly: true,
    }),
    defineField({
      name: 'submittedAt',
      title: 'Submission Timestamp',
      type: 'datetime',
      group: 'consent',
      readOnly: true,
    }),
    defineField({
      name: 'editorialStatus',
      title: 'Editorial Status',
      type: 'string',
      group: 'editorial',
      initialValue: 'new',
      options: {
        list: [
          {title: 'New', value: 'new'},
          {title: 'Under review', value: 'under_review'},
          {title: 'Shortlisted', value: 'shortlisted'},
          {title: 'Contacted', value: 'contacted'},
          {title: 'Interview scheduled', value: 'interview_scheduled'},
          {title: 'Recorded', value: 'recorded'},
          {title: 'Approved for publication', value: 'approved_for_publication'},
          {title: 'Published', value: 'published'},
          {title: 'Declined', value: 'declined'},
          {title: 'Archived', value: 'archived'},
        ],
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'assignedReviewer',
      title: 'Assigned Reviewer',
      type: 'string',
      group: 'editorial',
    }),
    defineField({
      name: 'internalEditorialNotes',
      title: 'Internal Editorial Notes',
      type: 'text',
      rows: 4,
      group: 'editorial',
    }),
    defineField({
      name: 'interviewScheduling',
      title: 'Interview Scheduling & Separate Informed Consent',
      type: 'object',
      group: 'editorial',
      description: 'Application consent does NOT authorize recording or publication. Track separate informed consent here.',
      fields: [
        defineField({name: 'scheduledAt', title: 'Scheduled Interview Date/Time', type: 'datetime'}),
        defineField({name: 'zoomReference', title: 'Zoom Link / Scheduling Notes', type: 'string'}),
        defineField({
          name: 'recordingConsentObtained',
          title: 'Separate Recording Consent Obtained',
          type: 'boolean',
          initialValue: false,
        }),
        defineField({
          name: 'publicationConsentObtained',
          title: 'Separate Publication Consent Obtained',
          type: 'boolean',
          initialValue: false,
        }),
        defineField({
          name: 'releaseConsentTimestamp',
          title: 'Recording/Publication Consent Timestamp',
          type: 'datetime',
        }),
      ],
    }),
  ],
  preview: {
    select: {
      title: 'fullName',
      status: 'editorialStatus',
      type: 'preferredParticipationType',
      category: 'storyCategory',
    },
    prepare({title, status, type, category}) {
      return {
        title: title || 'Unnamed Applicant',
        subtitle: `[${status ?? 'new'}] ${type ?? ''} · ${category ?? ''}`,
      }
    },
  },
  orderings: [
    {
      title: 'Newest Submissions First',
      name: 'submittedAtDesc',
      by: [{field: 'submittedAt', direction: 'desc'}],
    },
  ],
})
