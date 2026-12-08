#!/usr/bin/env python3
"""Turns the approved Claude Design file (design-source.html) into the live page (docs/index.html).

Copy, layout and inline styles come from the design unchanged. This script only:
  - replaces the design tool's template tags (sc-for / sc-if / {{...}}) with plain HTML + ids,
  - points the plan / demo buttons at the checkout,
  - adds <head> metadata (viewport, noindex, social preview), the Meta Pixel loader and app.js,
  - adds the checkout dialog and a few small-screen rules.
Re-run after editing the design:  python3 tools/build.py
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
src = (ROOT / 'design-source.html').read_text(encoding='utf-8')


def once(s, old, new):
    n = s.count(old)
    if n != 1:
        sys.exit(f'build.py: expected exactly 1 match, found {n}: {old[:90]!r}')
    return s.replace(old, new)


body = src[src.index('<div style="background: #F8F1E8; color: #2E1A24;'):src.index('</x-dc>')]
style = re.search(r'<style>([\s\S]*?)</style>', src).group(1).strip()

# ---- class picker -----------------------------------------------------------------
body = re.sub(r'<button role="tab" aria-selected="\{\{morningOn\}\}" onClick="\{\{pickMorning\}\}" (style="[^"]*)background: \{\{morningBg\}\}; color: \{\{morningFg\}\}',
              r'<button role="tab" id="tabMorning" data-tab="morning" aria-selected="true" \1background: #5B1E3F; color: #F8F1E8', body)
body = re.sub(r'<button role="tab" aria-selected="\{\{eveningOn\}\}" onClick="\{\{pickEvening\}\}" (style="[^"]*)background: \{\{eveningBg\}\}; color: \{\{eveningFg\}\}',
              r'<button role="tab" id="tabEvening" data-tab="evening" aria-selected="false" \1background: transparent; color: #5B1E3F', body)
assert '{{morning' not in body and '{{evening' not in body, 'tab buttons not converted'

m = re.search(r'<sc-for list="\{\{slots\}\}" as="s"[^>]*>\n([\s\S]*?)\n</sc-for>', body)
slot_tpl = m.group(1)
body = body[:m.start()] + '<!--slots: filled by app.js-->' + body[m.end():]
slot_tpl = slot_tpl.replace('onClick="{{s.pick}}" aria-pressed="{{s.selected}}"', 'type="button" data-slot="{{s.id}}" aria-pressed="{{s.selected}}"')
body = once(body, '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px">',
            '<div id="slots" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px">')

# "Your class" bar under the picker and the chip above the plans
body = once(body, '<sc-if value="{{hasPick}}" hint-placeholder-val="{{ false }}">\n<div style="margin-top: 24px;',
            '<div id="pickBar" hidden style="margin-top: 24px;')
body = once(body, 'Your class: <strong style="font-weight: 500; color: #FFFBF6">{{pickLabel}}</strong>',
            'Your class: <strong style="font-weight: 500; color: #FFFBF6" data-pick-label></strong>')
body = re.sub(r'(Now choose your plan[^<]*</a>\n</div>)\n</sc-if>', r'\1', body, count=1)
body = once(body, '<sc-if value="{{hasPick}}" hint-placeholder-val="{{ false }}"><span style="margin-top: 4px;',
            '<span id="pickChip" hidden style="margin-top: 4px;')
body = once(body, 'Your class: {{pickLabel}}</span></sc-if>', 'Your class: <span data-pick-label></span></span>')

# ---- plan + demo buttons → checkout -------------------------------------------------
for label, plan in (('Choose 1 Month', '1-month'), ('Choose 3 Months', '3-month'), ('Choose 6 Months', '6-month'), ('Book a demo class', 'demo')):
    body = re.sub(r'<a class="btn" href="#" (style="[^"]*")>' + re.escape(label) + '</a>',
                  f'<a class="btn" href="#checkout" data-plan="{plan}" \\1>{label}</a>', body, count=1)
    assert f'data-plan="{plan}"' in body, label
assert 'href="#"' not in body, 'a placeholder link is left'

# ---- reviews carousel ---------------------------------------------------------------
body = once(body, '<button onClick="{{prevReview}}"', '<button type="button" id="revPrev"')
body = once(body, '<button onClick="{{nextReview}}"', '<button type="button" id="revNext"')
body = once(body, '<div ref="{{setTrack}}" style="', '<div id="revTrack" class="no-scrollbar" style="')

# ---- call-back form ---------------------------------------------------------------
body = once(body, '<sc-if value="{{cbDone}}" hint-placeholder-val="{{ false }}">\n<div style="text-align: center; padding: 10px 0">',
            '<div id="cbDone" hidden style="text-align: center; padding: 10px 0" role="status">')
body = once(body, 'Thank you, {{cbName}}</p>', 'Thank you, <span id="cbDoneName"></span></p>')
body = once(body, "We'll call you back soon.</p></div>\n</sc-if>\n<sc-if value=\"{{cbOpen}}\" hint-placeholder-val=\"{{ true }}\">\n<form onSubmit=\"{{submitCb}}\"",
            "We'll call you back soon.</p></div>\n<form id=\"cbForm\" novalidate")
body = once(body, 'required value="{{cbName}}" onChange="{{setCbName}}"', 'required maxlength="100" id="cbName"')
body = once(body, 'required value="{{cbPhone}}" onChange="{{setCbPhone}}"', 'required maxlength="16" id="cbPhone" placeholder="10-digit mobile"')
body = once(body, '<sc-if value="{{cbError}}" hint-placeholder-val="{{ false }}"><p style="margin: 0; color: #B42318; font-size: 14px">',
            '<input type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="hp">\n<p id="cbError" hidden role="alert" style="margin: 0; color: #B42318; font-size: 14px">')
body = once(body, 'Please enter your name and a 10-digit phone number.</p></sc-if>', 'Please enter your name and a 10-digit phone number.</p>')
body = once(body, 'min-height: 50px">Request a call back</button>\n</form>\n</sc-if>', 'min-height: 50px" id="cbSubmit">Request a call back</button>\n</form>')

# ---- images: hooks for small screens, lazy loading below the fold ---------------------
body = once(body, '<img src="assets/hero-tree-pose.jpg"', '<img class="hero-img" fetchpriority="high" width="1000" height="1500" src="assets/hero-tree-pose.jpg"')
body = once(body, '<img src="assets/dancer-pose.jpg"', '<img class="tall-img" loading="lazy" src="assets/dancer-pose.jpg"')
body = once(body, '<img src="assets/bow-pose.jpg"', '<img class="mid-img" loading="lazy" src="assets/bow-pose.jpg"')
for img in ('boldfit-mat', 'camel-pose', 'meditation'):
    body = once(body, f'<img src="assets/{img}.jpg"', f'<img loading="lazy" src="assets/{img}.jpg"')
# WhatsApp links are tagged so app.js can count them as "Contact"
body = body.replace('href="https://wa.me/917893751525"', 'href="https://wa.me/917893751525" data-contact')
# sticky bar
body = once(body, '<div style="position: sticky; bottom: 0;', '<div class="sticky-bar" style="position: sticky; bottom: 0;')

left = re.findall(r'\{\{[^}]*\}\}|<sc-|</sc-', body)
leftover = [x for x in left if '{{s.' not in x]
if leftover:
    sys.exit('build.py: template tags left: ' + ', '.join(sorted(set(leftover))))

slot_js = slot_tpl.replace('`', '\\`')

checkout = (ROOT / 'tools' / 'checkout.html').read_text(encoding='utf-8')

page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Year-End Reset Offer | Yog Sakshi Studio</title>
<meta name="description" content="Live, interactive online yoga classes with Yog Sakshi Studio. Year-End Reset Offer: plans from ₹1,499, free Boldfit yoga mat with 3 and 6 month plans.">
<meta name="robots" content="noindex, nofollow">
<meta name="theme-color" content="#3E1530">
<meta property="og:title" content="Year-End Reset Offer | Yog Sakshi Studio">
<meta property="og:description" content="Live, interactive yoga classes. Plans from ₹1,499 · Limited time.">
<meta property="og:image" content="https://offer.yogsakshi.com/assets/hero-tree-pose.jpg">
<meta property="og:type" content="website">
<link rel="icon" href="assets/apple-touch-icon.png" type="image/png">
<link rel="apple-touch-icon" href="assets/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Jost:wght@300;400;500&display=swap" rel="stylesheet">
<style>
{style}
*{{-webkit-tap-highlight-color:transparent}}
[hidden]{{display:none!important}}
.no-scrollbar::-webkit-scrollbar{{display:none}}
.hp{{position:absolute;left:-9999px;width:1px;height:1px;opacity:0}}
:focus-visible{{outline:2px solid #5B1E3F;outline-offset:3px}}
@media (max-width:640px){{
  .hero-img{{height:460px!important}}
  .tall-img{{height:440px!important}}
  .mid-img{{height:320px!important}}
}}
@media (prefers-reduced-motion:reduce){{html{{scroll-behavior:auto}}.btn{{transition:none}}}}
</style>
<script src="config.js"></script>
<script src="track.js"></script>
</head>
<body>
{body}
{checkout}
<template id="slotTpl">
{slot_tpl}
</template>
<script src="app.js" defer></script>
</body>
</html>
'''
(ROOT / 'docs' / 'index.html').write_text(page, encoding='utf-8')
print('docs/index.html written,', len(page), 'bytes')
