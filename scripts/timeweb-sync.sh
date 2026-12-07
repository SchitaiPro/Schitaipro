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
if [ "$mode" = --check ]; then
    printf 'Staging validated: %s files\n' "$(find "$stage/publish" -type f | wc -l)"
    exit 0
fi
test -d "$dest"
curl -fsS --max-time 20 "$base" -o "$stage/live.html"
grep -q "СчитайПро" "$stage/live.html" || { echo "Domain does not serve SchitaiPro yet" >&2; exit 1; }
backup=$(mktemp -d "$HOME/schitaipro-backup.XXXXXXXX")
cp -a "$dest/." "$backup/"
printf 'Backup: %s\n' "$backup"
cp -a "$stage/publish/." "$dest/"
printf 'Deployment complete: %s files\n' "$(find "$stage/publish" -type f | wc -l)"
