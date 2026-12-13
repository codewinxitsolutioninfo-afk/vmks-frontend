# Put the Vyasan Mukti FRONTEND on Vercel

This zip (`vyasan-mukti-frontend.zip`) is the website staff open in the browser.
**Do the backend first** (other zip) so you have your **backend URL**, e.g. `https://api.yourdomain.com`.

Vercel is free for this. Pick **Way A** (easiest on your Ubuntu computer) or **Way B** (no terminal, uses GitHub).

---

## Way A: from your computer's Terminal (10 minutes)

You already installed Node.js when running the app locally. Open Terminal (**Ctrl + Alt + T**).

1. Make a free account at **vercel.com** (Sign up with Google or GitHub).
2. Unzip and go into the folder (assuming the zip is in Downloads):
   ```
   cd ~
   unzip ~/Downloads/vyasan-mukti-frontend.zip -d vyasan-frontend
   cd ~/vyasan-frontend
   ```
3. Start the deploy:
   ```
   npx vercel
   ```
   It asks a few questions. Answer:
   - *Log in*: choose the same way you signed up; a browser opens, click **Confirm**.
   - *Set up and deploy?* **Y**
   - *Which scope?* press **Enter**
   - *Link to existing project?* **N**
   - *Project name?* type `vyasan-mukti` and press Enter
   - *In which directory is your code?* press **Enter** (`./`)
   - *Want to modify these settings?* **N**
4. Now add the backend address. Go to **vercel.com > your project `vyasan-mukti` > Settings > Environment Variables** and add:

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_API_URL` | your backend URL, e.g. `https://api.yourdomain.com` (no `/` at the end, no `/api`) |
   | `NEXT_PUBLIC_UPI_ID` | your UPI ID, e.g. `vyasanmukti@upi` |
   | `NEXT_PUBLIC_CENTER_NAME` | `Vyasan Mukti Kendra` |

   Tick all environments (Production, Preview, Development) and **Save**.
5. Back in the Terminal, publish the real version (this picks up the settings above):
   ```
   npx vercel --prod
   ```
   At the end it prints your address, like **`https://vyasan-mukti.vercel.app`**.

## Way B: with GitHub, no terminal (15 minutes)

1. Make a free account on **github.com**, click **+ > New repository**, name it `vyasan-mukti-frontend`, choose **Private**, click **Create repository**.
2. Click **uploading an existing file**. Unzip `vyasan-mukti-frontend.zip` on your computer, open the folder, select **everything inside it** (Ctrl + A) and drag it onto the GitHub page. Click **Commit changes**.
   (Hidden files like `.gitignore` may not be dragged; that is fine.)
3. On **vercel.com** click **Add New... > Project**, connect GitHub, pick `vyasan-mukti-frontend`, click **Import**.
4. Before clicking Deploy, open **Environment Variables** and add the 3 values from the table in Way A step 4.
5. Click **Deploy**. When done, click **Continue to Dashboard**; your address is shown (like `https://vyasan-mukti.vercel.app`).

---

## Last step (both ways): connect the two

1. Copy your Vercel address (e.g. `https://vyasan-mukti.vercel.app`).
2. In Hostinger, put it in the backend's `FRONTEND_URL` and restart the backend (backend guide, Step 6).
3. Open your Vercel address and log in with `admin@vyasanmukti.in` / `Admin@123`.

## Using your own domain (recommended, needed for iPhone/Safari)

1. Vercel > your project > **Settings > Domains** > add `app.yourdomain.com`. Vercel shows a DNS record (usually a **CNAME** to `cname.vercel-dns.com`).
2. In hPanel > **Domains > DNS / Nameservers**, add that record. Wait 5 to 30 minutes.
3. Update the backend (Hostinger env variables): `FRONTEND_URL=https://app.yourdomain.com`, `COOKIE_DOMAIN=.yourdomain.com`, `COOKIE_SAMESITE=lax`, then restart it.

## If something goes wrong

- **Pages show sample/demo data, not your data**: `NEXT_PUBLIC_API_URL` is missing. Add it, then redeploy (Way A: `npx vercel --prod`; Way B: Vercel > Deployments > ... > **Redeploy**). Changing it always needs a redeploy.
- **Login says "Something went wrong" or nothing happens**: open your backend URL + `/health` in the browser. If that fails, the backend is down. If it works, check `FRONTEND_URL` on Hostinger matches your Vercel address exactly.
- **Login works on the computer but not on iPhone**: use your own domain (section above).
