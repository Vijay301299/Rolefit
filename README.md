# Rolefit

Build a resume, compare it with a job description, review the differences and export a draft. Everything runs in the browser. No build, account or API key is required.

## Start here

The entire site is in this folder. Keep the filenames and letter case exactly as downloaded. The owner can update the top of **settings.js** in a plain text editor.

| Setting | What to do |
| --- | --- |
| contactEmail | Enter the address you want everyone to see, between the quotes. |
| whatsapp | Optional. Use country code and digits only. Email takes priority. With both blank the footer links to public GitHub issues. Never post a resume there. |
| prices | Both values are in rupees, including GST as displayed. The first sets the one-time price. The second sets the monthly price. |
| paymentLink | Replace the example URL before enabling checkout. The button adds a plan parameter of once or monthly. |
| billing | Leave false. True only enables the outbound payment link. It cannot collect money or validate a purchase. |
| licenceKeys | A list of exact, case-sensitive keys. It is empty in the distribution. An accepted key is remembered in the current browser. |

**Before charging anyone** the public list of keys and device-based daily allowance need a secure replacement. Anyone can read these keys, edit local data or reset the count. Both offers unlock the same Pro features. Keys remain valid while listed. There is no expiry, renewal, purchase verification or automated delivery.

## Try it on a Windows computer

1. Download the ZIP and choose **Extract All**. Open the extracted folder containing index.html.
2. For a private Pro test only, open settings.js using Notepad. Replace the empty brackets on the licenceKeys line with `["ROLEFIT-TEST"]`. Save. Do not publish this copy.
3. If Python is installed, type **cmd** in the folder address bar and press Enter. In the new window run `py -m http.server 8000 --bind 127.0.0.1`. On a Mac use `python3 -m http.server 8000 --bind 127.0.0.1` in Terminal from this folder.
4. Visit [the local preview](http://127.0.0.1:8000/). Leave the command window open during testing. Double-clicking index.html cannot reliably load JavaScript modules. Python is only for a private preview. GitHub Pages needs no Python installation.
5. Start with the Free checks below. Then choose **Unlock Pro**, enter **ROLEFIT-TEST**, and select **Activate Pro**. Refresh to verify the key is remembered. Choose **Pro active** and remove the key to return to Free.
6. Close the command window and use a fresh unedited copy of the ZIP for publishing. Never publish real customer keys.

## Free checks

- With no resume the main button should be disabled. Try the three sample reports. They use fictional inputs and the actual matching logic, and do not use today's free allowance.
- Select Paste text and enter a name followed by Excel on a new line. Tick Remember on this device. Refresh and check it is still there.
- Paste this job description exactly — Excel SQL Python Java GST Tally budgeting reporting payroll. With a resume containing only a name and Excel, expect 11% coverage, one of nine terms matched and five missing terms shown. The score measures keyword coverage. It cannot predict an employer's ATS score.
- Try Word or Save application. Both should show the licence panel. Billing should be off. Print to PDF and check for Made with Rolefit at the end. Turn off the browser's own headers and footers in print settings if needed.
- Recheck the same job. Change the description to Accounting and try again. The second distinct job should open the unlock panel. A general resume without a JD remains available. Usage resets at local midnight. Capitalization and spacing are ignored.
- Upload a text-based PDF, a DOCX and a TXT file separately. Review line breaks, bullet points and multi-column text. Image-only scans need pasted text. Complete Build from scratch with a qualification and no work experience. Check blank sections are omitted.

## Pro checks

- Check both job descriptions. All eight missing terms from the first example should be available. Download Word and open the file. Print to PDF and check that the branding is gone.
- In Manage resumes save two named copies. Load each and check its text. Save an application and open it again after refreshing. The existing baseResume and rolefit-applications-v2 storage keys are retained. Existing applications remain stored but require Pro to open.
- Check the summary and bullet suggestions on a device with a compatible on-device model. Downloads may be required. Review facts before accepting changes.
- Resize the browser through 900 pixels. On a phone the navigation collapses. Change your device theme to test dark mode. Check the three example cards with the arrows.

## Publish to GitHub Pages

The easiest option is to merge the upgrade branch into main after review. Alternatively, extract the full ZIP, open Vijay301299/Rolefit on GitHub, select main and choose Add file, then Upload files. Drag in the contents of the extracted folder, including index.html and all JavaScript, image and license files. Do not upload the ZIP or its outer folder. Commit changes. Keep Pages set to main and / (root) under Settings, Pages. Wait for the Pages deployment to finish in Actions. Open [Rolefit](https://vijay301299.github.io/Rolefit/) and refresh. Share the exact URL for the link preview. Messaging apps may cache older previews.

## Privacy

The app reads files in the browser. Remembered resumes and saved applications use local browser storage shared by pages on the same origin. Avoid saving on public computers. The daily counter uses a date and a short identifier for the job description. Saved applications contain the actual resume and job text. Switching browsers or domains does not move saved data.

The bundled PDF.js and fflate libraries include their license files.
