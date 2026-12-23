# Rolefit

Free, no sign-up. Build a resume or compare one with a job description in your browser.

## Publish on GitHub Pages

1. Check the public bio, contact links and optional UPI details before publishing. Keep vijayasuryan.webp next to index.html.
2. Upload the extracted files together at the root of the publishing branch. Keep index.html at the top level. Keep the local libraries and their copyright notices together.
3. Use GitHub Pages with the publishing branch and root folder selected. No installation or build is needed.
4. Open the published site and refresh. Use a fictional resume to test before entering personal details.

## Use Rolefit

Upload a text-based PDF, DOCX or TXT file, paste text or use the guided builder. For a scanned PDF, paste the text instead. Add the job description and tailor the resume. Check the draft and include only true information. Keyword coverage cannot predict an employer's ATS score or hiring decision.

Download a Word file or use the print option and choose Save as PDF. Turn off browser headers and footers in print settings if the date or address appears.

Optional AI suggestions use the browser's built-in local model where available. The browser may need to download that model. Everything else works without it.

## Privacy

GitHub Pages serves the site files. Rolefit processes resumes and job descriptions in the browser. It has no remote resume processing, tracking, ads or external scripts. PDF.js and fflate are bundled locally.

Remembering a resume saves its text in baseResume and updates it as you edit. Named copies use rolefit-resumes-v1. Saved applications use rolefit-applications-v2 and include the original text, job description, draft and application details. Browser storage can fill up or be cleared. Other pages on the same origin can access it. Avoid saving personal information in a shared browser.

Remove saved items in the app and turn off remembering. Clearing site data in your browser also removes storage shared by other pages on this origin. Manage downloaded files, print destinations and clipboard history separately.

## Public information

- The maker section uses the local photo vijayasuryan.webp. The photo, name, city, two email addresses, LinkedIn profile and UPI ID will be public when you publish. The first email is the main contact on the privacy and terms pages.
- The support link is optional and sets no amount. Test it on your phone by checking the recipient details and then closing the app without sending money. Visitors can also copy the displayed UPI ID.
- Check the dates when you update the pages.
- Review the privacy policy and terms for your circumstances before publishing. The site states that it is for adults. It does not check ages.
- Use Delete my saved data on the home page to remove Rolefit's saved copies and reset this tab. Close other tabs first. The button leaves unrelated browser records alone.
- If moving to a custom domain, replace https://vijay301299.github.io/Rolefit/ with your full new public base URL (including a trailing slash) in index.html, privacy.html, terms.html, sitemap.xml and robots.txt. Existing browser data will not move between domains.
- Search engines look for robots.txt at the host root. For a project under /Rolefit/, the included file is a template. To advertise the sitemap on the current host, add just its Sitemap line to the host's root robots.txt if you control it, preserving any existing rules. Alternatively submit the sitemap directly to your search engine. With a dedicated domain serving Rolefit at the root, the included file works there after updating its address.

## Review a match

Choose Try with a sample resume to load a fictional resume and job description. Select Tailor my resume. The Cost Accountant example should match 4 of 6 terms, including SAP CO. No job description is needed for a general resume.

A check mark means the corresponding input is present or the review has been generated. Rolefit compares the original text with selected job terms. It shows the first source line for missing terms, grouping terms that share the same line. Skill groups are based on simple word lists. Other job terms may include ordinary words. Always use your own judgement.

Review the original and draft in What changed. Undo restores the displayed change while keeping separate changes. Related lines such as a reordered run of bullets are shown and undone together. As you type, Rolefit updates the differences, including manual edits, and checks readability. The match count stays tied to the original. Save your application before starting another job or generating a different draft.

Remove clears the resume from the form. Manage resumes lets you delete individual saved copies. Delete my saved data removes all saved Rolefit records after confirmation.
