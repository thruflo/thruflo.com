import json,re,sys,collections
rows=json.load(open(sys.argv[1]))[1:]
rules=[
 ('tumblr: /post/<id>/<slug>/amp', r'^/post/\d+/[^/]+/amp$'),
 ('tumblr: /post/<id>/<slug>/) (malformed)', r'^/post/\d+/[^/]+/\)$'),
 ('tumblr: /post/<id>/<slug>', r'^/post/\d+/[^/]+$'),
 ('tumblr: /post/<id>', r'^/post/\d+$'),
 ('tumblr: /post/:id/:summary (route artefact)', r'^/post/:'),
 ('tumblr: /tagged/<tag>', r'^/tagged/'),
 ('tumblr: /archive/<yyyy>/<m>', r'^/archive/\d+/\d+$'),
 ('tumblr: /archive', r'^/archive$'),
 ('tumblr: /page/N', r'^/page/\d+$'),
 ('tumblr: /mobile*', r'^/mobile'),
 ('tumblr: /rss', r'^/rss$'),
 ('tumblr: custom pages /about /recommendations', r'^/(about|recommendations)$'),
 ('tumblr: /contributor/<id>', r'^/contributor/'),
 ('tumblr: built-ins (/random,/day,/analytics.html,/follow.html,/privacy,/sticky-ad, /1)', r'^/(random|day|analytics\.html|follow\.html|privacy/|sticky-ad|1$)'),
 ('tumblr: sitemaps', r'^/sitemap'),
 ('tumblr: assets (/fonts,/assets)', r'^/(fonts|assets)/'),
 ('crawler probes (/.well-known, ads.txt, feed guesses)', r'^/(\.well-known|ads\.txt|app-ads\.txt|atom\.xml|feed|feeds/|index\.xml)'),
 ('robots.txt', r'^/robots\.txt'),
 ('2005-06 era: /2005/*, root, thruflo.ico', r'^/(2005/|thruflo\.ico)'),
 ('2009 Jekyll era (www): /YYYY/MM/DD/slug.html', r'^/\d{4}/\d\d/\d\d/.*\.html\.?$'),
 ('2009 Jekyll era (www): /about.html /archives.html /its-about-actualisation.html', r'^/(about\.html|archives\.html|its-about-actualisation\.html)$'),
 ('2009 Jekyll era (www): /css /images /temp', r'^/(css|images|temp)/'),
 ('2010-11 Squarespace: /legacy/*', r'^/legacy'),
 ('2010-11 Squarespace: /wrong-problems/*', r'^/wrong-problems'),
 ('2010-11 Squarespace: /london/', r'^/london'),
 ('2010-11 Squarespace: /about-me', r'^/about-me$'),
 ('2010-11 Squarespace: /storage /universal /display /process /favicon', r'^/(storage|universal|display|process|favicon)'),
 ('misc', r'.'),
]
b=collections.defaultdict(list)
for o,ts,sc,mt in rows:
    m=re.match(r'https?://((?:www\.)?thruflo\.com)(?::80)?(/[^#]*)?',o)
    p=(m.group(2) or '/') if m else o
    path=p.split('?')[0]
    if path=='/': k='root /'+(' (?og=1)' if '?' in p else '')
    else: k=next(n for n,r in rules if re.search(r,path))
    b[k].append((ts[:8],sc,p,m.group(1) if m else ''))
for k,v in b.items():
    yrs=sorted(x[0][:4] for x in v)
    st=collections.Counter(x[1] for x in v)
    print(f'### {k} | n={len(v)} | years {yrs[0]}-{yrs[-1]} | status {dict(st)}')
    for x in v: print('   ',x[0],x[1],x[3],x[2])
