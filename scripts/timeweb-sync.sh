#!/bin/bash
set -euo pipefail
dest="${SITE_DEST:-$HOME/public_html}"
mode="${1:---check}"
case "$mode" in --check|--publish) ;; *) echo "Use --check or --publish" >&2; exit 2;; esac
base=https://schitaipro.ru/
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
if [ -n "${SITE_SOURCE:-}" ]; then
    src="$SITE_SOURCE"
else
    curl -fsSL --retry 3 https://github.com/SchitaiPro/Schitaipro/archive/refs/heads/main.tar.gz -o "$stage/site.tar.gz"
    tar -xzf "$stage/site.tar.gz" -C "$stage"
    src="$stage/Schitaipro-main"
fi
test -s "$src/index.html"
test -s "$src/sitemap.xml"
mkdir "$stage/publish"
find "$src" -maxdepth 1 -type f \( -name '*.html' -o -name '*.js' -o -name '*.css' -o -name '*.xml' \) ! -name 'privacy-draft.html' -exec cp {} "$stage/publish/" \;
python3 - "$stage/publish" <<'PY'
import pathlib,sys,re
from html.parser import HTMLParser
from urllib.parse import urljoin,urlsplit,unquote
p=pathlib.Path(sys.argv[1])
for f in p.iterdir():
    if f.suffix in ('.html','.xml'):
        s=f.read_text(encoding='utf-8').replace('https://schitaipro.github.io/Schitaipro/','https://schitaipro.ru/')
        f.write_text(s,encoding='utf-8')
# Advertising is opt-in at deployment; never enable on the test host.
import os
if os.environ.get('ENABLE_RSYA') == '1':
    for page in p.glob('*.html'):
        if not re.fullmatch(r'(calculator-\d+|guide-[a-z-]+|estimate-[a-z-]+|[a-z-]+-budget)\.html',page.name) or page.name=='repair-budget.html':
            continue
        html=page.read_text(encoding='utf-8')
        script='<script defer src="rsya.js"></script>'
        if '</head>' in html:
            html=html.replace('</head>',script+'</head>',1)
        elif '<main' in html:
            html=html.replace('<main',script+'<main',1)
        else:
            raise SystemExit('Missing insertion point: '+page.name)
        page.write_text(html,encoding='utf-8')
for url in re.findall(r'<loc>(.*?)</loc>',(p/'sitemap.xml').read_text()):
    assert url.startswith('https://schitaipro.ru/'),url
    assert (p/(url[len('https://schitaipro.ru/'):] or 'index.html')).is_file(),url
class Links(HTMLParser):
    def handle_starttag(self,tag,attrs):
        for k,v in attrs:
            if k not in ('href','src') or not v or v.startswith('#'):
                continue
            u=urlsplit(urljoin('https://schitaipro.ru/'+self.page.name,v))
            if u.scheme not in ('http','https') or u.netloc!='schitaipro.ru':
                continue
            target=p/(unquote(u.path).lstrip('/') or 'index.html')
            if target.is_dir():
                target=target/'index.html'
            if not target.is_file():
                errors.append(self.page.name+': '+v)
errors=[]
for page in p.glob('*.html'):
    parser=Links()
    parser.page=page
    parser.feed(page.read_text(encoding='utf-8'))
if errors:
    raise SystemExit('Broken internal links:\n'+'\n'.join(errors))
print('Internal links validated')
PY
printf 'User-agent: *\nAllow: /\nSitemap: %ssitemap.xml\n' "$base" > "$stage/publish/robots.txt"
if [ "$mode" = --check ]; then
    printf 'Staging validated: %s files\n' "$(find "$stage/publish" -type f | wc -l)"
    exit 0
fi
test -d "$dest"
command -v flock >/dev/null || { echo "flock is required for safe publishing" >&2; exit 1; }
exec 9>"$HOME/.schitaipro-deploy.lock"
flock -n 9 || { echo "Another deployment is running" >&2; exit 1; }
curl -fsS --max-time 20 "$base" -o "$stage/live.html"
grep -q "СчитайПро" "$stage/live.html" || { echo "Domain does not serve SchitaiPro yet" >&2; exit 1; }
backup=$(mktemp -d "$HOME/schitaipro-backup.XXXXXXXX")
# Back up only files that this deployment can replace.
for file in "$stage/publish/"*; do
    name=${file##*/}
    if [ -e "$dest/$name" ]; then
        cp -a "$dest/$name" "$backup/"
    fi
done
printf 'Backup: %s\n' "$backup"
rollback(){
    echo "Deployment failed; restoring previous files" >&2
    for file in "$stage/publish/"*; do
        name=${file##*/}
        if [ -e "$backup/$name" ]; then
            cp -a "$backup/$name" "$dest/$name" || return 1
        else
            rm -f -- "$dest/$name" || return 1
        fi
    done
}
if ! cp -a "$stage/publish/." "$dest/" || ! curl -fsS --max-time 20 "${base}?deployment=$(date +%s)" -o "$stage/after.html" || ! grep -q "СчитайПро" "$stage/after.html" || ! curl -fsS --max-time 20 "${base}sitemap.xml" -o "$stage/after.xml" || ! grep -q 'https://schitaipro.ru/' "$stage/after.xml"; then
    rollback || { echo "Rollback failed; restore manually from $backup" >&2; exit 2; }
    exit 1
fi
printf 'Deployment complete: %s files\n' "$(find "$stage/publish" -type f | wc -l)"
