# Code-Hives-Website

## Application form API

Run `npm run dev` to start the Vite website and the local Fastify API together.
The application form uses the Firebase HTTPS Function in production; GitHub
Pages cannot run the Fastify server itself.

Deploy the production endpoint from an authenticated Firebase CLI session:

1. Enable Cloud Functions and Firestore for the `code-hives` Firebase project
   (Cloud Functions deployment requires a billing-enabled Firebase plan).
2. Set the Gmail app-password secrets used for application notifications:

   ```sh
   firebase functions:secrets:set GMAIL_USER
   firebase functions:secrets:set GMAIL_APP_PASSWORD
   ```

3. Optionally add `ADMIN_EMAIL` to `functions/.env` to override the notification
   recipient (it defaults to `GMAIL_USER`).
4. Deploy the API:

   ```sh
   firebase deploy --only functions:applications
   ```

The GitHub Pages build is configured to call
`https://us-central1-code-hives.cloudfunctions.net/applications`. The function
allows requests from the deployed GitHub Pages origin and local Vite origins.
