# Angry Bird — New Year Surprise 2027

## Files
    index.html          page and all letter/story text
    css/style.css       design
    js/script.js        music, slideshow, animations (photo captions are at the top)
    assets/photos/      your 14 original photos (01.jpg – 14.jpg, in slideshow order)
    assets/music/       your original MP3 (copied unchanged)
    assets/fonts/       fonts with their open licences
    netlify.toml        asks search engines not to index the site

## Preview on your computer
Double-click index.html (the visualizer is simulated in this mode), or run
`npx serve` in this folder and open the address it prints.
`python -m http.server` is not suitable: it cannot seek inside the song.

## Put it online with Netlify
1. Unzip the file.
2. Sign up or log in at https://app.netlify.com (do this first: a site dropped without
   an account is password-locked and deleted within an hour unless claimed).
3. Open https://app.netlify.com/drop
4. Drag the whole `angry-bird-surprise` folder onto the page.
5. Optional: in the project settings change the site name, e.g. `for-angrybird-x7k2`.
   Add random letters so that nobody can guess it.
6. To change something later, drag the folder again onto the same project's Deploys page.

## Make the QR code (after deploying)
1. Open your final https://….netlify.app address in Chrome on a computer.
2. Address bar share icon (or right-click the page) > "Create QR code" > Download.
Or with Python:  pip install "qrcode[pil]"  then
    qr "https://YOUR-SITE.netlify.app" > surprise-qr.png
Use a plain (static) QR code. Some websites make "dynamic" codes that expire.
If you rename the site, make a new QR code. Scan it with another phone before sharing.

## Privacy
Anyone who has the link or QR code can see the photos. "noindex" only asks search
engines to stay away. Share it only with her, and delete the site from Netlify
whenever you want it gone.

## Checklist for the public site (use real phones: Android Chrome and iPhone Safari)
- [ ] Link opens without a Netlify password
- [ ] Opening screen appears; envelope opens on tap
- [ ] Music starts, and begins at the 01:30 part of the song
- [ ] Play/pause, mute and volume work
- [ ] iPhone: sound is audible (turn media volume up)
- [ ] All 14 photos show in full; counter reaches 14 / 14
- [ ] Previous, next, pause/resume, swipe and thumbnails work
- [ ] Story text and letter appear while scrolling
- [ ] Heart burst and secret message work
- [ ] Fireworks show; "Replay Our Story" and "Play Music Again" work
- [ ] No sideways scrolling
- [ ] QR code opens the right page
