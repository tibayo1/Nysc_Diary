import {postType} from './post'
import {authorType} from './author'
import {podcastEpisodeType} from './podcastEpisode'
import {beyondKhakiSubmissionType} from './beyondKhakiSubmission'

// Public "production" dataset schemas (never include private submissions here)
export const publicSchemaTypes = [postType, authorType, podcastEpisodeType]

// Private "beyond-khaki-private" dataset schemas (restricted Sanity RBAC only)
export const privateSubmissionSchemaTypes = [beyondKhakiSubmissionType]

// Backwards-compatible default export (public schemas only)
export const schemaTypes = publicSchemaTypes
