#!/bin/bash
set -e
cd "$(dirname "$0")"
npx esbuild entry.jsx --bundle --minify --format=iife --alias:grok/canvas=./grok-canvas.jsx --define:process.env.NODE_ENV='"production"' --jsx=automatic --outfile=bundle.js --log-level=warning
mkdir -p deploy/ca-japan-activity-dashboard
{
cat <<'H'
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>CA Japan Activity</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#FAFAFB;color:#14181F;font:15px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI","Hiragino Sans","Noto Sans JP",Roboto,sans-serif}
.stack>*+*{margin-top:16px}.sec{background:#fff;border:1px solid #DCE0E6;border-radius:16px;padding:20px}.subsec{border-top:1px solid #ECEEF2;padding-top:16px}
.grid{display:grid;gap:16px}.grid>.cell>.sec{height:auto}.cell,.sec,.subsec,.stack>*{min-width:0}@media(max-width:760px){.grid{grid-template-columns:minmax(0,1fr)!important}.grid.mets{grid-template-columns:repeat(2,minmax(0,1fr))!important}}
.tbl{border-collapse:collapse;width:auto;min-width:50%;font-variant-numeric:tabular-nums}.tbl th{font-size:12px;color:#7A8394;font-weight:500;padding:6px 10px;border-bottom:1px solid #DCE0E6}.tbl td{padding:7px 10px;border-bottom:1px solid #ECEEF2}
.seg{display:inline-flex;flex-wrap:wrap;background:#F3F4F7;border-radius:10px;padding:3px;gap:2px}.seg button{border:0;background:transparent;padding:6px 12px;border-radius:8px;font:inherit;font-size:14px;color:#4A5363;cursor:pointer}.seg button.on{background:#fff;color:#14181F;font-weight:600;box-shadow:0 1px 2px rgba(0,0,0,.08)}
.sel{font:inherit;font-size:14px;padding:7px 10px;border:1px solid #DCE0E6;border-radius:8px;background:#fff;width:100%}
.btn{font:inherit;font-size:14px;padding:7px 14px;border:1px solid #DCE0E6;border-radius:8px;background:#fff;cursor:pointer}.btn.primary{background:#0B2545;color:#fff;border-color:#0B2545}
.props{display:grid;grid-template-columns:max-content 1fr;gap:6px 16px;margin:0}.props dt{color:#7A8394;font-size:13px}.props dd{margin:0;word-break:break-word}
.toc{display:flex;flex-wrap:wrap;gap:8px 16px;font-size:14px}.toc a{color:#0B5CAD;text-decoration:none}
.lcard{display:block;border:1px solid #DCE0E6;border-radius:12px;padding:12px 14px;text-decoration:none;background:#fff}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}img,svg{max-width:100%}
.tblwrap{overflow-x:auto;-webkit-overflow-scrolling:touch;max-width:100%}
@media(max-width:640px){
body{font-size:15px}.pg{padding:16px 12px 48px!important}.pg>h1{font-size:23px!important;line-height:1.25}.pg>p{font-size:15px!important;margin-bottom:16px!important}
.stack>*+*{margin-top:12px}.sec{padding:14px 12px;border-radius:12px}.sec>h2{font-size:18px!important}.subsec>h3{font-size:16px!important}
.tbl{font-size:13px;min-width:100%}.tbl th,.tbl td{padding:6px 8px;white-space:nowrap}
.filters{gap:10px!important}.filters>*{flex:1 1 100%;min-width:0!important}.filters .seg{display:flex;width:100%}.filters .seg button{flex:1 1 auto}.filters .btn{width:100%}
.seg button{min-height:36px;padding:7px 10px}.sel{font-size:16px;min-height:42px}.btn{min-height:40px}
.toc{gap:6px 8px}.toc a{display:inline-block;padding:6px 10px;border:1px solid #DCE0E6;border-radius:999px;background:#fff;font-size:13px}
.tile>div:nth-child(2){font-size:24px!important}
.hm{grid-template-columns:76px repeat(var(--hmcols),minmax(66px,1fr))!important;min-width:calc(76px + var(--hmcols) * 70px)!important}.hmn{position:sticky;left:0;z-index:2;background:#fff;font-size:14px}
.props{grid-template-columns:1fr;gap:2px 0}.props dd{margin-bottom:8px}
}
</style></head><body><div id="root"></div><script>
H
sed 's#</script#<\\/script#g' bundle.js
echo '</script></body></html>'
} > deploy/ca-japan-activity-dashboard/index.html
ls -la deploy/ca-japan-activity-dashboard/index.html
