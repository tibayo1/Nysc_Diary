import {postType} from './post'
import {authorType} from './author'
import {podcastEpisodeType} from './podcastEpisode'

// Public "production" dataset schemas ONLY.
// Private Beyond Khaki submissions live in locked Firebase Firestore (beyond_khaki_submissions).
export const schemaTypes = [postType, authorType, podcastEpisodeType]
