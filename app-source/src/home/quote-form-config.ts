/*
 * ============================================================================
 *  QUOTE FORM SETTINGS  ("Request a Quote" form on the Contact page, #/contact)
 *  For the tech guy: see app-source/TECH-HANDOFF.md
 * ============================================================================
 *
 *  Target inbox for quote requests:  quote@spiralsystems.net
 *
 *  IMPORTANT: quote@spiralsystems.net must NOT be displayed anywhere on the
 *  public website. The site shows only the phone number 1-662-429-0373.
 *  The inbox is set on the receiving side (the form service or server below),
 *  never in the page.
 *
 *  To activate the form, fill in ONE of the two settings below:
 *
 *  1) QUOTE_FORM_ENDPOINT: URL of a form handler that accepts a POST and emails
 *     the request to quote@spiralsystems.net. Examples: a PHP script on the
 *     GoDaddy hosting, Formspree, or your own server. The form sends the fields
 *     plus any attachments (PDF / JPEG) as multipart/form-data (see
 *     TECH-HANDOFF.md). The handler must allow requests from this
 *     site (CORS) if it is on another domain.
 *
 *  2) WEB3FORMS_ACCESS_KEY: access key from https://web3forms.com, created with
 *     quote@spiralsystems.net as the receiving email. The key is not secret in
 *     the same way a password is, but the email address itself stays hidden.
 *     Note: the Web3Forms free tier does not include file uploads, so
 *     attachments are only sent through QUOTE_FORM_ENDPOINT. To accept
 *     attachments, use a server / GoDaddy PHP handler on QUOTE_FORM_ENDPOINT.
 *
 *  If both are empty (as delivered), the form is not connected yet: clicking
 *  SEND REQUEST does nothing visible (no message), per Brent.
 *  If both are filled in, QUOTE_FORM_ENDPOINT is used.
 */

/** URL of a custom form handler (GoDaddy PHP, Formspree, own server). Empty = not used. */
export const QUOTE_FORM_ENDPOINT = "";

/** Web3Forms access key (https://web3forms.com). Empty = not used. */
export const WEB3FORMS_ACCESS_KEY = "";

/** Subject line used for Web3Forms emails. */
export const QUOTE_FORM_SUBJECT = "Spiral Systems Website — Quote Request";
