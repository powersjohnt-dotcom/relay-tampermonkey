// ==UserScript==
// @name         Paragon — Christmas Night Theme
// @namespace    http://tampermonkey.net/
// @version      1.2
// @description  Christmas night theme for all of Paragon: a beautiful midnight sky - twinkling stars, a glowing moon behind the page, a slow aurora, and Santa's sleigh crossing every few minutes - over deep midnight-blue panes you can see the scene through. Built from the Clone Wars v1.16 theme's mechanics. Do not install this and the Star Wars, Batman, Lavender, Thanksgiving or Clone Wars themes at the same time.
// @author       J.T.
// @match        https://paragon-na.amazon.com/*
// @match        https://d1u16vxl4h9h9c.cloudfront.net/widget.html*
// @match        https://*.cloudfront.net/widget.html*
// @grant        none
// @run-at       document-start
// ==/UserScript==

/* UPDATES:
   12/10/2026: v1.2 (moon to the background): the moon now lives on its own canvas behind the page, so it glows through the open parts of the page instead of over the panes; the stars, aurora and sleigh are unchanged.
   12/09/2026: v1.1 (one Santa at a time): the sleigh now refuses to spawn while one is already crossing, and only the first installed copy starts the schedule, so turning the sleigh back on, summoning one from the console, or having a second copy installed can no longer put two Santas on screen.
   12/09/2026: v1.0 (new theme, built from the Clone Wars v1.16 mechanics and re-paletted for Christmas night): deep midnight blue, moonlight blue frames and data, Christmas gold highlights, cranberry kept only for overdue/SLA. The night scene is a fixed canvas over the page - 680 twinkling stars, a glowing moon, a slow aurora - so you see the sky through the panes, and Santa's sleigh crosses every 4-8 minutes (first pass sooner, toggle bottom-left, window.xmSleighTest() summons one). No grid, no ships, no 3D.
*/

(function () {
    'use strict';

    /* Palette: Christmas night - deep midnight blue, moonlight
       blue as the primary accent, Christmas gold as the secondary
       accent, cranberry kept only for overdue/SLA. */
    var NIGHT_BG = '#03081a';
    var SURFACE = '#0d1626';
    var BAR_BG = '#070d1c';
    var MOONLIGHT = '#8fb8e8';
    var PALE_MOONLIGHT = '#d6e6f5';
    var GOLD = '#d4a017';
    var BODY_TEXT = '#e6ebf0';
    var CRANBERRY = '#e5484d';
    var STEEL = '#33506e';

    var css = [
        /* Deep midnight base - the night scene is a canvas (see ensureNightCanvas): 680 stars, a moon and a slow aurora */
        'html, body {',
        '  background-color: ' + NIGHT_BG + ' !important;',
        '  color: ' + BODY_TEXT + ' !important;',
        /* Computer-system data font where Paragon does not set its own. */
        '  font-family: ui-monospace, "Cascadia Mono", "SF Mono", Consolas, "Liberation Mono", monospace !important;',
        '}',
        ':root { color-scheme: dark; }',

        /* Moonlight-to-gold-to-cranberry sweep across the top */
        'body::before {',
        '  content: "";',
        '  display: block;',
        '  height: 3px;',
        '  background: linear-gradient(90deg, transparent, ' + MOONLIGHT + ' 25%, ' + GOLD + ' 50%, ' + CRANBERRY + ' 75%, transparent);',
        '}',


        /* Known Paragon hooks: correspondence text + main grid */
        '.body_RioZc { background-color: ' + SURFACE + ' !important; color: ' + BODY_TEXT + ' !important; }',
        '[class*="dvr-grid"] { background-color: transparent !important; }',

        /* Section header rows: dark shell, dotted moonlight underline + moonlight
           left edge (best effort -
           Paragon's header class may vary, so this is a bonus, not the fix) */
        '.header-row { background-color: ' + SURFACE + ' !important; border-bottom: 1px dotted rgba(143,184,232,0.45) !important; border-left: 3px solid ' + MOONLIGHT + ' !important; }',

        /* Expanded detail areas (follow-up replies, etc.) get a blue edge,
           like a console readout - no layout change (inset shadow). */
        '[role="region"] { box-shadow: inset 2px 0 0 rgba(143,184,232,0.4) !important; }',

        /* The response bars belong to the theme now: dark shell, blue underline.
           Only the bar containers - their buttons keep their inline colors. */
        '#tm-main-bar, #tm-tech-bar, #tm-auctions-bar {',
        '  background-color: ' + BAR_BG + ' !important;',
        '  border-bottom: 2px solid rgba(143,184,232,0.55) !important;',
        '  box-shadow: 0 2px 12px rgba(0,0,0,0.6) !important;',
        '}',
        '.tm-switch-tray, #tm-suggestion-line, #tm-tech-suggestion-line,',
        '#tm-report-footer, #tm-tech-report-footer {',
        '  background-color: ' + BAR_BG + ' !important;',
        '  color: ' + BODY_TEXT + ' !important;',
        '}',

        /* Links go blue, white on hover */
        'a { color: ' + MOONLIGHT + ' !important; }',
        'a:hover { color: #ffffff !important; }',

        /* Headings in moonlight, uppercase and spaced like a readout, with a
           dotted moonlight underline */
        'h1 { color: ' + MOONLIGHT + ' !important; letter-spacing: 0.5px !important; text-transform: uppercase !important; }',
        'h2, h3, h4, h5 { color: ' + PALE_MOONLIGHT + ' !important; letter-spacing: 0.5px !important; text-transform: uppercase !important; border-bottom: 1px dotted rgba(143,184,232,0.35) !important; }',

        /* Native Paragon buttons: dark navy with a steel-blue border,
           blue on hover. No !important here on purpose - the response bars
           set their button colors inline, and inline styles beat this, so
           the bars keep theirs. (The fixer below also darkens white
           buttons directly, inline.) */
        'button {',
        '  background-color: #101c30;',
        '  color: ' + BODY_TEXT + ';',
        '  border: 1px solid ' + STEEL + ';',
        '  border-radius: 6px;',
        '}',
        'button:hover { border-color: ' + MOONLIGHT + '; color: ' + MOONLIGHT + '; }',

        /* Dark form controls (reply box, dropdowns, search) */
        'input, textarea, select {',
        '  background-color: #0c1524 !important;',
        '  color: ' + BODY_TEXT + ' !important;',
        '  border: 1px solid ' + STEEL + ' !important;',
        '}',
        'input:focus, textarea:focus, select:focus {',
        '  border-color: ' + MOONLIGHT + ' !important;',
        '  outline: none !important;',
        '}',

        /* Tables: dark rows, faint borders, blue headers; a blue row
           highlight on hover for the queue lists on the other pages */
        'table { background-color: transparent !important; color: ' + BODY_TEXT + ' !important; }',
        'th { color: ' + MOONLIGHT + ' !important; }',
        'td, th { border-color: #22384f !important; }',
        'tr:nth-child(even) td { background-color: rgba(143,184,232,0.02) !important; }',
        'tr:hover td { background-color: rgba(143,184,232,0.05) !important; }',

        /* Reopen / due rows (v2.1): the red runs the whole row - blaster fire raked across it, strong red at the left edge fading to
           the faint red tint at the right end. The gradient lives on the row
           itself (a per-cell gradient would restart at every cell), so the
           cells are transparent and the fixer stays off the row's background.
           The class name carries an em-dash, so the SLA spans are matched
           by substring, not by class selector. These rules sit after the
           table rules so they win the ties. */
        'tr.caseDue { background: linear-gradient(to right, rgba(229,72,77,0.65) 0%, rgba(229,72,77,0.08) 100%) !important; }',
        '/* v3.3: SLA re-check hardened + 30s heartbeat */',
        'tr.caseDue td { background-color: transparent !important; }',
        'tr.caseDue:hover { background: linear-gradient(to right, rgba(229,72,77,0.75) 0%, rgba(229,72,77,0.14) 100%) !important; }',
        // v2.8: Lobby due rows are lobby-case-followup-overdue, not caseDue.
        'tr.lobby-case-followup-overdue { background: linear-gradient(to right, rgba(229,72,77,0.65) 0%, rgba(229,72,77,0.08) 100%) !important; background-color: #2a0e14 !important; }',
        // v3.2: the lobby due-cell text colour is set inline by the fixer now - the stylesheet's !important colour was overriding the SLA red (the Lobby report proved it: the fixer had set the cell red inline, but it computed light). The fixer sets every due cell's colour itself, so the stylesheet only forces the background transparent.
        '/* v3.2: lobby due-cell text colour is set inline by the fixer */',
        'tr.lobby-case-followup-overdue td { background-color: transparent !important; background-image: none !important; }',
        'tr.lobby-case-followup-overdue:hover { background: linear-gradient(to right, rgba(229,72,77,0.75) 0%, rgba(229,72,77,0.14) 100%) !important; }',
        '[class*="sla-exceeded-status"] { color: ' + CRANBERRY + ' !important; font-weight: 700 !important; text-shadow: none !important; }',

        /* Inside the reply composer and the review screen the theme
           inverts the whole box instead of theming each element (Kat's
           card/input/label backgrounds live in shadow DOM and are
           unreachable). These rules put the ORIGINAL light colours back
           inside them, so the single inversion turns them dark. Nothing
           inside #composer or #review is themed element by element. */
        '#composer textarea, #review textarea, #composer input, #review input, #composer select, #review select {',
        '  background-color: #e2ebfb !important;',
        '  color: #10151a !important;',
        '  border-color: #10151a !important;',
        '}',
        '#composer input:focus, #review input:focus, #composer textarea:focus, #review textarea:focus, #composer select:focus, #review select:focus {',
        '  border-color: #915d00 !important;',
        '}',
        '#composer button, #review button {',
        '  background-color: #e2ebfb !important;',
        '  color: #10151a !important;',
        '  border-color: #10151a !important;',
        '}',
        '#composer button:hover, #review button:hover { border-color: #915d00 !important; color: #915d00 !important; }',
        '#composer h1, #review h1, #composer h2, #review h2, #composer h3, #review h3, #composer h4, #review h4, #composer h5, #review h5 {',
        '  color: #10151a !important;',
        '  border-bottom-color: transparent !important;',
        '}',
        '#composer a, #review a { color: #915d00 !important; }',
        '#composer ::-webkit-scrollbar-track, #review ::-webkit-scrollbar-track { background: #ffffff !important; }',
        '#composer ::-webkit-scrollbar-thumb, #review ::-webkit-scrollbar-thumb { background: #aab0b8 !important; }',

        /* Composer / review readability (v2.3): the inverted box came out
           black instead of the theme midnight, and text that inherited the
           theme's light body colour inverted to dark-on-dark. So inside
           #composer / #review everything is forced dark pre-inversion
           (which renders light), placeholders get a readable mid-grey at
           full opacity, and the box and card get their background from the
           exact pre-inversion colour of the theme surface (#e2ebfb renders
           as #0d1626 through invert + hue-rotate), so they render midnight.
           The #composer a rule still wins for links (higher specificity). */
        '#composer, #review { background: #e2ebfb !important; }',
        '#composer kat-card, #review kat-card { background: #e2ebfb !important; }',
        /* v1.1, live audit case 23682940461: inner composer/review
           containers the earlier rules missed - the attachments
           dropzone, the 'To' row and the review inner message body
           all rendered black (white site backgrounds inverted).
           Every container inside #composer/#review gets the
           pre-inversion surface, so it renders navy; the chip
           (.default) and select rules stay more specific and win
           where they apply. */
        '#composer div, #composer section, #composer article, #composer form, #composer fieldset, #review div, #review section, #review article, #review form, #review fieldset { background-color: #e2ebfb !important; }',
        '#composer *, #review * { color: #10151a !important; }',
        '#composer textarea::placeholder, #composer input::placeholder, #review textarea::placeholder, #review input::placeholder { color: #5a5a5a !important; opacity: 1 !important; }',

        /* Dropdowns (v2.4): the Reason Category / Reason Code boxes stayed
           white. Their light-DOM parts get the theme surface - as the
           pre-inversion colour inside the inverted composer/review (renders
           navy), and as the surface directly everywhere else in Paragon
           (the scoped rule wins inside by specificity). Text inside the
           header inherits the light colour outside; inside, the #composer *
           rule already forces it dark pre-inversion (renders light). */
        '#composer .kat-select-container, #review .kat-select-container, #composer .select-header, #review .select-header, #composer .select-options, #review .select-options { background: #e2ebfb !important; }',
        '.kat-select-container, .select-header, .select-options { background-color: ' + SURFACE + ' !important; color: ' + BODY_TEXT + ' !important; }',
        '.select-header .header-row-text, .select-header kat-icon, .select-header i { color: inherit !important; }',
        '.select-options .option-inner-container { background-color: transparent !important; }',

        /* v2.5, live page check: if ANY container is inverted (a pm-card
           that loaded empty and got inverted, an iframe fallback), its
           dropdowns / inputs / headings must use the pre-inversion
           colours too, or the dark theme surface inverts to white and
           the light text inverts to dark grey - exactly the Contact
           Reason panel on case 23480368871 (black panel, white
           dropdowns, unreadable headings). */
        '[data-xm-inverted] .kat-select-container, [data-xm-inverted] .select-header, [data-xm-inverted] .select-options, [data-xm-inverted] input, [data-xm-inverted] textarea, [data-xm-inverted] select { background: #e2ebfb !important; color: #10151a !important; }',
        '[data-xm-inverted] h1, [data-xm-inverted] h2, [data-xm-inverted] h3, [data-xm-inverted] h4, [data-xm-inverted] h5 { color: #10151a !important; }',
        'pm-card[data-xm-inverted] { background: #e2ebfb !important; }',
        'pm-card[data-xm-inverted] * { color: #10151a !important; }',

        /* v2.5: Contact Reason panel when it is NOT inverted - navy panel,
           pale-blue headings, navy dropdowns (the fixer handles the rest). */
        'pm-card { background-color: ' + SURFACE + ' !important; }',
        'pm-card h3, pm-card h4, pm-card h5 { color: ' + PALE_MOONLIGHT + ' !important; }',

        /* v2.5: Case actions menu was a white box. Popover content gets
           the surface, its buttons get the bar background. */
        'kat-popover-content, [class*="popover-content"] { background-color: ' + SURFACE + ' !important; color: ' + BODY_TEXT + ' !important; }',
        'kat-popover-content button, [class*="popover-content"] button { background-color: ' + BAR_BG + ' !important; color: ' + BODY_TEXT + ' !important; border: 1px solid ' + STEEL + ' !important; }',

        /* v2.5: composer errors were white text that did not signal an
           error. #ff6550 renders as #f55b46 through invert + hue-rotate,
           close to the red accent. */
        '#composer [class*="error" i], #review [class*="error" i] { color: #ff6550 !important; }',

        /* v2.6, Lobby check: header bar, table title/head and nav drawer
           came out medium grey, not navy, and the hamburger/globe/refresh/
           sort icons were near-invisible dark-on-grey. */
        'header, [role="banner"] { background-color: ' + BAR_BG + ' !important; border-bottom: 2px solid rgba(143,184,232,0.55) !important; }',
        'header button, header svg, header i { color: ' + BODY_TEXT + ' !important; }',
        'header svg { fill: ' + MOONLIGHT + ' !important; stroke: ' + MOONLIGHT + ' !important; }',
        'nav, aside, [role="navigation"] { background-color: ' + SURFACE + ' !important; color: ' + BODY_TEXT + ' !important; }',
        'nav a, aside a, [role="navigation"] a { color: ' + MOONLIGHT + ' !important; }',
        'thead, thead tr, thead th { background-color: ' + BAR_BG + ' !important; }',
        'th button svg, th svg, td button svg { color: ' + MOONLIGHT + ' !important; fill: ' + MOONLIGHT + ' !important; opacity: 1 !important; }',
        '[class*="tooltip"] { background-color: ' + SURFACE + ' !important; color: ' + BODY_TEXT + ' !important; border: 1px solid ' + STEEL + ' !important; }',
        /* v3.0, from the five Diagnostics v3.0 reports (11/19): the
           case-page Transfer / Reply / Annotate / filter buttons stayed
           white with light text. The site's .tertiary/.link class rule
           beats the plain 'button' rule above, and the fixer had already
           marked them checked while their background was still
           transparent. Scoped to those classes only, so the response
           bars' classless buttons keep their inline colours. */
        'button.tertiary, button.link, kat-button[variant="tertiary"], kat-button[variant="link"] {',
        '  background-color: #101c30 !important;',
        '  color: ' + BODY_TEXT + ' !important;',
        '  border: 1px solid ' + STEEL + ' !important;',
        '}',
        'button.tertiary:hover, button.link:hover { border-color: ' + MOONLIGHT + ' !important; color: ' + MOONLIGHT + ' !important; }',
        /* Inside the inverted composer/review the pre-inversion rule
           above still wins (higher specificity), so composer buttons
           keep rendering navy, not the bar navy. */
        '#composer button.tertiary, #review button.tertiary, #composer button.link, #review button.link { background-color: #e2ebfb !important; color: #10151a !important; }',

        /* v3.0: the Transfer panel, the Contact Reason panel, the
           notification empty-state and the uc-kat-button stayed white -
           same late-paint cause as the buttons above, so the same
           backstop: theme them directly in CSS. */
        '.transfer-box { background-color: ' + SURFACE + ' !important; color: ' + BODY_TEXT + ' !important; }',
        '.flo-box { background-color: ' + SURFACE + ' !important; color: ' + BODY_TEXT + ' !important; }',
        '.flo-box .ng-binding, .flo-box h3, .flo-box h4 { color: ' + BODY_TEXT + ' !important; }',
        '.uc-kat-button { background-color: ' + SURFACE + ' !important; color: ' + BODY_TEXT + ' !important; }',
        '.uc-notification-empty { background-color: ' + SURFACE + ' !important; color: ' + BODY_TEXT + ' !important; }',

        /* v3.0: Bootstrap's active list item and page link are blue
           text on bright blue (#007bff) - 2.54:1. The active state
           becomes the theme primary; the rest of the pager goes navy. */
        '.list-group-item.active, .page-item.active .page-link { background-color: #8a6d1f !important; border-color: #8a6d1f !important; color: #eaf1ff !important; }',
        '.pagination .page-link, a.page-link { background-color: #101c30 !important; color: ' + MOONLIGHT + ' !important; border-color: ' + STEEL + ' !important; }',

        /* v3.0: the nav user line ("User: jxpowers Tenant: Trans (3)")
           and the Lobby table / pagination icons are dark teal (#002f36)
           on navy - 1.26:1. The navItem class is CSS-module hashed, so
           match by substring; the icon font is <i> throughout Paragon.
           Inside #composer/#review the '#composer *' rule wins by
           specificity, so this never touches the inverted composer. */
        'nav [class*="navItem"], aside [class*="navItem"], [role="navigation"] [class*="navItem"] { color: ' + BODY_TEXT + ' !important; }',
        'i { color: ' + BODY_TEXT + ' !important; }',
        '[class*="page-"].selected { color: ' + BODY_TEXT + ' !important; }',

        /* v3.1, from the v3.0 case-page report: v3.0 darkened the
           Transfer box and the notification empty-state, but their
           labels kept the dark site colour (#002f36 / #232f3e on navy).
           The fixer will not flip those - it skips text inside custom
           elements when the background is transparent, because the
           shadow background is usually still white - so the labels get
           light text directly here. Same reason for the label spans
           inside buttons ("Annotation", the transfer options): they
           carry their own dark colour, so they inherit the button's. */
        '.transfer-box span, .transfer-box label { color: ' + BODY_TEXT + ' !important; }',
        /* v3.4/v1.8: the "View translation" chips in the correspondence
           area are span.default OUTSIDE the composer - dark teal text
           on the dark teal chip (1.00:1, invisible). The composer rule
           below is more specific, so it still wins inside
           #composer/#review. The translation info-alerts are black
           text on a transparent background (1.16:1) - same fix. */
        'span.default { color: ' + BODY_TEXT + ' !important; }',
        '.info-alert { color: ' + BODY_TEXT + ' !important; }',
        /* v3.4/v1.8: labels in shadow trees inherit their parent's
           colour - a 'kat-button span' style rule cannot match inside
           a shadow tree, where the host is outside. Inert at top level
           (:host matches nothing outside a shadow tree); active in the
           stylesheet injected into open shadow roots. Insurance for
           the Transfer panel labels if they live in a shadow tree. */
        ':host label { color: inherit !important; }',
        '.uc-notification-empty * { color: ' + BODY_TEXT + ' !important; }',
        'button span, button .text, kat-button span, kat-button .text { color: inherit !important; }',

        /* v3.1: the recipient email chip in the composer/review is dark
           text (#232f3e) on a dark teal chip (#002f36) - both render
           light through the inversion, so it stays unreadable. Give it
           pre-inversion colours: dark chip renders light, light text
           renders navy. */
        '#composer .default, #review .default { background-color: #10151a !important; color: #e2ebfb !important; }',

        /* Dark scrollbars */
        '::-webkit-scrollbar { width: 10px; height: 10px; }',
        '::-webkit-scrollbar-track { background: ' + NIGHT_BG + '; }',
        '::-webkit-scrollbar-thumb { background: ' + STEEL + '; border-radius: 5px; }',
        '::-webkit-scrollbar-thumb:hover { background: ' + MOONLIGHT + '; }'
    ].join('\n');

    function injectCss(doc) {
        var style = doc.createElement('style');
        style.type = 'text/css';
        style.appendChild(doc.createTextNode(css));
        (doc.head || doc.documentElement).appendChild(style);
    }

    injectCss(document);

    /* ---- Light-surface fixer (v1.8) -----------------------------------------
       Darkens EVERY light surface, keeping its hue and tinting it navy (white
       goes dark navy-grey, the green follow-up rows go dark slate-green, the
       yellow warning goes dark amber) so the meaning of the colours is kept.
       Big darkened surfaces (panels, cards) also get a thin blue frame, like
       a night display. Dark text on those surfaces flips to light;
       links keep their blue. The response bars are never touched.
       v1.8 rule (from the reply composer): an inverted element's whole
       subtree is left alone - the ancestor's filter themes it, and touching
       anything inside would undo the inversion. Only LEAF Kat components
       (buttons, checkboxes, labels, icons, spinners, dividers, status
       indicators) are ever inverted - never a container (kat-box, kat-card,
       kat-radiobutton, kat-input, ...). The reply composer (#composer) and
       the review screen (#review) are the two containers inverted as a
       whole, because Kat's card/input backgrounds are unreachable any other
       way, and the CSS above restores the original light colours inside
       them so the single inversion turns them dark. Walks into open shadow roots and same-origin iframes, and
       inverts closed-shadow hosts it cannot reach into. Every node is
       checked once (xmChecked) so deep nodes are never missed by a
       per-pass cap. -------------------------------------------------------- */
    var LIGHT_TEXT = BODY_TEXT;
    var MAX_PER_PASS = 20000;
    var OBSERVE_OPTS = {
        childList: true, subtree: true,
        attributes: true, attributeFilter: ['style', 'class'],
        // v3.2: the SLA-remaining durations tick every second by
        // changing the text node in place - without characterData
        // the fixer never hears about it.
        characterData: true
    };

    function parseRgb(str) {
        var m = str && str.match(/rgba?\(([^)]+)\)/);
        if (!m) return null;
        var p = m[1].split(',').map(function (x) { return parseFloat(x); });
        return { r: p[0] || 0, g: p[1] || 0, b: p[2] || 0, a: (p.length > 3 ? p[3] : 1) };
    }

    function luminance(c) {
        function f(v) {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        }
        return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
    }

    function isLightBg(c) {
        return c && c.a >= 0.6 && c.r >= 200 && c.g >= 200 && c.b >= 200;
    }

    // v1.1, live audit case 23682940461: surfaces the theme's own
    // palette already uses, so the black/grey branch below never
    // 'fixes' what the theme already set.
    function isThemeBg(c) {
        if (!c) return false;
        var known = [[5, 9, 20], [14, 21, 38], [10, 16, 31], [18, 27, 48],
                     [15, 23, 41], [42, 14, 20], [47, 94, 143]];
        for (var i = 0; i < known.length; i++) {
            if (c.r === known[i][0] && c.g === known[i][1] && c.b === known[i][2]) return true;
        }
        return false;
    }
    // v1.1: pure black, near-black and neutral dark grey (the #333
    // message rows, #555 info/sidebar panels, #666 bar below the
    // reply). Grey means near-neutral (channels within 20 of each
    // other) in the 30..115 band. Black is all channels under 30.
    function isBlackOrGreyBg(c) {
        if (!c || c.a < 0.6 || isThemeBg(c)) return false;
        if (c.r < 30 && c.g < 30 && c.b < 30) return true;
        var mx = Math.max(c.r, c.g, c.b), mn = Math.min(c.r, c.g, c.b);
        return mx - mn <= 20 && mn >= 30 && mx <= 115;
    }

    // v2.6, Lobby check: Paragon's due-row wash is pale peach/salmon
    // (~#f8b090: r 248, g 176, b 144). isLightBg() misses it because
    // green is < 200, so the fixer left it peach with white text on top
    // - unreadable. Detect that wash directly as a safety net, even
    // when the row's class is not visible to the inspector.
    function isPeachBg(c) {
        return c && c.a >= 0.6 && c.r >= 230 && c.g >= 130 && c.g < 205 && c.b >= 90 && c.b < 180;
    }
    // v2.8: Lobby due rows are <tr class="lobby-case-followup-overdue">,
    // NOT tr.caseDue (proven by J.T.'s pasted row HTML, 11/19) - so
    // match 'overdue' as well as 'caseDue', on the element itself and
    // on its enclosing <tr>. The SLA is a plain <td> with no class, so
    // it is caught by the TD branch in fixOne, not by class.
    // v3.2: a due cell whose whole text is an SLA indicator - a long
    // date with a time, or a negative SLA-remaining duration. Shared by
    // the TD branch (first pass) and the re-check below (late text).
    var SLA_DATE_RE = /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4} \d{1,2}:\d{2} [AP]M$/;
    var SLA_NEG_DUR_RE = /^\(\-\d{2}:\d{2}:\d{2}\)$/;
    function isSlaCellText(tx) { return SLA_DATE_RE.test(tx) || SLA_NEG_DUR_RE.test(tx); }

    function isCaseDueRow(el) {
        if (!el) return false;
        if (el.className && typeof el.className === 'string' &&
            (el.className.indexOf('caseDue') !== -1 ||
             el.className.indexOf('overdue') !== -1)) return true;
        if (el.closest) {
            try {
                var _tr = el.closest('tr');
                return !!(_tr && _tr.className && typeof _tr.className === 'string' &&
                    (_tr.className.indexOf('caseDue') !== -1 ||
                     _tr.className.indexOf('overdue') !== -1));
            } catch (e) { return false; }
        }
        return false;
    }

    function isTransparentBg(c) {
        return !c || c.a < 0.1;
    }

    function isDarkText(c) {
        return c && luminance(c) < 0.5;
    }

    // Darken keeping the hue, tinted toward navy so surfaces sit on the
    // deep-navy page instead of reading grey.
    function darken(c) {
        function d(v, tint) { return Math.min(255, Math.round(v * 0.22 + tint)); }
        return 'rgb(' + d(c.r, 3) + ', ' + d(c.g, 5) + ', ' + d(c.b, 14) + ')';
    }

    function inBar(el) {
        return !!(el.closest && el.closest(
            '#tm-main-bar, #tm-tech-bar, #tm-auctions-bar, ' +
            '.tm-switch-tray, #tm-suggestion-line, #tm-tech-suggestion-line, ' +
            '#tm-report-footer, #tm-tech-report-footer'));
    }

    function insideCustomEl(el) {
        var p = el.parentElement, n = 0;
        while (p && n < 8) {
            if (p.tagName && p.tagName.indexOf('-') !== -1) return true;
            p = p.parentElement; n++;
        }
        return false;
    }

    // True when a custom element shows nothing in the light DOM (its UI
    // lives in shadow DOM). The Kat checkbox carries a hidden 0x0 slot
    // span, so "no children" is not enough - children must have size.
    function hasVisibleLightDom(el) {
        var kids = el.children;
        for (var i = 0; i < kids.length; i++) {
            var r = kids[i].getBoundingClientRect();
            if (r.width > 0 && r.height > 0) return true;
        }
        return false;
    }
    // v3.5/v1.9: the first descendant carrying visible text. A
    // kat-label's label text lives in LIGHT DOM, not shadow DOM.
    function firstTextDescendant(el) {
        var nodes = el.querySelectorAll('span, label');
        for (var i = 0; i < nodes.length; i++) {
            if ((nodes[i].textContent || '').trim() !== '') return nodes[i];
        }
        return null;
    }

    // Safety net for when a container is inverted after some of its
    // descendants were already themed: strip the fixer's own inline
    // theming from the light-DOM descendants so the single inversion is
    // the only treatment they get.
    function unthemeDescendants(el) {
        var themed = el.querySelectorAll('[data-xm-darkened], [data-xm-inverted]');
        for (var i = 0; i < themed.length; i++) {
            var t = themed[i];
            t.style.backgroundColor = '';
            t.style.color = '';
            t.style.filter = '';
            t.style.outline = '';
            t.style.outlineOffset = '';
            delete t.dataset.xmDarkened;
            delete t.dataset.xmInverted;
        }
    }

    function fixOne(el) {
        if (!el || el.nodeType !== 1) return;
        var tag = el.tagName;
        if (tag === 'HTML' || tag === 'BODY' || tag === 'HEAD' || tag === 'STYLE' ||
            tag === 'SCRIPT') return;
        // v1.1, live audit case 23682940461: the top-right search
        // box is a black input the plain `input` CSS rule never
        // reached (shadow DOM or a site !important rule beating
        // the theme's low-specificity selector). Form controls
        // outside the composer/review may be set inline here;
        // inside, the pre-inversion CSS owns them, and inside an
        // inverted container the pre-inversion colours must win,
        // so stay out of both. The response bars hold no inputs.
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'OPTION') {
            if (!inBar(el) && (!el.closest || (!el.closest('#composer, #review') && !el.closest('[data-xm-inverted]')))) {
                try {
                    var _fcs = getComputedStyle(el);
                    var _fbg = parseRgb(_fcs.backgroundColor);
                    if (_fbg && _fbg.a >= 0.6 && (isBlackOrGreyBg(_fbg) || isLightBg(_fbg))) {
                        el.style.setProperty('background-color', '#0c1524', 'important');
                        el.style.setProperty('color', BODY_TEXT, 'important');
                        el.style.setProperty('border-color', STEEL, 'important');
                        el.dataset.xmDarkened = '1';
                    }
                } catch (e) { /* computed style unavailable; skip */ }
            }
            return;
        }
        if (inBar(el)) return;
        // Reopen / SLA-overdue markers (v2.0, hardened v2.6): the CSS
        // gives them the red blaster-fire treatment, but the CSS
        // never reaches inside shadow-DOM tables (Lobby), so on those
        // pages the SLA text stayed white on peach - unreadable. Apply
        // the treatment INLINE here, so it holds wherever the fixer can
        // see the element, shadow root or not. The class name carries an
        // em-dash, so match by substring.
        if (el.className && typeof el.className === 'string' &&
            el.className.indexOf('sla-exceeded-status') !== -1) {
            if (!el.dataset.xmSla) {
                el.style.color = CRANBERRY;
                el.style.fontWeight = '700';
                el.style.textShadow = 'none';
                el.dataset.xmSla = '1';
            }
            return;
        }
        // v2.6: a due/reopen row (tr.caseDue) gets the wash INLINE, for
        // the same shadow-DOM reason - the stylesheet gradient cannot
        // reach it there. Cells are handled below (transparent, text
        // flipped light if it was dark).
        if (tag === 'TR' && isCaseDueRow(el)) {
            if (!el.dataset.xmCaseDue) {
                el.style.background = 'linear-gradient(to right, rgba(229,72,77,0.65) 0%, rgba(229,72,77,0.08) 100%)';
                el.style.backgroundColor = '#2a0e14';
                el.dataset.xmCaseDue = '1';
            }
            return;
        }
        // v2.6: a cell inside a due row, or a cell/row sitting on the
        // peach wash itself - force transparent so the row wash shows,
        // and flip dark text light. White/pale text is left alone: on
        // the dark wash it is already readable (Lobby: white on peach
        // was the failure; white on dark red is the fix).
        if ((tag === 'TD' || tag === 'TH') && isCaseDueRow(el)) {
            // v2.9: back to the v2.1/v2.2 design - the wash lives on
            // the TR and fades ONCE across the whole row; cells are
            // transparent so it shows through. v2.7/v2.8 painted each
            // cell with its own gradient, which restarts at every cell
            // - a repeating sawtooth fade J.T. said no longer looks
            // nice. Transparent works now because v2.8's isCaseDueRow
            // actually matches these rows (v2.6 never reached the
            // cells at all), and the stylesheet above forces these
            // TDs transparent !important, so the site's peach rule
            // cannot paint over the row. Applied every pass, not
            // just the first, so cells painted by v2.7/v2.8 are
            // cleared back to transparent.
            el.style.background = 'none';
            el.style.backgroundColor = 'transparent';
            el.dataset.xmCaseDueCell = '1';
            // v2.7: on the Lobby the SLA is a plain cell, not a span -
            // the v2.0/v2.6 span targeting silently did nothing there.
            // A due cell whose whole text is a date WITH a time
            // ("November 18, 2026 08:19 PM") is the SLA cell; the
            // Created cell has a date but no time, so it does not match.
            var _tx0 = (el.textContent || '').trim();
            // v3.0: on search pages the SLA-remaining column shows a
            // duration - "(+12:20:59)" still has time, "(-03:16:54)" is
            // breached, so only the negative one goes red. The date
            // regex is deliberately NOT extended to the numeric search
            // format here - every search cell has a time, so it would
            // also colour the Created cell; the sla-exceeded-status
            // spans already carry the SLA colour on search pages.
            if (isSlaCellText(_tx0)) {
                // v3.2: mark the SLA treatment, so the re-check below
                // knows this cell is done. Without the flag, a cell
                // whose text only becomes an SLA indicator later (a
                // ticking duration, a late-filling cell) would never
                // be re-run - that is why the search negative durations
                // stayed light in v3.0/v3.1.
                el.dataset.xmSla = '1';
                el.style.color = CRANBERRY;
                el.style.fontWeight = '700';
                el.style.textShadow = 'none';
            } else {
                var _cs0 = getComputedStyle(el);
                var _fg0 = parseRgb(_cs0.color);
                if (isDarkText(_fg0)) el.style.color = LIGHT_TEXT;
            }
            return;
        }
        // v2.5: a container that was inverted while empty (no children
        // yet, so the leaf test passed) and has since filled - e.g. the
        // Contact Reason pm-card - must be un-inverted, or its children
        // render backwards (black panel, white dropdowns). Composer and
        // review are the intentional exceptions and keep their inversion.
        if (el.dataset.xmInverted && el.id !== 'composer' && el.id !== 'review' &&
            /CARD|PANEL|MODAL|POPOVER|WIDGET/.test(tag) && hasVisibleLightDom(el)) {
            el.style.filter = '';
            delete el.dataset.xmInverted;
            // fall through and theme it normally below
        }
        // v3.5/v1.9: a kat-label inverted while its text was dark,
        // whose text has since gone light (theme CSS applied, panel
        // rendered) - un-invert it or the label renders dark on the
        // dark panel. Runs before the closest('[data-xm-inverted]')
        // guard below, like the container un-invert above.
        if (el.dataset.xmInverted && tag === 'KAT-LABEL') {
            var _klT = firstTextDescendant(el);
            var _klC = _klT ? (window.getComputedStyle(_klT).color || '') : '';
            if (_klC && !isDarkText(parseRgb(_klC))) {
                el.style.filter = '';
                delete el.dataset.xmInverted;
                // fall through and theme it normally below
            }
        }
        // Inside an inverted element, do nothing at all: the ancestor's
        // filter themes the whole subtree, and darkening, flipping or
        // inverting anything inside would undo it. (closest includes the
        // element itself, so an already-inverted element is a no-op here.)
        if (el.closest && el.closest('[data-xm-inverted]')) return;
        // The reply composer and the review screen are inverted as one
        // piece each (Kat's card/input backgrounds are unreachable any
        // other way). Nothing inside them is themed element by element -
        // see the #composer / #review CSS above.
        if (el.id === 'composer' || el.id === 'review') {
            if (!el.dataset.xmInverted) {
                el.style.filter = 'invert(1) hue-rotate(180deg)';
                el.dataset.xmInverted = '1';
                unthemeDescendants(el);
            }
            return;
        }
        // Inside the composer or the review screen (before it is inverted,
        // or if it is reached through another path): never theme element
        // by element.
        if (el.closest && el.closest('#composer, #review')) return;
        // NOTE: no visibility skip here on purpose (v1.7). Collapsed
        // content (expanded replies, hidden panels) has no boxes yet, but
        // its computed styles are still readable - theme it now so it is
        // already right when it opens.
        var cs = getComputedStyle(el);
        var bg = parseRgb(cs.backgroundColor);
        var fg = parseRgb(cs.color);
        var bgIsLight = isLightBg(bg);
        // v2.6: peach wash with no caseDue class in reach - treat it as
        // a due row anyway: dark red underneath, text light.
        if (isPeachBg(bg) && !el.dataset.xmPeach) {
            el.style.backgroundColor = '#2a0e14';
            if (isDarkText(fg) || fg) el.style.color = LIGHT_TEXT;
            el.dataset.xmPeach = '1';
            el.dataset.xmDarkened = '1';
            // v2.7: peach SLA cell - same date-with-time test as above.
            var _txp = (el.textContent || '').trim();
            if (/^(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}, \d{4} \d{1,2}:\d{2} [AP]M$/.test(_txp)) {
                el.style.color = CRANBERRY;
                el.style.fontWeight = '700';
                el.style.textShadow = 'none';
            }
        }
        // Darken any light surface, keeping its hue, tinted navy.
        if (!el.dataset.xmDarkened && bgIsLight) {
            el.style.backgroundColor = darken(bg);
            el.dataset.xmDarkened = '1';
            // Big surfaces (panels, cards) get the thin blue frame from
            // the night display. Small rows and buttons do not - they would turn
            // into a stack of boxes.
            if (el.offsetWidth >= 250 && el.offsetHeight >= 100) {
                el.style.outline = '1px solid rgba(143,184,232,0.28)';
                el.style.outlineOffset = '-1px';
            }
        }
        // v1.1, live audit case 23682940461: pure-black and
        // dark-grey surfaces the fixer never touched - the filter
        // toolbar, the #333 message rows, the #555 info/sidebar
        // panels and the grey bar below the reply. The fixer only
        // ever darkened LIGHT surfaces, so black was invisible to
        // it. Recolour them to the theme surface and flip dark
        // text light in the same step (on navy, dark text would
        // vanish). Links keep their blue: flipping an <a> would
        // turn it white. Due rows return before this point, so
        // the red wash is never touched.
        if (!el.dataset.xmDarkened && isBlackOrGreyBg(bg)) {
            el.style.backgroundColor = SURFACE;
            el.dataset.xmDarkened = '1';
            if (el.offsetWidth >= 250 && el.offsetHeight >= 100) {
                el.style.outline = '1px solid rgba(143,184,232,0.28)';
                el.style.outlineOffset = '-1px';
            }
            if (tag !== 'A' && isDarkText(fg)) el.style.color = LIGHT_TEXT;
        }
        // Inverted leaves only. A custom element whose UI lives in shadow
        // DOM (possibly closed) cannot be reached, so invert the host and
        // hue-rotate the colours back - but ONLY for leaves. Inverting a
        // container (kat-box, kat-card, kat-radiobutton, kat-input, ...)
        // would also invert every element the fixer already themed inside
        // it, flipping dark backgrounds back to light and light text back
        // to dark - which is exactly what left the composer a light island
        // in v1.7. Kat buttons only when transparent (tertiary / link -
        // the Edit/Resolve buttons); a primary button has its own coloured
        // background and must not be inverted.
        var invertOk = false;
        if (tag === 'KAT-BUTTON') {
            var v = el.getAttribute('variant');
            invertOk = (v === 'tertiary' || v === 'link') && !hasVisibleLightDom(el);
        } else if (tag === 'KAT-CHECKBOX' || tag === 'KAT-RADIO') {
            invertOk = !hasVisibleLightDom(el);
        } else if (tag === 'KAT-LABEL') {
            // v3.5/v1.9: a kat-label's text lives in LIGHT DOM - proved
            // by the Transfer panel DevTools: "Another queue" is a
            // <label><span class="text"> child. Inverting flips the
            // text colour at render time, so invert ONLY when the text
            // is still dark. When the theme CSS already made it light
            // (inside .transfer-box), inverting renders it dark on the
            // dark panel and the label vanishes.
            var _klT2 = firstTextDescendant(el);
            var _klC2 = _klT2 ? (window.getComputedStyle(_klT2).color || '') : '';
            invertOk = !_klC2 || isDarkText(parseRgb(_klC2));
        } else if (tag === 'KAT-SPINNER' ||
                   tag === 'KAT-STATUSINDICATOR' || tag === 'KAT-DIVIDER' ||
                   tag === 'KAT-ICON') {
            // Their text/dots live in shadow DOM or in light DOM the fixer
            // cannot flip (inside a custom element), so invert regardless
            // of visible children.
            invertOk = true;
        } else if (tag.indexOf('KAT-') !== 0 && tag.indexOf('-') !== -1) {
            // Non-Kat custom element: only when it is a true leaf - no
            // light-DOM children and no text (closed-shadow host, v1.4 rule).
            // v2.5: never invert a card / panel / modal / popover / widget
            // container, even if it happens to be empty when first seen -
            // it will fill later (Contact Reason pm-card) and then render
            // backwards. Those are themed element by element instead.
            invertOk = (el.children.length === 0 && el.textContent.trim() === '' &&
                /CARD|PANEL|MODAL|POPOVER|WIDGET/.test(tag) === false);
        }
        if (invertOk && !el.dataset.xmInverted &&
            (isTransparentBg(bg) || bgIsLight)) {
            el.style.filter = 'invert(1) hue-rotate(180deg)';
            el.dataset.xmInverted = '1';
        }
        // v2.5: pure-black native buttons (Transfer / Reply, Annotate,
        // Expand, Filter) stayed black - the fixer only darkened LIGHT
        // surfaces, and the CSS button rule has no !important on purpose
        // (the response bars keep their inline colours). Give black
        // buttons the navy treatment inline, bars excluded by inBar().
        if (tag === 'BUTTON' && !el.dataset.xmDarkened && bg && bg.a >= 0.6 &&
            bg.r < 30 && bg.g < 30 && bg.b < 30) {
            el.style.backgroundColor = '#101c30';
            el.style.color = LIGHT_TEXT;
            el.style.borderColor = STEEL;
            el.dataset.xmDarkened = '1';
        }
        // Flip dark text to light. Always safe when we just darkened this
        // element's own background. On a transparent background, only when
        // the text is NOT inside a custom element (whose shadow background
        // is probably still white - flipping there would be light-on-white).
        if (tag !== 'A' && isDarkText(fg) &&
            (bgIsLight || (isTransparentBg(bg) && !insideCustomEl(el)))) {
            el.style.color = LIGHT_TEXT;
        }
    }

    // Roots already watched, so each shadow root / frame gets one observer.
    var observedRoots = new Set();
    var injectedDocs = new WeakSet();
    var injectedRoots = new WeakSet();

    // v2.6, Lobby check: injectCss() only ever injected into a Document,
    // so a tr.caseDue (or a header, or a table head) inside an OPEN
    // shadow root never saw any of the stylesheet - the gradient, the
    // header navy, the thead navy, all of it. Inject the same stylesheet
    // into each shadow root once, guarded so it never doubles up.
    function injectCssIntoRoot(root) {
        if (!root || injectedRoots.has(root)) return;
        injectedRoots.add(root);
        try {
            var s = document.createElement('style');
            s.appendChild(document.createTextNode(css));
            root.appendChild(s);
        } catch (e) { /* some roots refuse children; the fixer covers them */ }
    }

    // v3.0: the two <kat-card> shadow roots inside #composer/#review
    // have no theme <style> inside - fixSubtree never walks into the
    // inverted composer, so injectCssIntoRoot never reaches them.
    // Inject a small stylesheet with PRE-inversion colours (the
    // ancestor filter inverts them): #e2ebfb renders as the theme
    // surface, #10151a renders as light text.
    var composerShadowCss = [
        ':host { background-color: #e2ebfb !important; color: #10151a !important; }',
        'input, textarea, select, button { background-color: #e2ebfb !important; color: #10151a !important; border-color: #10151a !important; }',
        'h1, h2, h3, h4, h5 { color: #10151a !important; }',
        'a { color: #915d00 !important; }',
        /* v1.1: containers and text inside composer/review shadow
           roots - the review inner message body may live in one. */
        'div, section, article { background-color: #e2ebfb !important; color: #10151a !important; }',
        'span, p, li, td { color: #10151a !important; }'
    ].join('\n');
    var injectedComposerRoots = new WeakSet();
    function injectComposerShadowCss() {
        var boxes = document.querySelectorAll('#composer, #review');
        for (var i = 0; i < boxes.length; i++) {
            var all = boxes[i].querySelectorAll('*');
            for (var j = 0; j < all.length; j++) {
                var sr = all[j].shadowRoot;
                if (sr && !injectedComposerRoots.has(sr)) {
                    injectedComposerRoots.add(sr);
                    try {
                        var s = document.createElement('style');
                        s.appendChild(document.createTextNode(composerShadowCss));
                        sr.appendChild(s);
                    } catch (e) { /* some roots refuse children */ }
                }
            }
        }
    }

    // v3.1: the text-based passes (composer extras, Lobby chrome,
    // dim text) only ran from fixAll, so text that appears late - the
    // Page Translation line on the Lobby, the Lobby title bar - was
    // never themed. Re-run them (throttled) whenever the page changes.
    var lastStyleRun = 0;
    function runStylePasses() {
        var now = Date.now();
        if (now - lastStyleRun < 1000) return;
        lastStyleRun = now;
        styleComposerExtras();
        styleLobbyChrome();
        styleDimText();
        styleRelayBars();
        styleHeaderIcons();
    }

    // v3.3: the duration text may tick inside a nested element (a
    // span in the TD), not the TD itself - walk up to the nearest
    // TD/TH so the re-check lands on the cell, not on the span.
    function nearestCell(el) {
        while (el) {
            if (el.tagName === 'TD' || el.tagName === 'TH') return el;
            el = el.parentNode;
        }
        return null;
    }

    function handleMutations(mutations) {
        for (var i = 0; i < mutations.length; i++) {
            var m = mutations[i];
            if (m.type === 'childList') {
                for (var j = 0; j < m.addedNodes.length; j++) {
                    if (m.addedNodes[j].nodeType === 1 ||
                        m.addedNodes[j].nodeType === 11) fixSubtree(m.addedNodes[j]);
                }
                // v3.2: a text node added inside a TD/TH (a ticking SLA
                // duration, a late-filling cell) is skipped by fixSubtree
                // above, so re-check the cell itself.
                // v3.3: trace up to the nearest cell - the text may sit
                // in a nested span, and re-checking the span never
                // reaches the TD.
                var _cell = nearestCell(m.target);
                if (_cell) fixSubtree(_cell);
            } else if (m.type === 'characterData') {
                // v3.2: a duration ticking in place - re-check the cell
                // so one that just went negative goes red.
                // v3.3: trace up to the nearest cell (see above).
                var _cell2 = m.target ? nearestCell(m.target.parentNode) : null;
                if (_cell2) fixSubtree(_cell2);
                else if (m.target && m.target.parentNode) fixSubtree(m.target.parentNode);
            } else {
                // A class/style change (e.g. a reply expanding) can reveal
                // content - re-check the whole subtree, not just the node.
                // Already-fixed nodes are skipped cheaply (xmChecked), and
                // every fix is idempotent, so this cannot loop.
                fixSubtree(m.target);
            }
        }
        runStylePasses();
    }

    function watchRoot(root) {
        if (!root || observedRoots.has(root) || !window.MutationObserver) return;
        observedRoots.add(root);
        try {
            new MutationObserver(handleMutations).observe(root, OBSERVE_OPTS);
        } catch (e) { /* some roots refuse observers; the interval covers them */ }
    }

    function fixSubtree(root) {
        var queue = [root], head = 0, processed = 0;
        while (head < queue.length && processed < MAX_PER_PASS) {
            var el = queue[head++];
            if (el.nodeType === 11) { // shadow root / document fragment
                injectCssIntoRoot(el);
                watchRoot(el);
                var fk = el.children;
                for (var i = 0; i < fk.length; i++) queue.push(fk[i]);
                continue;
            }
            if (el.nodeType !== 1) continue;
            // v1.2: the sky animation container is the theme's own -
            // ships and bolts keep their own colours, so never let
            // the fixer darken, flip or invert anything inside it.
            if (el.closest && (el.closest('#xm-night') || el.closest('#xm-night-canvas') || el.closest('#xm-moon-canvas') || el.closest('#xm-sleigh-toggle'))) continue;
            // Never theme inside the inverted composer or review screen -
            // not even their shadow trees (closest() cannot see across a
            // shadow boundary).
            if (el.id !== 'composer' && el.id !== 'review' && el.closest && el.closest('#composer, #review')) continue;
            // v2.5: re-check an inverted container even if it was already
            // checked - it may have filled since it was (wrongly) inverted
            // while empty. Clear the inversion and the checked flag so
            // fixOne themes it normally below.
            if (el.dataset.xmInverted && el.id !== 'composer' && el.id !== 'review' &&
                /CARD|PANEL|MODAL|POPOVER|WIDGET/.test(el.tagName) && hasVisibleLightDom(el)) {
                el.style.filter = '';
                delete el.dataset.xmInverted;
                delete el.dataset.xmChecked;
            }
            // v3.5/v1.9: same as the fixOne un-invert above, for
            // kat-labels already checked - fixOne will not re-run on
            // them, so clear the inversion here when the text has
            // gone light. No flag clear needed: the text is already
            // light via CSS, nothing else for fixOne to do.
            if (el.dataset.xmInverted && el.tagName === 'KAT-LABEL') {
                var _klT3 = firstTextDescendant(el);
                var _klC3 = _klT3 ? (window.getComputedStyle(_klT3).color || '') : '';
                if (_klC3 && !isDarkText(parseRgb(_klC3))) {
                    el.style.filter = '';
                    delete el.dataset.xmInverted;
                }
            }
            // v2.7: THE v2.6 miss. A row is checked once, then Paragon
            // adds the due class / peach background afterwards (async
            // table load), and the fixer never re-ran it - fixSubtree
            // skips every already-checked node, and the 60s interval
            // re-ran fixAll but fixAll re-ran the same skip. So clear
            // the checked flag for any untreated due / SLA candidate,
            // and for any untreated TR/TD whose background has since
            // turned peach, so fixOne runs on it again on this pass.
            // Already-treated rows keep their dataset flags and are
            // left alone, so this cannot loop.
            if (el.dataset.xmChecked) {
                // v2.9 migration: a due cell painted by v2.7/v2.8
                // carries a per-cell gradient in its inline style.
                // Clear its flags so fixOne re-runs and makes it
                // transparent (row-wide wash only).
                if ((el.tagName === 'TD' || el.tagName === 'TH') &&
                    el.dataset.xmCaseDueCell && el.style && el.style.background &&
                    el.style.background.indexOf('gradient') !== -1 &&
                    isCaseDueRow(el)) {
                    delete el.dataset.xmCaseDueCell;
                    delete el.dataset.xmChecked;
                }
                var _cls7 = (el.className && typeof el.className === 'string') ? el.className : '';
                var _due7 = _cls7.indexOf('caseDue') !== -1 ||
                    _cls7.indexOf('overdue') !== -1 ||
                    _cls7.indexOf('sla-exceeded-status') !== -1 ||
                    isCaseDueRow(el);
                if (_due7 && !el.dataset.xmCaseDue && !el.dataset.xmSla && !el.dataset.xmCaseDueCell) {
                    delete el.dataset.xmChecked;
                } else if ((el.tagName === 'TR' || el.tagName === 'TD' || el.tagName === 'TH') &&
                    !el.dataset.xmPeach && !el.dataset.xmCaseDue && !el.dataset.xmCaseDueCell) {
                    try {
                        var _bg7 = parseRgb(getComputedStyle(el).backgroundColor);
                        if (isPeachBg(_bg7)) delete el.dataset.xmChecked;
                    } catch (e) { /* computed style unavailable; skip */ }
                }
                // v3.2: a due cell whose text has BECOME an SLA
                // indicator since it was first checked - the search
                // durations tick every second and cells can fill in
                // after the first pass - but which has no SLA flag
                // yet. Clear the checked flag so fixOne re-runs and
                // colours it red. (The first pass may have run on an
                // empty or positive cell; the v3.0/v3.1 reports proved
                // the negative durations stayed light.)
                // v3.3: also re-run when the cell HAS the flag but has
                // no inline colour - a flag can survive a style reset
                // while the colour is lost. If the inline colour IS
                // set, the fixer did its job and something else is
                // overriding it, so leave it alone (re-running would
                // only churn the same style every pass).
                if ((el.tagName === 'TD' || el.tagName === 'TH') &&
                    isCaseDueRow(el) &&
                    isSlaCellText((el.textContent || '').trim()) &&
                    (!el.dataset.xmSla || !el.style.color)) {
                    delete el.dataset.xmSla;
                    delete el.dataset.xmChecked;
                }
                // v3.0: buttons and panels that were first seen while
                // their background was still transparent, then painted
                // white later (Transfer/Reply buttons, Transfer box,
                // Contact Reason flo-box, uc-kat-button, notification
                // empty-state). Re-check only those candidates, so the
                // pass stays cheap; the CSS backstops above cover them
                // even if this misses.
                if (!el.dataset.xmDarkened && !el.dataset.xmInverted &&
                    (el.tagName === 'BUTTON' || el.tagName === 'KAT-BOX' ||
                     el.tagName === 'KAT-CARD' || el.tagName === 'PM-CARD' ||
                     (el.className && typeof el.className === 'string' &&
                      (el.className.indexOf('flo-box') !== -1 ||
                       el.className.indexOf('transfer-box') !== -1 ||
                       el.className.indexOf('uc-kat-button') !== -1 ||
                       el.className.indexOf('uc-notification-empty') !== -1)))) {
                    try {
                        var _bg3 = parseRgb(getComputedStyle(el).backgroundColor);
                        if (isLightBg(_bg3) || isPeachBg(_bg3)) delete el.dataset.xmChecked;
                    } catch (e) { /* computed style unavailable; skip */ }
                }
                // v1.1, live audit case 23682940461: same late-paint
                // problem, black/grey edition - panels first seen
                // transparent, then painted black or dark grey
                // (filter toolbar, info panels, message rows).
                // Re-check any unthemed container or form control
                // whose background has since gone black, grey or
                // light. Theme colours are excluded by
                // isBlackOrGreyBg, so themed nodes never churn.
                if (!el.dataset.xmDarkened && !el.dataset.xmInverted &&
                    (el.tagName === 'DIV' || el.tagName === 'SECTION' ||
                     el.tagName === 'ASIDE' || el.tagName === 'HEADER' ||
                     el.tagName === 'FOOTER' || el.tagName === 'UL' ||
                     el.tagName === 'LI' || el.tagName === 'TD' ||
                     el.tagName === 'TH' || el.tagName === 'TABLE' ||
                     el.tagName === 'TBODY' || el.tagName === 'INPUT' ||
                     el.tagName === 'TEXTAREA' || el.tagName === 'SELECT')) {
                    try {
                        var _bgB = parseRgb(getComputedStyle(el).backgroundColor);
                        if (isBlackOrGreyBg(_bgB) || isLightBg(_bgB) || isPeachBg(_bgB)) delete el.dataset.xmChecked;
                    } catch (e) { /* computed style unavailable; skip */ }
                }
            }
            if (!el.dataset.xmChecked) {
                fixOne(el);
                el.dataset.xmChecked = '1';
                processed++;
            }
            // The composer / review screen is inverted as one piece: do
            // not walk into it.
            if (el.id === 'composer' || el.id === 'review') continue;
            if (el.shadowRoot) {
                injectCssIntoRoot(el.shadowRoot);
                watchRoot(el.shadowRoot);
                queue.push(el.shadowRoot);
            }
            var kids = el.children;
            for (var j = 0; j < kids.length; j++) queue.push(kids[j]);
        }
    }

    function fixFrame(iframe) {
        var doc;
        try { doc = iframe.contentDocument; } catch (e) { return; }
        if (!doc || !doc.body || injectedDocs.has(doc)) return;
        injectedDocs.add(doc);
        try {
            injectCss(doc);
            fixSubtree(doc.body);
            watchRoot(doc.body);
        } catch (e) { /* cross-origin or not ready yet; retried by the interval */ }
    }

    /* ---- CloudFront widget iframes (v1.6) -----------------------------------
       Follow ups, Bookmarks and Contact Reason are iframes loading
       widget.html from d1u16vxl4h9h9c.cloudfront.net - a different origin,
       so the top page cannot reach inside them at all. This same script
       runs inside those frames (see @match) and themes them from within.
       The frame tells the top page it is themed via postMessage; if no
       message arrives within ~3s of the frame appearing (Tampermonkey
       could not inject into the sandboxed frame), the top page darkens
       it by inverting the frame element instead. The message guarantees
       the two never stack into a double inversion. -------------------------- */
    var widgetInnerScriptWorks = false;
    var widgetFrameSeen = new WeakMap();

    window.addEventListener('message', function (e) {
        if (e.data && e.data.xmThemed === true &&
            typeof e.origin === 'string' &&
            e.origin.indexOf('.cloudfront.net') !== -1) {
            widgetInnerScriptWorks = true;
        }
    });

    function checkWidgetFrames() {
        if (widgetInnerScriptWorks) return;
        var now = Date.now();
        var frames = document.querySelectorAll('iframe[src*="cloudfront.net/widget.html"]');
        for (var i = 0; i < frames.length; i++) {
            var f = frames[i];
            if (f.dataset.xmInverted) continue;
            if (!widgetFrameSeen.has(f)) { widgetFrameSeen.set(f, now); continue; }
            if (now - widgetFrameSeen.get(f) > 3000) {
                // No inner script answered: darken by inverting the frame.
                f.style.filter = 'invert(1) hue-rotate(180deg)';
                f.dataset.xmInverted = '1';
            }
        }
    }

    // v2.5: inside the inverted composer / review, Review must stand
    // out from Cancel and errors must read as errors. CSS cannot target
    // a button by its text, so do it here by label, with PRE-inversion
    // colours (the ancestor filter inverts them): #915d00 renders as
    // warm gold #cd993c, #eaf1ff renders as dark navy text, and
    // #ff6550 renders as red [245,91,70]. Runs separately because
    // fixSubtree never walks inside #composer / #review.
    function buttonLabel(el) {
        var tx = (el.textContent || '').trim();
        if (tx) return tx;
        if (el.shadowRoot) return (el.shadowRoot.textContent || '').trim();
        return '';
    }
    function styleComposerExtras() {
        var boxes = document.querySelectorAll('#composer, #review');
        for (var i = 0; i < boxes.length; i++) {
            var btns = boxes[i].querySelectorAll('button, kat-button');
            for (var j = 0; j < btns.length; j++) {
                if (buttonLabel(btns[j]) === 'Review' && !btns[j].dataset.xmPrimary) {
                    btns[j].style.backgroundColor = '#915d00';
                    btns[j].style.color = '#eaf1ff';
                    btns[j].style.borderColor = '#915d00';
                    btns[j].style.fontWeight = '700';
                    btns[j].dataset.xmPrimary = '1';
                }
            }
            var all = boxes[i].querySelectorAll('*');
            for (var k = 0; k < all.length; k++) {
                var tx2 = (all[k].textContent || '').trim();
                if (tx2.indexOf('Error:') === 0 && !all[k].dataset.xmError) {
                    all[k].style.color = '#ff6550';
                    all[k].dataset.xmError = '1';
                }
            }
            // v1.1, live audit case 23682940461: containers inside
            // the composer/review the CSS div rule cannot reach
            // (or that were painted after it) - the attachments
            // dropzone, the 'To' row and the review inner message
            // body all rendered black. Any opaque container that
            // is not already the pre-inversion surface gets it
            // now. Skips the email chip (its own pre-inversion
            // colours), the Review primary button, and form
            // controls/buttons (their own rules). A distinct
            // pre-inversion tint (e.g. an error banner) is also
            // flattened to the surface - none is known in the
            // composer today; the audit's black islands win.
            for (var c = 0; c < all.length; c++) {
                var _cel = all[c];
                var _ctag = _cel.tagName;
                if (_ctag === 'INPUT' || _ctag === 'TEXTAREA' || _ctag === 'SELECT' ||
                    _ctag === 'OPTION' || _ctag === 'BUTTON' || _ctag === 'KAT-BUTTON') continue;
                if (_cel.dataset.xmPrimary) continue;
                if (_cel.className && typeof _cel.className === 'string' &&
                    _cel.className.indexOf('default') !== -1) continue;
                try {
                    var _cbg = parseRgb(getComputedStyle(_cel).backgroundColor);
                    if (_cbg && _cbg.a >= 0.6 && !isThemeBg(_cbg) &&
                        (_cbg.r !== 228 || _cbg.g !== 235 || _cbg.b !== 252) &&
                        (isLightBg(_cbg) || isBlackOrGreyBg(_cbg))) {
                        _cel.style.setProperty('background-color', '#e2ebfb', 'important');
                        _cel.dataset.xmComposerBg = '1';
                    }
                } catch (e) { /* computed style unavailable; skip */ }
            }
        }
    }

    // v1.1, live audit case 23682940461: the band behind the Relay
    // reply-script buttons renders pure black, even though the
    // theme CSS sets the bar ids to the bar colour - the scripts
    // set their own inline background (rgba(255,255,255,0.95)) at
    // creation, and the band's wrapper div was never targeted at
    // all. Set the bar and its wrapper to the theme bar colour
    // inline (important, so it beats the scripts' inline style)
    // and re-assert on every style pass, since the scripts
    // rebuild the bar.
    function styleRelayBars() {
        var bars = document.querySelectorAll('#tm-main-bar, #tm-tech-bar, #tm-auctions-bar, .tm-switch-tray');
        for (var i = 0; i < bars.length; i++) {
            var bar = bars[i];
            bar.style.setProperty('background-color', BAR_BG, 'important');
            var wrap = bar.parentElement;
            if (wrap && wrap !== document.body && wrap !== document.documentElement) {
                try {
                    var _wbg = parseRgb(getComputedStyle(wrap).backgroundColor);
                    if (_wbg && _wbg.a >= 0.6 && isBlackOrGreyBg(_wbg)) {
                        wrap.style.setProperty('background-color', BAR_BG, 'important');
                    }
                } catch (e) { /* computed style unavailable; skip */ }
            }
        }
    }

    // v1.1, live audit case 23682940461: the notification bell is
    // a white square, and the Page Translation globe and search
    // button are light grey - small unthemed light spots in the
    // header. Match them by their labels (the only stable
    // handle) and force a transparent background with blue icons,
    // re-asserted on every style pass. Scoped to the header so a
    // 'search' label elsewhere on the page is never touched.
    function styleHeaderIcons() {
        var scopes = document.querySelectorAll('header, [role="banner"]');
        for (var i = 0; i < scopes.length; i++) {
            var els = scopes[i].querySelectorAll('button, a, span, i, svg, [role="button"]');
            for (var j = 0; j < els.length; j++) {
                var el = els[j];
                var lab = (el.getAttribute && (el.getAttribute('title') || el.getAttribute('aria-label') || '')) || '';
                if (!/cia|critical|translat|^search$/i.test(lab.trim())) continue;
                el.style.setProperty('background-color', 'transparent', 'important');
                el.style.setProperty('color', BODY_TEXT, 'important');
                var svgs = el.tagName === 'SVG' ? [el] : el.querySelectorAll('svg');
                for (var k = 0; k < svgs.length; k++) {
                    svgs[k].style.setProperty('fill', MOONLIGHT, 'important');
                    svgs[k].style.setProperty('stroke', MOONLIGHT, 'important');
                }
                if (el.tagName === 'I') el.style.setProperty('color', MOONLIGHT, 'important');
            }
        }
    }

    // v3.0: the Page Translation line "Viewing in original language."
    // is a classless div in mid-grey (#555555) on navy, 2.44:1, on
    // every page. No selector can reach it, so match it by its text.
    function styleDimText() {
        var els = document.querySelectorAll('div, span');
        for (var i = 0; i < els.length; i++) {
            var t = (els[i].textContent || '').trim();
            if (t === 'Viewing in original language.' && !els[i].dataset.xmDimText) {
                els[i].style.color = BODY_TEXT;
                els[i].dataset.xmDimText = '1';
            }
            // v3.1: the info-table toggle is dark teal (#008296) on
            // navy, 2.39:1 - give it the theme blue. (The info table
            // itself is collapsed until this is clicked, which is why
            // the diagnostic never found its heading.)
            if ((t === 'Show all case and seller info' || t === 'Hide case and seller info') && !els[i].dataset.xmDimText) {
                els[i].style.color = MOONLIGHT;
                els[i].dataset.xmDimText = '1';
            }
        }
    }

    // v2.7: the Lobby header bar is still medium grey on v2.6 - the
    // CSS 'header' rule never matched it, so it is not a <header>
    // element (its tag/class are not exposed to the browser tools, so
    // this is text-based instead). Find the LOBBY heading and theme
    // its bar, and find the "N Open Cases" title bar and theme it.
    function styleLobbyChrome() {
        var h = document.querySelector('h1');
        if (h && h.textContent.trim() === 'LOBBY' && !h.dataset.xmLobbyHead) {
            var bar = h.closest('header') || h.parentElement;
            if (bar) {
                bar.style.backgroundColor = '#070d1c';
                bar.style.borderBottom = '2px solid rgba(143,184,232,0.55)';
                var icons = bar.querySelectorAll('button, svg, i');
                for (var ii = 0; ii < icons.length; ii++) {
                    icons[ii].style.color = '#e6ebf0';
                }
            }
            h.dataset.xmLobbyHead = '1';
        }
        // v3.0: the exact regex never matched - the bar carries an
        // icon or extra node, so its textContent is more than "N Open
        // Cases". v3.1: still not found, so the count may sit in a
        // separate element with no whitespace ("25Open Cases") - match
        // "Open Cases" alone. Take the shortest element that contains it.
        // v3.2: still not found, so the casing may differ ("Open cases") - match case-insensitively, and allow a longer container (the bar may carry extra controls).
        if (!document.querySelector('[data-xm-open-cases]')) {
            var els = document.querySelectorAll('div, span, h2, h3');
            var best = null, bestLen = Infinity;
            for (var jj = 0; jj < els.length; jj++) {
                var _t = (els[jj].textContent || '');
                if (/open cases/i.test(_t) && _t.length < 200 && _t.length < bestLen) {
                    best = els[jj]; bestLen = _t.length;
                }
            }
            if (best) {
                best.style.backgroundColor = '#070d1c';
                best.style.color = '#e6ebf0';
                best.dataset.xmOpenCases = '1';
            }
        }
    }

    /* ---- Christmas night scene (v1.0, moon to the background in v1.2) --------
       A beautiful night sky over the whole page, Clone Wars style: the
       stars and aurora live on a fixed canvas above the page
       (z-index 10001, pointer-events none, so it never blocks a
       click) - the stars twinkle over the panes and a slow aurora
       drifts across the top - while the moon lives on its own canvas
       behind the page (z-index -1), glowing through the open parts of
       the page. Every few minutes Santa's sleigh crosses the sky. The
       panes stay dark and readable; the scene shows through them
       because it is painted over them, exactly like the Clone Wars
       starfield. Only the top frame runs it - never inside the widget
       iframes. The fixer never touches the night (see the guard in
       fixSubtree): the stars, moon and sleigh keep their own colours.
       window.xmSleighTest() summons a sleigh on demand from the
       console, and every event logs one short line. ------ */
    var NIGHT_MIN_MS = 240000; // 4 minutes between sleigh passes
    var NIGHT_MAX_MS = 480000; // 8 minutes between sleigh passes
    var NIGHT_FIRST_MIN_MS = 25000; // first pass comes sooner
    var NIGHT_FIRST_MAX_MS = 45000; // so it is seen, not wondered about
    var nightOff = false;
    try { nightOff = window.localStorage.getItem('xmSleighOff') === '1'; } catch (e) {}
    var nightReduced = false;
    try { nightReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    var nightTimer = null;
    var nightNextAt = 0;
    var nightEl = null;
    var nightCanvasEl = null;
    var nightResizeDone = false;
    var nightStyleDone = false;
    var nightStars = null; // seeded star list, drawn once, twinkled by alpha
    var nightPhase = 0; // aurora drift phase, advanced on each redraw
    var nightRedrawTimer = null;

    var nightCss = [
        '#xm-night { position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; pointer-events: none; z-index: 10002; overflow: visible; }', // above the Relay bar (9999) and the night canvas (10001)
        '#xm-night * { pointer-events: none; }',
        '.xm-sleigh { position: absolute; pointer-events: none; will-change: transform, left, top; }',
        '.xm-sleigh svg { display: block; }',
    ].join('\n');

    function xmMulberry32(seed) {
        var a = seed >>> 0;
        return function () {
            a |= 0; a = (a + 0x6D2B79F5) | 0;
            var t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function xmNightLog(msg) {
        if (typeof console !== 'undefined' && console.log) console.log('[xm-night] ' + msg);
    }

    /* Sleigh drawing (v1.0): one inline SVG, nose pointing right (the
       crossing animation flips it for right-to-left passes). A dark
       silhouette - sleigh, Santa and three reindeer - with a gold glow
       behind the sleigh and a red glowing nose on the lead reindeer. */
    var XM_SLEIGH_SVG = '<svg viewBox="0 0 320 80" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="xm-sleigh-glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#f2b234" stop-opacity="0.35"/><stop offset="1" stop-color="#f2b234" stop-opacity="0"/></radialGradient><radialGradient id="xm-nose-glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ff4444" stop-opacity="0.9"/><stop offset="1" stop-color="#ff4444" stop-opacity="0"/></radialGradient></defs><ellipse cx="95" cy="42" rx="75" ry="28" fill="url(#xm-sleigh-glow)"/><g fill="#141a26" stroke="#141a26"><path d="M18,64 Q80,72 155,64" fill="none" stroke-width="3"/><path d="M40,64 L40,56 M120,64 L120,56" stroke-width="2"/><path d="M28,58 L30,44 Q32,36 42,36 L120,36 Q132,36 134,46 L136,58 Z"/><path d="M134,46 Q148,44 148,34 Q148,28 142,28" fill="none" stroke-width="3"/><path d="M28,44 Q20,40 20,32 Q20,26 26,26" fill="none" stroke-width="3"/><ellipse cx="70" cy="28" rx="14" ry="12"/><circle cx="72" cy="14" r="6"/><path d="M66,10 Q72,2 80,8 L78,12 L68,12 Z"/><ellipse cx="115" cy="30" rx="10" ry="8"/><g><ellipse cx="190" cy="42" rx="17" ry="8"/><path d="M204,38 L214,30" stroke-width="2"/><circle cx="216" cy="28" r="5"/><path d="M214,24 L210,16 M214,24 L218,16" fill="none" stroke-width="1.5"/><path d="M178,48 L176,62 M186,48 L186,62 M196,48 L198,62 M204,48 L206,62" fill="none" stroke-width="2"/><path d="M174,40 L168,44" stroke-width="2"/></g><g><ellipse cx="235" cy="42" rx="17" ry="8"/><path d="M249,38 L259,30" stroke-width="2"/><circle cx="261" cy="28" r="5"/><path d="M259,24 L255,16 M259,24 L263,16" fill="none" stroke-width="1.5"/><path d="M223,48 L221,62 M231,48 L231,62 M241,48 L243,62 M249,48 L251,62" fill="none" stroke-width="2"/><path d="M219,40 L213,44" stroke-width="2"/></g><g><ellipse cx="280" cy="40" rx="17" ry="8"/><path d="M294,36 L304,28" stroke-width="2"/><circle cx="306" cy="26" r="5"/><path d="M304,22 L300,14 M304,22 L308,14" fill="none" stroke-width="1.5"/><path d="M268,46 L266,60 M276,46 L276,60 M286,46 L288,60 M294,46 L296,60" fill="none" stroke-width="2"/><path d="M264,38 L258,42" stroke-width="2"/></g><path d="M150,40 L214,30 M150,44 L259,30 M150,48 L304,28" fill="none" stroke-width="1" opacity="0.7"/></g><circle cx="311" cy="27" r="7" fill="url(#xm-nose-glow)"/><circle cx="311" cy="27" r="3" fill="#ff4444"/></svg>';

    function ensureNight() {
        // A cached element can be detached (an SPA navigation replacing
        // the body, a Paragon re-render) - only a connected one counts.
        if (nightEl && nightEl.isConnected) return nightEl;
        nightEl = document.getElementById('xm-night');
        if (nightEl) return nightEl;
        nightEl = document.createElement('div');
        nightEl.id = 'xm-night';
        // The stylesheet lives in <head>, which a body replacement does
        // not touch - only add it once, so repeated heals do not stack
        // duplicate style elements.
        if (!nightStyleDone) {
            var st = document.createElement('style');
            st.type = 'text/css';
            st.appendChild(document.createTextNode(nightCss));
            document.head.appendChild(st);
            nightStyleDone = true;
        }
        document.body.appendChild(nightEl);
        return nightEl;
    }

    /* Night canvas (v1.0, moon moved to its own background canvas in
       v1.2): 680 stars (600 far small + 80 near bright, seed 99, same
       brightness and warm/cool mix as the Clone Wars starfield) and a
       slow aurora across the top. Always on, top frame only,
       pointer-events none, z-index 10001 (below the sleigh sky at
       10002, above the Relay bar at 9999), so the night sits over the
       page exactly like the Clone Wars starfield does. The stars are
       seeded, so they never move; a slow redraw (every 600ms) twinkles
       them and drifts the aurora. Under reduced motion the canvas is
       drawn once and left still. */
    function xmBuildStars() {
        var rnd = xmMulberry32(99);
        var stars = [];
        var layers = [
            { count: 600, rMin: 0.5, rMax: 1.0 }, // far layer, small dim stars
            { count: 80, rMin: 1.0, rMax: 1.8 } // near layer, bright stars
        ];
        for (var li = 0; li < layers.length; li++) {
            var L = layers[li];
            for (var i = 0; i < L.count; i++) {
                var b = 0.35 + rnd() * 0.65; // brightness
                var warm = rnd() > 0.7; // 30% warm
                stars.push({
                    x: rnd(), y: rnd(),
                    r: L.rMin + rnd() * (L.rMax - L.rMin),
                    b: b, warm: warm,
                    phase: rnd() * Math.PI * 2
                });
            }
        }
        return stars;
    }

    function drawNightCanvas() {
        if (!nightCanvasEl) return;
        var dpr = window.devicePixelRatio || 1;
        var w = window.innerWidth;
        var h = window.innerHeight;
        nightCanvasEl.width = Math.round(w * dpr);
        nightCanvasEl.height = Math.round(h * dpr);
        var g = nightCanvasEl.getContext('2d');
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, w, h);
        var now = Date.now();
        // Aurora: two slow wavy bands across the top, very faint, so
        // they never fight the text. The phase drifts a little on
        // every redraw.
        var bands = [
            { y0: 0.02, y1: 0.30, color: '74,222,128', alpha: 0.055, speed: 0.00012 },
            { y0: 0.06, y1: 0.22, color: '45,212,191', alpha: 0.045, speed: 0.00009 }
        ];
        for (var bi = 0; bi < bands.length; bi++) {
            var B = bands[bi];
            var top = h * B.y0, bot = h * B.y1;
            var grad = g.createLinearGradient(0, top, 0, bot);
            grad.addColorStop(0, 'rgba(' + B.color + ',0)');
            grad.addColorStop(0.5, 'rgba(' + B.color + ',' + B.alpha + ')');
            grad.addColorStop(1, 'rgba(' + B.color + ',0)');
            g.fillStyle = grad;
            g.beginPath();
            g.moveTo(0, bot);
            for (var x = 0; x <= w; x += 24) {
                var wave = Math.sin(x * 0.004 + nightPhase * B.speed * 1000 + bi * 2.1) * (h * 0.03)
                    + Math.sin(x * 0.0016 - nightPhase * B.speed * 600 + bi * 1.3) * (h * 0.05);
                g.lineTo(x, top + (bot - top) * 0.5 + wave);
            }
            g.lineTo(w, bot);
            g.closePath();
            g.fill();
        }
        // v1.2: the moon no longer lives on this canvas - it has its
        // own background canvas (drawMoonCanvas / ensureMoonCanvas)
        // behind the page, so it glows through the open parts of
        // the page instead of over the panes.
        // Stars: seeded positions, twinkled by a slow sine per star.
        if (!nightStars) nightStars = xmBuildStars();
        for (var si = 0; si < nightStars.length; si++) {
            var s = nightStars[si];
            var tw = nightReduced ? 1 : (0.72 + 0.28 * Math.sin(now * 0.0011 + s.phase));
            var a = s.b * tw;
            var r = a * (s.warm ? 1 : 0.85);
            var gg = a * 0.92;
            var bb = a * (s.warm ? 0.75 : 1);
            g.fillStyle = 'rgba(' + Math.round(r * 255) + ',' + Math.round(gg * 255) + ',' + Math.round(bb * 255) + ',' + a.toFixed(3) + ')';
            g.beginPath();
            g.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
            g.fill();
        }
        nightPhase += 1;
    }

    function ensureNightCanvas() {
        // Top frame only, like the night - widget frames get no scene.
        if (window.top !== window) return null;
        if (!nightResizeDone) {
            nightResizeDone = true;
            window.addEventListener('resize', drawNightCanvas);
        }
        nightCanvasEl = document.getElementById('xm-night-canvas');
        if (!nightCanvasEl) {
            nightCanvasEl = document.createElement('canvas');
            nightCanvasEl.id = 'xm-night-canvas';
            nightCanvasEl.style.cssText = 'position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; pointer-events: none; z-index: 10001;';
            document.body.appendChild(nightCanvasEl);
        }
        drawNightCanvas();
        // Slow redraw for the twinkle and the aurora drift - 600ms is
        // plenty, and it stops entirely under reduced motion.
        if (!nightReduced && !nightRedrawTimer) {
            nightRedrawTimer = setInterval(drawNightCanvas, 600);
        }
        return nightCanvasEl;
    }


    /* Moon canvas (v1.2): the moon lives on its own canvas BEHIND the
       page (z-index -1, pointer-events none), so it glows through the
       open parts of the page instead of over the panes. Same moon as
       before - top-right, soft glow, a few craters - just on the
       background layer now. Drawn once (and on resize); it never
       twinkles or moves, so there is no redraw timer. The sleigh
       (z-index 10002) and the stars (z-index 10001) still pass in
       front of it, as they did when it shared their canvas. */
    var moonCanvasEl = null;
    var moonResizeDone = false;
    function drawMoonCanvas() {
        if (!moonCanvasEl) return;
        var dpr = window.devicePixelRatio || 1;
        var w = window.innerWidth;
        var h = window.innerHeight;
        moonCanvasEl.width = Math.round(w * dpr);
        moonCanvasEl.height = Math.round(h * dpr);
        var g = moonCanvasEl.getContext('2d');
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, w, h);
        // Moon: top-right, soft glow, a few craters.
        var mx = w - 115, my = 95, mr = 46;
        var glow = g.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 2.6);
        glow.addColorStop(0, 'rgba(255,251,230,0.30)');
        glow.addColorStop(0.5, 'rgba(247,227,176,0.10)');
        glow.addColorStop(1, 'rgba(247,227,176,0)');
        g.fillStyle = glow;
        g.beginPath();
        g.arc(mx, my, mr * 2.6, 0, Math.PI * 2);
        g.fill();
        var disc = g.createRadialGradient(mx - mr * 0.3, my - mr * 0.3, mr * 0.1, mx, my, mr);
        disc.addColorStop(0, '#fffbe6');
        disc.addColorStop(1, '#f7e3b0');
        g.fillStyle = disc;
        g.beginPath();
        g.arc(mx, my, mr, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(190,180,150,0.45)';
        var craters = [[-14, -8, 7], [10, 12, 9], [16, -14, 5], [-4, 18, 6], [2, -2, 4]];
        for (var ci = 0; ci < craters.length; ci++) {
            g.beginPath();
            g.arc(mx + craters[ci][0], my + craters[ci][1], craters[ci][2], 0, Math.PI * 2);
            g.fill();
        }
    }
    function ensureMoonCanvas() {
        // Top frame only, like the night canvas - widget frames get no scene.
        if (window.top !== window) return null;
        // A cached element can be detached (an SPA navigation replacing
        // the body, a Paragon re-render) - only a connected one counts.
        if (moonCanvasEl && moonCanvasEl.isConnected) return moonCanvasEl;
        if (!moonResizeDone) {
            moonResizeDone = true;
            window.addEventListener('resize', drawMoonCanvas);
        }
        moonCanvasEl = document.getElementById('xm-moon-canvas');
        if (!moonCanvasEl) {
            moonCanvasEl = document.createElement('canvas');
            moonCanvasEl.id = 'xm-moon-canvas';
            moonCanvasEl.style.cssText = 'position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; pointer-events: none; z-index: -1;';
            // First child of body, so it sits behind the page content.
            if (document.body.firstChild) document.body.insertBefore(moonCanvasEl, document.body.firstChild);
            else document.body.appendChild(moonCanvasEl);
        }
        drawMoonCanvas();
        return moonCanvasEl;
    }

    /* Sleigh flyby (v1.0): one sleigh crosses the whole page at a
       random height in the upper two-thirds, on a gentle arc, then
       it is removed - nothing accumulates. A single timer drives the
       4-8 minute schedule and never pauses; the first pass comes
       sooner (25-45s) so it is seen, not wondered about. */
    function xmRunSleigh() {
        if (window.top !== window || nightOff || nightReduced) return;
        // One Santa at a time: if a sleigh is already crossing, do not
        // spawn a second one. The flag lives on window so it also holds
        // across a second installed copy sharing the page, and across
        // the toggle-on, test and cross-tab callers.
        if (window.__xmSleighFlying) return;
        var sky = ensureNight();
        if (!sky || !document.body) return;
        window.__xmSleighFlying = true;
        var w = window.innerWidth;
        var h = window.innerHeight;
        var rtl = Math.random() < 0.5;
        var baseY = Math.round(h * (0.15 + Math.random() * 0.40));
        var dur = 10000 + Math.random() * 2000; // ~10-12s crossing
        var el = document.createElement('div');
        el.className = 'xm-sleigh';
        el.innerHTML = XM_SLEIGH_SVG;
        var svg = el.firstChild;
        svg.setAttribute('width', '260');
        svg.setAttribute('height', '65');
        if (rtl) svg.style.transform = 'scaleX(-1)';
        sky.appendChild(el);
        var start = null;
        var fromX = rtl ? w + 320 : -320;
        var toX = rtl ? -320 : w + 320;
        function step(ts) {
            if (!el.isConnected) { window.__xmSleighFlying = false; return; }
            if (start === null) start = ts;
            var p = Math.min(1, (ts - start) / dur);
            var x = fromX + (toX - fromX) * p;
            var y = baseY + Math.sin(p * Math.PI) * -50 + Math.sin(ts * 0.004) * 3;
            el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
            if (p < 1) {
                requestAnimationFrame(step);
            } else {
                window.__xmSleighFlying = false;
                if (el.parentNode) el.parentNode.removeChild(el);
            }
        }
        requestAnimationFrame(step);
        xmNightLog('sleigh ' + (rtl ? 'right-to-left' : 'left-to-right') + ' at ' + baseY + 'px');
    }

    function scheduleNight() {
        if (nightTimer) clearTimeout(nightTimer);
        var first = nightNextAt === 0;
        var delay = first
            ? NIGHT_FIRST_MIN_MS + Math.random() * (NIGHT_FIRST_MAX_MS - NIGHT_FIRST_MIN_MS)
            : NIGHT_MIN_MS + Math.random() * (NIGHT_MAX_MS - NIGHT_MIN_MS);
        nightNextAt = Date.now() + delay;
        nightTimer = setTimeout(function () {
            nightTimer = null;
            xmRunSleigh();
            scheduleNight();
        }, delay);
    }

    function startNight() {
        if (nightReduced || nightOff) return;
        if (window.top !== window) return;
        // One scheduler per page: a second installed copy sharing the
        // page must not start its own timer chain, or the two schedules
        // drift and their sleighs overlap.
        if (window.__xmNightScheduler) return;
        window.__xmNightScheduler = true;
        ensureNight();
        scheduleNight();
        // No visibilitychange handler: the timer is never cleared
        // when the tab hides, and returning to a visible tab does not
        // reschedule - the standing timer is left alone.
    }


    /* Sleigh toggle button (v1.0): a small fixed button in the
       bottom-left corner turns the flying sleigh on and off - the
       stars, moon and aurora stay on, only the moving sleigh stops.
       The choice is remembered in localStorage, so it survives page
       loads, and other open Paragon tabs follow it live. The button
       renders at the maximum z-index, and it also checks what sits
       underneath it and lifts itself above the highest occupant, so
       it never ends up hidden behind the Relay bar, the Case Capture
       panel or anything else in that corner. Top frame only, and
       never under reduced motion (the sleigh never starts there). */
    var sleighToggleBtn = null;
    var sleighToggleResizeDone = false;
    function xmSleighTogglePaint() {
        if (!sleighToggleBtn) return;
        sleighToggleBtn.textContent = nightOff ? 'Sleigh: OFF' : 'Sleigh: ON';
        sleighToggleBtn.style.opacity = nightOff ? '0.65' : '1';
        sleighToggleBtn.style.borderColor = nightOff ? '#e5484d' : '#8fb8e8';
        sleighToggleBtn.style.color = nightOff ? '#ff8888' : '#d4a017';
    }
    function xmClearNightNow() {
        // Stop the timer and clear anything already flying.
        if (nightTimer) { clearTimeout(nightTimer); nightTimer = null; }
        nightNextAt = 0;
        window.__xmSleighFlying = false;
        var sky = document.getElementById('xm-night');
        if (sky) { while (sky.firstChild) sky.removeChild(sky.firstChild); }
    }
    function xmSleighFloatAbove() {
        var btn = sleighToggleBtn;
        if (!btn || !btn.isConnected) return;
        // Settle just above whatever fixed thing is in the way - and
        // settle there, not higher. Every call starts back at the base
        // 12px, finds the highest fixed occupant under the button, and
        // sits 8px above it, so the position never creeps upward across
        // calls. Only fixed UI counts: the Case Capture panel and the
        // like stay put, while page content scrolls away and must not
        // push the button around. The probed element is often a child
        // of the fixed panel, so walk up to the fixed ancestor. The
        // night and night canvas are pointer-events none, so the probe
        // skips them.
        var baseBottom = 12;
        btn.style.bottom = baseBottom + 'px';
        for (var pass = 0; pass < 2; pass++) {
            var rect = btn.getBoundingClientRect();
            var topmost = null;
            var wasHidden = btn.style.visibility;
            btn.style.visibility = 'hidden';
            try {
                var xs = [rect.left + 2, rect.left + rect.width / 2, rect.right - 2];
                var ys = [rect.top + 2, rect.top + rect.height / 2, rect.bottom - 2];
                for (var i = 0; i < xs.length; i++) {
                    for (var j = 0; j < ys.length; j++) {
                        var el = document.elementFromPoint(xs[i], ys[j]);
                        if (!el || el === document.body || el === document.documentElement) continue;
                        if (el === btn || btn.contains(el)) continue;
                        var fixed = null;
                        var node = el;
                        while (node && node !== document.body && node !== document.documentElement) {
                            var cs = window.getComputedStyle ? window.getComputedStyle(node) : null;
                            if (cs && cs.position === 'fixed') { fixed = node; break; }
                            node = node.parentElement;
                        }
                        if (!fixed) continue;
                        var r = fixed.getBoundingClientRect();
                        if (r.height <= 0) continue;
                        if (!topmost || r.top < topmost.getBoundingClientRect().top) topmost = fixed;
                    }
                }
            } finally {
                btn.style.visibility = wasHidden;
            }
            if (!topmost) return;
            var tr = topmost.getBoundingClientRect();
            var needBottom = window.innerHeight - tr.top + 8;
            var curBottom = parseFloat(btn.style.bottom || '12');
            if (needBottom <= curBottom) return;
            btn.style.bottom = needBottom + 'px';
        }
    }
    /* Apply a sleigh on/off change without touching storage - the
       button click writes first (xmSleighSet), and a storage event
       from another tab applies here (xmSleighOnStorage). Splitting
       the write from the apply is what keeps the tabs from
       ping-ponging the setting back and forth. */
    function xmSleighApply(off) {
        nightOff = off;
        xmSleighTogglePaint();
        if (off) {
            xmClearNightNow();
        } else {
            // Fire one sleigh right away so the sky visibly resumes,
            // then the normal 4-8 minute schedule takes over.
            ensureNight();
            xmRunSleigh();
            scheduleNight();
        }
        xmSleighFloatAbove();
    }
    function xmSleighSet(off) {
        try { window.localStorage.setItem('xmSleighOff', off ? '1' : '0'); } catch (e) {}
        xmSleighApply(off);
    }
    function xmSleighOnStorage(e) {
        // Another Paragon tab flipped the toggle: apply its setting
        // here too, so every open tab follows without a reload. The
        // event never fires in the tab that made the change, and this
        // handler never writes, so it cannot loop.
        if (!e || e.key !== 'xmSleighOff') return;
        var off = e.newValue === '1';
        if (off === nightOff) return;
        xmSleighApply(off);
    }
    function createSleighToggle() {
        if (window.top !== window || nightReduced) return;
        // Never two buttons: if one is already in the page, adopt it
        // instead of making a second one, and drop any extras. That
        // covers a heal after an SPA navigation and another installed
        // copy of the theme sharing the page. An adopted button is
        // never re-wired - whoever made it already wired its click
        // handler, so adding another one would double-toggle.
        var dups = document.querySelectorAll('#xm-sleigh-toggle');
        if (dups.length > 0) {
            sleighToggleBtn = dups[0];
            for (var d = 1; d < dups.length; d++) {
                if (dups[d].parentNode) dups[d].parentNode.removeChild(dups[d]);
            }
            xmSleighTogglePaint();
            xmSleighFloatAbove();
            return;
        }
        if (sleighToggleBtn && sleighToggleBtn.isConnected) return;
        if (!document.body) return;
        var btn = document.createElement('button');
        btn.id = 'xm-sleigh-toggle';
        btn.type = 'button';
        btn.title = 'Turn the flying sleigh on or off';
        btn.style.cssText = 'position: fixed; left: 12px; bottom: 12px; z-index: 2147483647; padding: 6px 12px; font-size: 12px; font-family: inherit; line-height: 1.2; color: #d4a017; background: #0d1626; border: 1px solid #8fb8e8; border-radius: 6px; cursor: pointer;';
        btn.dataset.xmSleighWired = '1';
        btn.addEventListener('click', function () { xmSleighSet(!nightOff); });
        document.body.appendChild(btn);
        sleighToggleBtn = btn;
        xmSleighTogglePaint();
        xmSleighFloatAbove();
        // Paragon panels load late - re-check once they have settled.
        setTimeout(xmSleighFloatAbove, 2000);
        setTimeout(xmSleighFloatAbove, 5000);
        if (!sleighToggleResizeDone) {
            sleighToggleResizeDone = true;
            window.addEventListener('resize', xmSleighFloatAbove);
        }
    }

    function fixAll() {
        // Heartbeat self-heal (v1.5): if an SPA navigation, a Paragon
        // re-render or a transient failure killed the night container,
        // bring it back within 30 seconds. A lost timer is spotted by
        // its due time, not by the bare id (an id stays truthy after its
        // timeout is cleared): once the next sleigh is 60s overdue, the
        // timer is gone and the heartbeat reschedules. Top frame only,
        // never under reduced motion (scheduled sleighs stay off - the
        // container is created on demand by xmSleighTest only), and
        // never before the night has started (nightNextAt is 0 until then).
        if (window.top === window && !nightReduced && !nightOff) {
            ensureNight();
            if (nightNextAt > 0 && (!nightTimer || Date.now() > nightNextAt + 60000)) scheduleNight();
        }
        // The sleigh toggle heals like the night container: an SPA
        // navigation replacing the body detaches it, so bring it back.
        if (window.top !== window && !nightReduced) createSleighToggle();
        styleComposerExtras();
        styleLobbyChrome();
        styleDimText();
        styleRelayBars();
        styleHeaderIcons();
        injectComposerShadowCss();
        if (document.body) fixSubtree(document.body);
        var frames = document.querySelectorAll('iframe');
        for (var i = 0; i < frames.length; i++) fixFrame(frames[i]);
        checkWidgetFrames();
    }

    function start() {
        fixAll();
        // v1.0: Christmas night - top frame only (startNight guards itself).
        startNight();
        // v1.0: sleigh toggle button - top frame only (the creator guards itself).
        createSleighToggle();
        // Follow the toggle across tabs - top frame only.
        if (window.top === window) window.addEventListener('storage', xmSleighOnStorage);
        // v1.0: night canvas - 680 stars, aurora.
        ensureNightCanvas();
        // v1.2: moon canvas - behind the page.
        ensureMoonCanvas();
        /* Diagnostic trigger: window.xmSleighTest() in the console summons
           one sleigh immediately, so a sleigh rendering can be proven
           on demand without waiting for the next scheduled event. */
        window.xmSleighTest = function () {
            if (window.top !== window) return;
            xmRunSleigh();
        };
        if (document.body && window.MutationObserver) {
            watchRoot(document.body);
        }
        // Safety net while Paragon finishes loading the page, then stop.
        // Runs two minutes (v2.7, was one): some panels (follow-ups,
        // sidebar, queue lists, the Lobby table) load late, and the
        // v2.7 re-check in fixSubtree only helps if a pass runs after
        // the due class / peach background appears.
        var ticks = 0;
        var timer = setInterval(function () {
            fixAll();
            if (++ticks >= 40) {
                clearInterval(timer);
                // v3.3: slow heartbeat after the fast safety net - the
                // search durations tick forever, rows can load late, and
                // a page kept open all day outlives the 2-minute net.
                // One fixAll every 30s is cheap (checked nodes skip).
                setInterval(fixAll, 30000);
            }
        }, 3000);
        // Panels that load when the tab is shown again.
        document.addEventListener('visibilitychange', function () {
            if (!document.hidden) fixAll();
        });
        // Inside a widget frame, tell the top page this frame is themed
        // from within, so the invert fallback stays off.
        if (window.parent !== window) {
            try { window.parent.postMessage({ xmThemed: true }, '*'); } catch (e) {}
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
