# Deployment checklist

1. Create a MongoDB Atlas cluster and database user.
2. Deploy `server/` to Render, Railway or another Node host.
3. Set `MONGO_URI`, a strong `JWT_SECRET`, `CLIENT_URL`, `BASE_FARE`, `FARE_PER_KM`.
4. Run `npm run seed` once if you want demo accounts (do not keep public demo passwords in production).
5. Deploy `client/` to Vercel or Netlify.
6. Set `VITE_API_URL` to the deployed API URL plus `/api`.
7. Restrict CORS to the deployed frontend domain.
8. Remove or change seeded accounts and credentials before sharing publicly.
