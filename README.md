# Pellagic

One continuous 3D ocean with the website floating through it. React, Vite, TypeScript, React Three Fiber, GSAP, Framer Motion, Lenis and Tailwind.

```
npm install
npm run dev       # http://localhost:5173
npm run build     # type-checks, then writes dist/
npm run preview   # serves dist/ on http://localhost:4173
```

## Editing content

All copy, prices, stats and projects are in `src/content/site.ts`. Empty fields are not rendered:

- `STATS`: set `value` on "Years of experience" and "Projects completed" to show them.
- `EXPEDITIONS`: add real projects with `image`, `industry`, `services` and `caseStudy`. "View case study" appears once `caseStudy` is filled in.
- `PACKAGES`: fill `deliverables` to list them on each card.

## How the dive works

- `src/lib/dive.ts` maps each `data-station` section to a depth in the 3D world and turns scroll position into camera height.
- `src/three/` is the ocean. Everything is generated in code, so there are no models or textures to download.
- `src/lib/device.ts` picks a quality level. Override it with `?quality=low`, `?quality=high` or `?webgl=off`.
- `public/fallback/` holds stills shown when WebGL is unavailable.

## Contact form

Enquiries go to the existing MetForm form (ID 501) in WordPress, through `src/lib/enquiry.ts`. WordPress must therefore stay live on the same domain, serving `/metform-form/home-contact/` and `/wp-json/`. Locally, Vite proxies those paths to pellagic.com, so **submitting the form in development sends a real enquiry**.

WordPress limits name to 25 characters, company to 20, and message (with subject) to 80. To allow longer messages, raise the limit in the MetForm editor, then update `LIMITS` in `src/lib/enquiry.ts`.

## Deploying beside WordPress on Apache

Upload the contents of `dist/` to the WordPress root and put this at the top of `.htaccess`, so the home page is served from `index.html` while WordPress keeps handling everything else:

```
DirectoryIndex index.html index.php
```

Back up the site first. This setup has not been tested on the live server.
