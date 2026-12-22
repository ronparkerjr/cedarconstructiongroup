"""Run once, from this folder, when the site moves to cedarconstructiongroup.com: python launch.py

Lets search engines and AI assistants index the site, and points the sharing image at the final domain.
"""
import glob
import re

for path in glob.glob('*.html'):
    with open(path, encoding='utf8') as f:
        page = f.read()
    page = page.replace('https://ronparkerjr.github.io/cedarconstructiongroup/', 'https://cedarconstructiongroup.com/')
    if path != '404.html':
        page = re.sub(r'<!-- Preview build:.*?-->\n<meta name="robots"[^>]*>\n', '', page)
    with open(path, 'w', encoding='utf8', newline='\n') as f:
        f.write(page)
    print('ready:', path)
