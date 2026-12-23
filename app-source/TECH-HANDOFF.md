# Tech handoff: Contact page "Request a Quote" form

Page: **Contact** (`#/contact`), form `<form className="quote">` in `src/home/home-page.tsx` (`ContactPage`).

## Target inbox

Quote requests should be delivered to: **quote@spiralsystems.net**

**Do not show this email address on the public website.** The site shows no email address anywhere,
only the phone number **1-662-429-0373**. Set the inbox on the receiving side (the form service or server),
never in the page text.

## Activate the form (1-line change)

Open `src/home/quote-form-config.ts` and fill in **one** of these, then rebuild (`npm run build`):

- Custom handler (GoDaddy PHP script, Formspree, own server):
  `export const QUOTE_FORM_ENDPOINT = "https://your-handler-url";`
- Or Web3Forms (create the key at https://web3forms.com with **quote@spiralsystems.net** as the receiving email):
  `export const WEB3FORMS_ACCESS_KEY = "your-access-key";`

While both are empty, the form is not connected: clicking SEND REQUEST does nothing visible (no message),
per Brent. If both are filled in, `QUOTE_FORM_ENDPOINT` is used.

## How it sends

- **Endpoint set:** `POST` to `QUOTE_FORM_ENDPOINT` as **`multipart/form-data`** (the browser sets the
  `Content-Type` with its boundary; do not set it by hand). Form fields:
  `name, company, phone, email, job_location, product_type, details, include_submittals`
  (`include_submittals` is `"yes"` or `"no"`; other fields are strings, possibly empty), plus the attachments
  as **`attachment[]`** (zero or more files, each a PDF or JPEG). In PHP, read them from `$_POST[...]` and
  `$_FILES['attachment']`, and attach the files to the email sent to quote@spiralsystems.net.
  Any HTTP 2xx response counts as success. A handler on another domain must allow CORS from this site.
- **Web3Forms key set:** `POST` JSON to `https://api.web3forms.com/submit` with `access_key`,
  `subject: "Spiral Systems Website — Quote Request"`, `from_name: "Spiral Systems Website"` and the same fields
  (no attachments).
- **Attachments and Web3Forms:** the Web3Forms free tier does not include file uploads. When accepting
  attachments, a server / GoDaddy PHP handler on `QUOTE_FORM_ENDPOINT` is recommended.
- The button shows "SENDING…" while sending, then a thank-you message (and the form clears) or an error
  message that asks the visitor to call 1-662-429-0373.

## Form fields

| Field | `name` | Type | Notes |
|---|---|---|---|
| Name | `name` | text | required |
| Company | `company` | text | optional |
| Phone | `phone` | `tel` | phone or email required |
| Email | `email` | `email` | phone or email required; checked for a valid format if filled |
| Job name / location | `job_location` | text | optional |
| Product type | `product_type` | select | placeholder option has `value=""` |
| Sizes, quantities, gauge, notes | `details` | textarea | optional |
| Attach drawings or list (PDF or JPEG) | `attachment` (sent as `attachment[]`) | file, multiple | optional; only `.pdf`, `.jpg`, `.jpeg` (checked in the browser); 20 MB total max; sits between the notes box and the submittal checkbox |
| Include submittal sheets | `include_submittals` | checkbox | `"yes"` / `"no"` |
| (honeypot) | `botcheck` | hidden checkbox | spam trap; if filled, the submission is ignored |

Validation: Name is required, plus at least one of Phone or Email. Attachments must be PDF or JPEG.
