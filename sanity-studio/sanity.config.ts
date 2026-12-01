import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {publicSchemaTypes, privateSubmissionSchemaTypes} from './schemaTypes'

export default defineConfig([
  {
    name: 'default',
    title: 'NYSC Diary — Editorial',
    basePath: '/editorial',
    projectId: '8uobuwdy',
    dataset: 'production',
    plugins: [structureTool(), visionTool()],
    schema: {
      types: publicSchemaTypes,
    },
  },
  {
    name: 'beyond-khaki-private',
    title: 'Beyond Khaki — Private Submissions',
    basePath: '/beyond-khaki-submissions',
    projectId: '8uobuwdy',
    // IMPORTANT: This dataset MUST be created with visibility = "private" in Sanity.
    // Never point private submissions at the public "production" dataset.
    dataset: 'beyond-khaki-private',
    plugins: [structureTool()],
    schema: {
      types: privateSubmissionSchemaTypes,
    },
  },
])
