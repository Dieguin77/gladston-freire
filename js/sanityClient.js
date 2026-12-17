import { createClient } from 'https://esm.sh/@sanity/client@7.13.1'

export const client = createClient({
  projectId: 'eat9cs7j', // Seu ID correto
  dataset: 'production',
  useCdn: true,
  apiVersion: '2023-05-03',
})