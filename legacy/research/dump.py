import xml.etree.ElementTree as ET, os
D='/Users/thruflo/Development/thruflo/thruflo.com/legacy/tumblr-api/'
O='legacy/research/dump/'
os.makedirs(O,exist_ok=True)
for f in ['read-0-50.xml','read-50-100.xml']:
    for p in ET.parse(D+f).getroot().find('posts').findall('post'):
        with open(O+p.get('id')+'.txt','w') as fh:
            fh.write(f"# {p.get('id')} {p.get('type')} {p.get('format')} {p.get('date-gmt')} {p.get('slug')}\n")
            for k,v in p.attrib.items():
                if 'avatar' not in k and k not in ('id','type','format','date-gmt','slug'): fh.write(f"@{k}={v}\n")
            for c in p:
                if c.tag=='tumblelog': continue
                fh.write(f"\n=== <{c.tag} {c.attrib}>\n")
                if len(c):
                    for cc in c: fh.write(f"  <{cc.tag} {cc.attrib}> {cc.text}\n")
                else: fh.write((c.text or '')+"\n")
