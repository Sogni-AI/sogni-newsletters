# sogni-newsletters

This is an archive of all Sogni Newsletters found at https://news.sogni.ai/sogni-sync/

# Webmaster tips:

For each new newsletter:

1. Create new file at `./sogni-sync/3.html` where 3 is the edition of the newsletter. Copy HTML of newsletter there.
2. In this folder run `node rewrite-images.js 3.html` in terminal which will download all 3rd party referenced images locally to the `./assets` folder and rewrite all references to those local downloaded files.
3. Open this new html file to ensure all media links still work.
4. Insert the newest edition first in `.squares-container` in `sogni-sync/index.html`. Use a local thumbnail from `sogni-sync/assets/`.
5. From the repository root, run `node --test test/*.test.js` and preview the delivery copy separately. Check in the page, index and all referenced assets.
6. After merge, inspect `bash sogni-sync/sync.sh --dry-run` from the clean primary checkout on `main`. Follow the [locked deployment steps](AGENTS.md#deploy-to-production). The script publishes tracked archive files and leaves remote files in place. It never sends a newsletter.
