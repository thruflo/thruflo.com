import json,re,sys,collections
api={}
for f in ['read-0-50.xml','read-50-100.xml']:
    t=open('/Users/thruflo/Development/thruflo/thruflo.com/legacy/tumblr-api/'+f).read()
    for m in re.finditer(r'<post id="(\d+)"[^>]*?\sslug="([^"]*)"',t):
        api[m.group(1)]=m.group(2)
    for m in re.finditer(r'<post id="(\d+)"',t):
        api.setdefault(m.group(1),None)
print('api posts',len(api))
json.dump(api,open(sys.argv[2],'w'),indent=1)
d=json.load(open(sys.argv[1]))[1:]
seen=collections.defaultdict(set)
for o,ts,sc,mt in d:
    m=re.match(r'https?://(?:www\.)?thruflo\.com(?::80)?(/[^?#]*)?',o)
    if not m: continue
    p=m.group(1) or '/'
    pm=re.match(r'/post/(\d+)(?:/([^/]*))?(/.*)?$',p)
    if pm:
        pid,slug,rest=pm.groups()
        tag='IN_API' if pid in api else 'NOT_IN_API'
        exp=api.get(pid)
        kind='noslug' if not slug else ('amp' if rest=='/amp' else ('other-suffix' if rest else ('canonical' if slug==exp else 'old/wrong-slug')))
        print(tag,kind,pid,slug,rest,'| api slug:',exp,'|',ts,sc)
        seen[pid].add(kind)
print('post ids seen in wayback',len([k for k in seen if k.isdigit()]))
print('api ids never captured with slug:',[ (k,v) for k,v in api.items() if k not in seen or 'canonical' not in seen[k]])
