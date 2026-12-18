"""Copy original assets and mechanically extract system bar glyphs."""
import json, pathlib, re, hashlib
APP=pathlib.Path(__file__).resolve().parents[1]
REPO=APP.parents[2]
entries=[]
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def write(source,target,data=None,origin=None):
    source=REPO/source; dest=APP/target; dest.parent.mkdir(parents=True,exist_ok=True)
    dest.write_bytes(source.read_bytes() if data is None else data.encode())
    e=dict(kind='copy' if origin is None else 'extracted-svg',source=str(source.relative_to(REPO)),target=target,sha256=sha(dest))
    if origin: e.update(source_sha256=sha(source),origin=origin)
    entries.append(e)
for name in 'add status-done-outline persone persone-add-outline send close chevron-left block chevron-down done-all delete-outline search phone-outline'.split():
    write('src/assets/icons/'+name+'.svg','assets/svg/'+name+'.svg')
for weight in ['Regular','Medium','SemiBold']:
    name='KasperskySansText-'+weight+'.woff2'; write('src/assets/fonts/'+name,'assets/fonts/'+name)
write('src/assets/app_icons/sms.png','assets/app_icons/sms.png')
nav='src/system/NavBar.tsx'
for name,func in [('nav-back','BackGlyph'),('nav-home','HomeGlyph'),('nav-overview','OverviewGlyph')]:
    t=(REPO/nav).read_text(); frag=re.search(r'function '+func+r'\(\).*?(<svg.*?</svg>)',t,re.S).group(1)
    frag=frag.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ',1).replace('fillRule=','fill-rule=').replace(' aria-hidden="true"','')
    write(nav,'assets/svg/'+name+'.svg',frag+'\n',func)
status='src/system/StatusBar.tsx'
t=(REPO/status).read_text()
def path(name): return re.search(r'const '+name+r"\s*=\s*'([^']+)'",t).group(1)
for name,viewbox,parts in [('status-network','276 12 16 16',['NETWORK_PATH']),('status-wifi','298 12 16 16',['WIFI_ARC_SMALL','WIFI_ARC_LARGE']),('status-battery','320 13 26 14',['BATTERY_PATH'])]:
    body=''.join('<path d="'+path(x)+'" fill="currentColor" fill-rule="evenodd" />' for x in parts)
    if name=='status-wifi': body='<circle cx="305.5" cy="23.375" r="1.5" fill="currentColor" />'+body
    write(status,'assets/svg/'+name+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+viewbox+'">'+body+'</svg>\n','StatusBarView: '+name)
(APP/'assets-manifest.json').write_text(json.dumps(dict(version=1,assets=entries),ensure_ascii=False,indent=2)+'\n')
print(len(entries),'assets')
