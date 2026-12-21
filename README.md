# EME | Electromechanical Engineering

**Learn · Build · Maintain**

EME is an independent educational website for electrical, mechanical and electromechanical engineering learners. The learning resources are being developed in English and Afaan Oromoo.

Website: https://electromechanical-engineering.pages.dev/

## Main learning areas

- Electrical engineering fundamentals, motors, transformers, power and motor control.
- Mechanical machine elements, bearings, pumps, compressors and maintenance.
- Industrial automation, PLC concepts, design and simulation.
- Learning paths, worked examples, revision practice, engineering calculators and practical learning projects.
- Free Engineering Formula Reference: https://electromechanical-engineering.pages.dev/engineering-formula-reference.html

Start here:
- [Home page](https://electromechanical-engineering.pages.dev/)
- [Learning Library](https://electromechanical-engineering.pages.dev/learning-library.html)
- [Learning Store](https://electromechanical-engineering.pages.dev/learning-store.html)
- [Contact EME](https://electromechanical-engineering.pages.dev/contact.html)

## Project structure

- `index.html` — homepage and main navigation.
- `learning-library.html` — directory of tutorials, study paths, revision exercises and projects.
- `learning-store.html` — information about planned premium study resources.
- `privacy.html` and `store-terms.html` — privacy information and pre-launch terms.
- `engineering-formula-reference.html` — free formula and worked-example reference.
- Other `*.html` files — individual tutorials, learning paths, calculators and projects.
- `style.css`, `tutorial-ui.css`, `tutorial-ui.js` — shared styles and tutorial reading features.
- `images/` — diagrams, logo and payment reference image.
- `sitemap.xml` and `robots.txt` — search-engine discovery.
- `ads.txt` — advertising seller declaration.

The site is built primarily with static HTML, CSS and JavaScript. It does not currently require a server-side database for the published learning pages.

## Editing and publishing

1. Make changes on the `main` branch only after reviewing the existing page and its links.
2. Keep page titles, meta descriptions and canonical URLs accurate.
3. Use relative links for files within this repository.
4. Add every new public HTML page to `sitemap.xml` and link it from the Learning Library when appropriate.
5. Keep English and Afaan Oromoo content aligned. Test the language switch on both desktop and mobile layouts.
6. Add descriptive alternative text to meaningful images and preserve keyboard accessibility.
7. Check local links, duplicate HTML IDs and sitemap entries before considering a change complete.
8. The GitHub Actions workflow at `.github/workflows/site-check.yml` runs automated checks on pushes and pull requests to `main`.

The configured public website address is hosted on Cloudflare Pages. A successful GitHub commit does not, by itself, prove that the latest version has finished deploying; verify the live site after publishing.

## Premium learning and payments — pre-launch status

Premium study packs and monthly membership are planned, not currently open for paid purchase. The enquiry page only prepares a WhatsApp message; it does not create an account, save a subscriber record, reserve membership or accept payment. There is no automated checkout, recurring billing or member login at present.

Do not describe a planned feature as available. Do not ask learners to pay based only on a general QR code or phone number. Any future paid offer must be lawful, clearly described and confirmed in writing for the specific order before payment. Payment verification and delivery must be tested before paid access is offered. International payments remain deferred until a compliant provider arrangement is available.

## Educational and safety note

EME is an independent educational resource, not a university, licensing body or engineering regulator. Its materials do not grant academic credit, professional certification or an engineering licence. Tutorials and diagrams are for learning; they do not replace applicable standards, manufacturer instructions, site-specific risk assessment, safe isolation procedures or qualified supervision. Never use a tutorial as the sole basis for designing, energizing, repairing or operating real equipment.

## Privacy and advertising

Read the [Privacy Policy](https://electromechanical-engineering.pages.dev/privacy.html) before using contact or enquiry features. The site includes an AdSense publisher declaration, but this repository documentation does not imply that Google AdSense approval has been granted.

## Feedback

Report a broken link, incorrect formula, unclear explanation or accessibility issue through the [Contact page](https://electromechanical-engineering.pages.dev/contact.html). Include the page title and a short description of the issue.
