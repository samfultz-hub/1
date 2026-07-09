# Compass — get your .exe with zero installs

This builds your app in the cloud (GitHub's servers) and hands you back a finished `.exe`. You never install Node, Rust, or anything else.

## 1. Create a new repository

1. Go to https://github.com/new
2. Name it `compass` (or anything you like)
3. Keep it **Private** if you want (works either way)
4. Click **Create repository** — don't add a README/gitignore, leave it empty

## 2. Upload the project files

1. On your new empty repo's page, click **"uploading an existing file"** (a link right on the page)
2. Unzip `compass.zip` on your computer first
3. Drag the **contents** of the `compass` folder (not the folder itself — select everything inside it) into the GitHub upload box
   - Make sure the `.github` folder comes along — it's hidden in some file explorers, so if drag-and-drop misses it, also drag `.github` in separately
4. Scroll down, click **Commit changes**

## 3. Let it build

1. Click the **Actions** tab at the top of your repo
2. You should see a workflow run start automatically (triggered by your upload). If not, click **"Build Compass Windows App"** on the left, then **Run workflow** → **Run workflow**
3. Click into the running job — it takes about 5-8 minutes (it's compiling Rust from scratch)
4. Green checkmark = done

## 4. Download your .exe

1. Still on that finished workflow run's page, scroll to the bottom to **Artifacts**
2. Click **Compass-Windows-Installer** — downloads a zip
3. Unzip it — inside is `Compass_0.1.0_x64-setup.exe`
4. Run it. It installs like any normal Windows app (Start Menu shortcut, no admin rights needed).

## If the build fails (red X instead of green check)

Click into the failed step to see the error, and paste the text to me — I'll fix the project files, you re-upload (or I can just tell you exactly which file/line to edit right on github.com, no download needed) and it rebuilds automatically on the next commit.

## After that

Every time you want a new version, you'd upload changed files again (or ask me for updated files) and Actions rebuilds automatically — same zero-install process each time.
