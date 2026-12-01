import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {schemaTypes} from './schemaTypes'

export default defineConfig({
  name: 'default',
  title: 'NYSC_Diary_Blog',

  projectId: '8uobuwdy',
  dataset: 'production',

  plugins: [structureTool(), visionTool()],

  schema: {
    // Public editorial content ONLY (posts, authors, published podcast episodes).
    // Private Beyond Khaki guest applications are stored in locked Firebase Firestore.
    types: schemaTypes,
  },
})
