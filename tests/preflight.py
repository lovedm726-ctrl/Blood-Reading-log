#!/usr/bin/env python3
"""Offline preflight checks for Blood Reading Log. Does not contact Supabase or Paystack."""
from pathlib import Path
import re, shutil, subprocess, sys

ROOT = Path(__file__).resolve().parents[1]
errors, notes = [], []
required = [
    'index.html','landing.html','privacy.html','terms.html','manifest.webmanifest',
    'service-worker.js','supabase-config.js','billing-config.js',
    'supabase-schema.sql','billing-schema.sql','policy-consent-schema.sql',
    'admin-schema.sql','supabase/config.toml',
    'supabase/functions/delete-account/index.ts',
]
for name in required:
    if not (ROOT/name).is_file(): errors.append(f'Missing required file: {name}')

# Check all local files referenced by HTML and service-worker shell lists.
for html in ROOT.glob('*.html'):
    source = html.read_text(encoding='utf-8')
    for attr in ('src','href'):
        for target in re.findall(rf'{attr}=["\']([^"\']+)["\']', source, re.I):
            if target.startswith(('http:','https:','mailto:','#','javascript:','data:')): continue
            target = target.split('#',1)[0].split('?',1)[0]
            if not target: continue
            if not (html.parent/target).exists(): errors.append(f'{html.name} references missing local file: {target}')

sw = (ROOT/'service-worker.js').read_text(encoding='utf-8') if (ROOT/'service-worker.js').exists() else ''
for path in re.findall(r'["\'](\./[^"\']+)["\']', sw):
    if not (ROOT/path[2:]).exists(): errors.append(f'Service worker precache item missing: {path}')

# Parse inline browser JavaScript with Node when available.
node = shutil.which('node')
if not node:
    notes.append('Node.js not found; inline JavaScript syntax checks skipped.')
else:
    for html in ROOT.glob('*.html'):
        source = html.read_text(encoding='utf-8')
        blocks = re.findall(r'<script\b(?![^>]*\bsrc=)[^>]*>(.*?)</script\s*>', source, re.I|re.S)
        for i, block in enumerate(blocks):
            if not block.strip(): continue
            proc = subprocess.run([node, '--check', '-'], input=block, text=True, capture_output=True)
            if proc.returncode:
                errors.append(f'Inline JavaScript syntax error in {html.name} block {i}: {proc.stderr.strip()}')

# Ensure browser config contains placeholders, not privileged credentials.
for name in ('supabase-config.js','billing-config.js'):
    p = ROOT/name
    if p.exists():
        s = p.read_text(encoding='utf-8')
        if re.search(r'(?:service_role\s*[:=]|sk_live_[A-Za-z0-9]+|sk_test_[A-Za-z0-9]+)', s, re.I):
            errors.append(f'Possible privileged credential found in browser config: {name}')

# Flag policy placeholders that require owner completion.
for name in ('privacy.html','terms.html'):
    p = ROOT/name
    if p.exists():
        s = p.read_text(encoding='utf-8')
        count = len(re.findall(r'\[[A-Z][A-Z0-9 _./-]{2,}\]', s))
        if count: notes.append(f'{name}: {count} bracketed placeholders remain; complete before public launch.')

if errors:
    print('PREFLIGHT: FAIL')
    for e in errors: print(' -', e)
    for n in notes: print('NOTE:', n)
    sys.exit(1)
print('PREFLIGHT: PASS')
print(' - Required project files found')
print(' - Local HTML asset references checked')
print(' - Service-worker precache entries checked')
print(' - Inline JavaScript syntax checked' if node else ' - JavaScript syntax check skipped')
print(' - Browser config checked for obvious privileged keys')
for n in notes: print('NOTE:', n)
print('LIMIT: This is static preflight only; no live auth, database, payment, device, privacy, or security test was run.')
