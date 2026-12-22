# Cedar Construction Group

Website redesign preview: https://ronparkerjr.github.io/cedarconstructiongroup/

Plain HTML, CSS and JavaScript. There is no build step: edit a file, push to `main`, and GitHub Pages updates.

- `*.html`: one file per page. The header and footer are repeated in each.
- `assets/css/site.css`: all styles. Colors and type are variables at the top.
- `assets/js/site.js`: menu, house-drawing animation, map and contact form.
- `assets/img`, `assets/fonts`: images and self-hosted fonts (Besley and Instrument Sans, SIL Open Font License).

## Before launch

- Remove the `noindex` meta tag from each page and update `robots.txt`.
- Connect the contact form: create a form with a service such as Formspree and paste its address into `data-endpoint` in `contact.html`. Until then the form opens a pre-filled email.
- Point the `og:image` address at the final domain.
