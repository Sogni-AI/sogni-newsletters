# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is the **Sogni Newsletter Archive** - a static website that hosts HTML newsletters for the Sogni /Sync publication. The site serves as an archive of all newsletter editions with an index page showing thumbnail previews.

## Architecture

### Core Structure
- The public archive lives in `sogni-sync/`. Keep email preparation and generated delivery copies outside that directory.
- **Asset Management**: Images downloaded and stored locally in assets/ directories
- **Static Site**: Pure HTML/CSS/JS with no build system or dependencies

### File Organization
```
├── prepare-email.js        # Generate a delivery copy
├── test/                   # Node tests
└── sogni-sync/
    ├── index.html          # Archive landing page
    ├── styles.css          # Archive stylesheet
    ├── sync.sh             # Deployment script
    ├── N.html              # Individual editions
    ├── N.orig.html         # Original backups
    ├── assets/             # Downloaded images
    └── rewrite-images.js   # Image processing utility
```

## Common Commands

### Process New Newsletter
```bash
# For editions that need external images localized, run from the archive
(cd sogni-sync && node rewrite-images.js N.html)
```

### Deploy to Production
```bash
# From the clean, merged primary checkout on main, inspect the upload first
bash sogni-sync/sync.sh --dry-run
sogni deploy-lock run --repo sogni-newsletters --target production --operation deploy --commit "$(git rev-parse HEAD)" -- bash sogni-sync/sync.sh
```

### Local Development
```bash
# Serve locally for browser playback and same-origin caption tracks
python3 -m http.server 8000 --bind 127.0.0.1 --directory sogni-sync
```

## Development Workflow

### Adding New Newsletter
1. Create `sogni-sync/N.html`.
2. Store media in `sogni-sync/assets/` and localize external images as needed.
3. Update `sogni-sync/index.html` with the entry and thumbnail.
4. Check the index, page, media and delivery copy locally. Verify the registered office against the current archive index and privacy policy. Older issues retain their original addresses.
5. Run `node --test test/*.test.js`, then follow the production steps above after merging.

Use `<!-- SYNC_WEB_ONLY -->…<!-- /SYNC_WEB_ONLY -->` around players, controls and scripts.
Put linked email fallbacks inside `<!-- SYNC_EMAIL_ONLY … /SYNC_EMAIL_ONLY -->` so browsers skip them.
Keep blocks separate and use `data-email-content="hero_cta"` on links that need a distinct campaign label.
Check the delivery copy with `node prepare-email.js sogni-sync/N.html /tmp/N.send.html sync-vol-N`.
Keep delivery files outside `sogni-sync/`. Publishing the archive and sending an email are separate operations.

Test new assets locally before upload. A request to a missing production MP4 can cache the archive fallback as HTTP 200 under that URL. Use the same versioned asset URL in the player and the email. After deployment, verify the public content type, bytes and playback.

### Image Processing System
The `rewrite-images.js` script:
- Downloads external images (png, jpg, jpeg, gif) to local `assets/` directory
- Rewrites image src paths in HTML to point to local assets
- Creates `.orig.html` backup files before modifying
- Preserves original URL folder structure in assets
- Skips files that already exist locally

## Technical Notes

### Dependencies
- **Node.js**: Required for image processing script
- **Git and rsync**: Required for `sogni-sync/sync.sh`
- **No package.json**: Pure static site with no npm dependencies

### Deployment
- Production server: `sogni-api:/var/www/news.sogni.ai/sogni-sync/`
- `sogni-sync/sync.sh` uses Git's tracked paths and rsync checksums. It skips the deploy script and send copies, delays updates until transfers finish, and does not delete remote files.

### Styling
- Dark theme (#1D1D1D background) with green accent (#99FF01)
- Inter font family from Google Fonts
- Responsive grid layout for newsletter thumbnails
- Email-compatible CSS inherited from newsletter templates
