#!/bin/bash
set -euo pipefail
dest="$HOME/public_html"
base=https://schitaipro.ru/
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
curl -fsSL --retry 3 https://github.com/SchitaiPro/Schitaipro/archive/refs/heads/main.tar.gz -o "$stage/site.tar.gz"
tar -xzf "$stage/site.tar.gz" -C "$stage"
src="$stage/Schitaipro-main"
test -s "$src/index.html"
test -s "$src/sitemap.xml"
mkdir "$stage/publish"
find "$src" -maxdepth 1 -type f \( -name '*.html' -o -name '*.js' -o -name '*.css' -o -name '*.xml' \) ! -name 'privacy-draft.html' -exec cp {} "$stage/publish/" \;
python3 - "$stage/publish" <<'PY'
import pathlib,sys,re
p=pathlib.Path(sys.argv[1])
for f in p.iterdir():
    if f.suffix in ('.html','.xml'):
        s=f.read_text(encoding='utf-8').replace('https://schitaipro.github.io/Schitaipro/','https://schitaipro.ru/')
        f.write_text(s,encoding='utf-8')
for url in re.findall(r'<loc>(.*?)</loc>',(p/'sitemap.xml').read_text()):
    assert url.startswith('https://schitaipro.ru/'),url
    assert (p/(url[len('https://schitaipro.ru/'):] or 'index.html')).is_file(),url
PY
printf 'User-agent: *\nAllow: /\nSitemap: %ssitemap.xml\n' "$base" > "$stage/publish/robots.txt"
test -d "$dest"
cp -a "$stage/publish/." "$dest/"
printf 'Deployment complete: %s files\n' "$(find "$stage/publish" -type f | wc -l)"
