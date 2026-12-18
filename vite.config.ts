import { defineConfig } from 'vite'

// Per the AWS Amplify Gen 3 skill: inline the backend URL and publishable key
// at build time so browser code can createClient(url, key). Both are injected
// into every Amplify deployment of an app with a backend; locally they are
// simply absent and the app runs in local-only mode.
export default defineConfig({
  define: {
    __AMPLIFY_BACKEND_URL__: JSON.stringify(process.env.AMPLIFY_BACKEND_URL ?? ''),
    __AMPLIFY_BACKEND_PUBLISHABLE_KEY__: JSON.stringify(
      process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? '',
    ),
  },
})
