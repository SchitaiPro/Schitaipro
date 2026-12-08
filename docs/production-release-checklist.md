# Production release checklist

Target: https://schitaipro.ru/ (Timeweb). Do not overwrite production until access and backup are confirmed.

1. Restore SSH/SFTP or file manager access; support ticket 13270967. Verify read-only access first. Never store passwords or private keys in GitHub.
2. Record current production file inventory and create a dated backup outside the public document root. Verify backup can be read. Preserve hosting configuration and verification files.
3. Stage the tested GitHub revision in a separate directory. Verify all 78 sitemap entries use https://schitaipro.ru/, robots.txt references the new sitemap, and HTML canonical URLs match their public paths. Run calculator and browser checks before switching.
4. Publish only intended static files, retaining server configuration and unrelated files. If a check fails, restore the backup and verify the previous homepage.
5. Verify production HTTPS, HTTP redirect, robots.txt, sitemap.xml, all 78 listed URLs, canonical tags, calculator inputs, mobile layout, and estimate export. Record actual results and revision; do not infer deployment from GitHub checks alone.
6. Check consent refusal and acceptance, analytics goal calculator_used, and actual receipt in the Metrika dashboard. Verify operator details and approve privacy policy before promotion. Submit sitemap in webmaster tools after production verification.
7. Publish approved organic traffic materials; no paid promotion or unverified partner links. Record actual visitors and confirmed partner conversions separately.

Acceptance: no critical failures, backup verified, production revision and live checks recorded. No revenue claims without partner payout or conversion evidence.
