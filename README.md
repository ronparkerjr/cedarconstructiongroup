# Cedar Construction Group

Website redesign preview: https://ronparkerjr.github.io/cedarconstructiongroup/

Plain HTML, CSS and JavaScript. There is no build step: edit a file, push to `main`, and GitHub Pages updates.

- `*.html`: one file per page. The header and footer are repeated in each.
- `assets/css/site.css`: all styles. Colors and type are variables at the top.
- `assets/js/site.js`: menu, house-drawing animation, map and contact form.
- `assets/img`, `assets/fonts`: images and self-hosted fonts (Besley and Instrument Sans, SIL Open Font License).

## Search and AI assistants

- Each page has its own title, description, canonical address, questions section and structured data (the `application/ld+json` block in the head). If you change a question, the hours, the phone number or the towns on a page, change them in that block and in `llms.txt` too.
- `sitemap.xml` lists the pages, `robots.txt` welcomes search engines and AI assistants, and `llms.txt` is a plain-text summary for AI tools.
- The Google rating is left out of the structured data on purpose. Google does not allow a business to mark up reviews of itself.

## Contact form

The form on `contact.html` is delivered by [FormSubmit](https://formsubmit.co) to info@cedarconstructiongroup.com. The first request triggers a confirmation email to that inbox. FormSubmit keeps submissions for 30 days.

## Before launch

- Run `python launch.py`. It removes the `noindex` tag from every page except the 404 page and points the sharing image at the final domain.
- Redirect the old addresses. `_redirects` does this on Netlify and Cloudflare Pages. Elsewhere, set them up by hand: `/about-us` to `/about.html`, `/home-renovations` to `/renovations.html`, `/home-projects` to `/custom-homes.html`, `/excavation-&-earthwork` to `/excavation.html`. Also check that `/roofing`, `/hardscaping` and `/contact` still open.
- Send one test request from the contact form on the final domain. FormSubmit may email info@cedarconstructiongroup.com to confirm the new address, and requests are not delivered until someone clicks the link in that email.
- Submit `sitemap.xml` in Google Search Console and Bing Webmaster Tools.
