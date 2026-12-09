# User-preserved sidebar design

The user explicitly requires the sidebar to retain the supplied reference design. Do not redesign, reorder, remove, restyle, or collapse its items unless the user specifically asks to change the sidebar. This applies to future card, curriculum and page layout work.

Reference order: Algonix logo; Home; Learn; Practice; Pattern Vault; AI Mentor; Community; Career Hub; Projects; Interview Room; Events; divider; More; rewards card; Help; theme control (Settings and Sign out were moved to the top-right Profile dropdown menu at the user's request).

Style: dark near-black navy rail, pale lavender outline icons, mint/teal active item, rounded reward card and pill-shaped theme selector. Preserve functional navigation and accessibility. Never invent a guest coin balance; show a sign-in message until real account data is available.

Current guest implementation: public/guest-programmes.js and the final sidebar block in public/guest-programmes.css. Existing authenticated dashboard sidebar lives in public/dashboard.html and public/dashboard.css. Keep these consistent when explicitly authorised sidebar work is requested.
