 PAGE-POCALYPSE 
The "I’m Losing My Mind" Edition

Page-Pocalypse  is a Chrome Extension designed for one thing: Total. Digital. Anarchy. It injects a high-performance vandalism sidebar into any website you visit, allowing you to dismantle the modern web one click at a time.

Disclaimer: If this crashes your browser, you probably had too many tabs open anyway. Use at your own risk. Or someone else's risk. I don't care.

 The Arsenal (7 Ways to Ruin a Website)
 Cage-ify: Every image becomes Nicolas Cage. This isn't a bug; it's an upgrade.

Spin Doctor: Hover over elements to make them dizzy. Click them to send them into low-earth orbit (Mach 1 rotation).

Comic Anarchy: Forces Pink Bold Comic Sans on everything. Also spawns floating brain-rot phrases like "BUSSIN" and "FR FR" across your screen.

 Troll Stamp: Your cursor becomes a Troll Face. Click anywhere to leave a permanent "Problem?" mark on the page.

GRAVITY: Violates the laws of physics. Random paragraphs and buttons will just... fall off the page. Yoink!

 Mirror World: Flips the entire internet horizontally and inverts the colors. It’s like browsing the web through a haunted disco ball.

 Eyeballs: Spawns 8 creepy googly eyes that follow your mouse cursor everywhere. They are watching. They are judging.

 Installation (For Developers & Chaos Enjoyers)
Google won't let this on the Chrome Web Store because they "value user experience" or whatever. Here’s how to install it manually:

Clone/Download this repository to your local machine.

Open Chrome and type chrome://extensions/ into the URL bar.

Enable "Developer mode" (top right toggle).

Click "Load unpacked" and select the folder containing these files.

Pin the 💀 icon to your toolbar.

Go to a very serious website (like LinkedIn or a bank) and hit DEPLOY.

 Project Structure
manifest.json: 
icons/ -should have 3 png images in it lol 
content.js: 
popup.html 
popup.js: 
styles.css: 

🛠 Technical Notes (For my fellow nerds)
 The script is wrapped in an IIFE and uses a window check to prevent double-loading.

 Uses WeakMap to track element spin levels without causing memory leaks (I'm a professional, after all).

 The sidebar is set to 2147483647 so it stays on top of literally everything.

: A "Clean-ish" button is included to restore order, but let's be real—some things can't be unseen.

License
MIT. Do whatever you want. Just don't blame me when you accidentally Cage-ify your boss's Zoom presentation.