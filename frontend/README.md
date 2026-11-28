# SBDS Frontend

React single-page application for the Smart Blood Donation System. For full setup instructions,
see the README in the project root.

```
npm install
copy .env.example .env      (macOS/Linux: cp .env.example .env)
npm run dev                 http://localhost:5173
npm run build               production build in dist/
```

## Structure

```
src/
  api/          one small file per backend area (auth, donors, emergency, contact, notifications)
  components/   layouts, navbars, route guards, shared cards
  context/      AuthContext: the logged-in user, kept in localStorage
  data/         Peshawar areas, BRT stations, hospitals, and site details (siteInfo.js)
  pages/        one component per screen
  utils/        WhatsApp link builder, recent-contacts history
```

## Notes

- **Route access:** only the landing pages (`/`, `/about`, `/contact`, `/how-it-works`, `/privacy-policy`, `/terms`) and `/login`, `/register`, `/forgot-password`, `/reset-password/:token` are public. Every other page is wrapped in `ProtectedRoute`, which sends visitors to the login page. The administrator pages use `AdminRoute`. The API enforces the same rule on the server, so the website is not the only line of defence.
- **Sessions:** `src/api/axiosInstance.js` attaches the token to every request and logs the user out cleanly when the server reports the session is no longer valid.
- **Recent contacts** are stored only in the user's own browser (`utils/recentContacts.js`) and are never sent to the server.
- **Contact details** (support email and phone) come from `.env`; nothing is hard-coded, and lines without a value are hidden.
- Vercel rewrites every path to `index.html` (see `vercel.json`) so that links such as `/reset-password/<token>` work after a refresh.
