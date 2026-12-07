# Setting up the shared live board (Firebase)

**Done (December 6, 2026):** Firebase project `titans-rotation` (free Spark plan, Analytics and Gemini off), anonymous
sign-in on (auto clean-up left off so the head coach's phone keeps its key to the board), Firestore in `nam5`, rules
from `firestore.rules` published, web app "Titans Rotation" registered and its config in `index.html`.
The steps below are for redoing it or changing the rules later.

One-time setup, about 10 minutes, free (Firebase "Spark" plan — no card needed).

1. Go to <https://console.firebase.google.com>, sign in with a Google account, and **Create a project**
   (any name, e.g. `titans-rotation`). Google Analytics: off.
2. **Build → Authentication → Get started → Sign-in method → Anonymous → Enable → Save.**
   (No sign-in screens in the app: each phone gets its own anonymous key.)
3. **Build → Firestore Database → Create database.** Pick a location near you (e.g. `nam5` / `us-central`),
   start in **production mode**.
4. In Firestore, open the **Rules** tab, replace everything with the contents of [`firestore.rules`](firestore.rules),
   and click **Publish**.
5. **Project settings** (gear icon) → **Your apps** → the `</>` (Web) button → register an app (any nickname, no
   hosting). Copy the `firebaseConfig = { ... }` block it shows.
6. Send that block to Claude, or paste it into `index.html` in place of `const FIREBASE_CONFIG = null;`:

   ```js
   const FIREBASE_CONFIG = {apiKey:'…', authDomain:'….firebaseapp.com', projectId:'…', storageBucket:'…', messagingSenderId:'…', appId:'…'};
   ```

   These values aren't secret (they ship in every Firebase web app). The rules are what protect the board.

## How it works

- The head coach builds the rotation, then taps **Share live board** on the Rotation tab and texts the link to the
  assistant coach. The link stays the same all season: each new rotation the head coach builds shows up on it.
- Both phones show the same live board. Either can step through subs, type the score, and mark a player hurt or put
  her back. Swaps, suggestions, rebuilding and every setting stay on the head coach's phone; those changes are sent to
  the assistant's board automatically.
- The assistant can put her board on her iPhone home screen (Share → Add to Home Screen). The icon is called
  "Titans Live" and opens straight to the board, not the head coach's app.
- Without signal, each phone keeps working and catches up when signal comes back. The assistant needs signal the
  first time she opens the link.
- At the final buzzer the head coach's phone has the final minutes: tap **Save to season** as usual.
- Have one person tap through the subs. If both tap **Next** for the same sub it only moves once, but if one taps a
  second later the board moves twice — tap **Back** to fix it.

## What the rules enforce

- Nobody can list boards; you need the link.
- Only the phone that first shared a board can change the plan on it. If that phone loses its data (app deleted,
  site data cleared), sharing again makes a new board and a new link.
- Anyone with the link can only add these: start, next sub, back, score, hurt, put back. Nothing can be edited or
  deleted afterwards.
- The plan on the board includes player levels (needed to re-balance when someone is hurt) but not notes. Levels
  aren't shown on the assistant's screen.

## Testing on a computer

`http://localhost:8765/?fakesync` runs the board through a stand-in that shares between tabs of one browser, no
Firebase needed. Share from one tab, open the link in another.
