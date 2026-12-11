import xml.etree.ElementTree as ET, json, re, html
from html.parser import HTMLParser
from urllib.parse import urlparse
D='/Users/thruflo/Development/thruflo/thruflo.com/legacy/tumblr-api/'
S='legacy/research/'
INTERNAL_HOSTS={'thruflo.com','www.thruflo.com','thruflo.tumblr.com','cl.o.se','www.cl.o.se'}
HTML_FIELDS=['regular-body','link-description','quote-text','quote-source','video-caption','video-source','conversation-text']
VOID={'img','br','hr','param','embed','input','meta','link','source'}

class P(HTMLParser):
    def __init__(s):
        super().__init__(convert_charrefs=True)
        s.text=[]; s.links=[]; s.media=[]; s.tags={}; s.stack=[]; s.problems=[]; s.comments=[]; s.styles=[]; s.ids=[]
    def handle_starttag(s,t,a):
        a=dict(a); s.tags[t]=s.tags.get(t,0)+1
        if 'style' in a: s.styles.append(f"<{t} style={a['style']}>")
        if 'id' in a: s.ids.append(a['id'])
        if t=='a' and a.get('href'): s.links.append(a['href'])
        if t=='a' and 'a' in s.stack: s.problems.append('nested <a>')
        if t=='figure' and 'figure' in s.stack: s.problems.append('nested <figure>')
        if t in('figure','div','pre','blockquote','ul','ol','table','h1','h2','h3','h4','iframe','object') and s.stack and s.stack[-1]=='p': s.problems.append(f'block <{t}> inside <p>')
        for k in('src','data-orig-src','data'):
            if a.get(k): s.media.append((t,k,a[k]))
        if t=='param' and a.get('name')=='movie': s.media.append((t,'param-movie',a.get('value')))
        if t not in VOID: s.stack.append(t)
    def handle_startendtag(s,t,a):
        s.handle_starttag(t,a)
        if t not in VOID and s.stack and s.stack[-1]==t: s.stack.pop()
    def handle_endtag(s,t):
        if t in VOID: return
        if t in s.stack:
            while s.stack:
                x=s.stack.pop()
                if x==t: break
                if x!='p': s.problems.append(f'unclosed <{x}> before </{t}>')
        else: s.problems.append(f'stray </{t}>')
    def handle_data(s,d): s.text.append(d)
    def handle_comment(s,c): s.comments.append(c.strip())

def derive(h):
    t=html.unescape(plain(h))
    t=re.split(r'(?<=[.!?:])\s',t)[0].rstrip(' .:;,')
    if len(t)>80: t=t[:t.rfind(' ',0,79)].rstrip(' ,;:')+'…'
    return t
def txt(e): return (e.text or '') if e is not None else ''
def wc(s): return len(re.findall(r"[\w’'-]+",s))
def plain(h):
    p=P(); p.feed(h); p.close(); return re.sub(r'\s+',' ',''.join(p.text)).strip()

posts=[]
for f in ['read-0-50.xml','read-50-100.xml']:
    posts+=ET.parse(D+f).getroot().find('posts').findall('post')

manifest=[]; media=[]; xlinks=[]
for p in posts:
    a=p.attrib; t=a['type']; pid=a['id']
    fields={c.tag:txt(c) for c in p if c.tag not in('tumblelog','tag','video-player','conversation')}
    players=[(c.get('max-width'),txt(c)) for c in p.findall('video-player')]
    tags=[txt(c) for c in p.findall('tag')]
    allhtml=''.join(fields.get(k,'') for k in HTML_FIELDS if k!='video-source')
    pr=P(); pr.feed(allhtml); pr.close()
    # title rule
    if t=='Regular': title=fields.get('regular-title','').strip(); rule='regular-title'
    elif t=='Link':
        title=fields.get('link-text','').strip(); rule='link-text'
        if not title:
            title=derive(fields.get('link-description','')); rule='derived: link-description, plain, first sentence, <=80 chars'
    elif t=='Quote':
        title=derive(fields.get('quote-text','')); rule='derived: quote-text, plain, first sentence, <=80 chars'
    elif t=='Conversation': title=fields.get('conversation-title','').strip(); rule='conversation-title'
    elif t=='Video':
        title=derive(fields.get('video-caption','')); rule='derived: video-caption, plain, first sentence, <=80 chars'
    title=html.unescape(title)
    # body word count (exclude <pre> roughly fine)
    words=wc(''.join(pr.text))+ (wc(fields.get('conversation-text','')) if t=='Conversation' else 0)
    if t=='Quote': pass
    internal=[]; ext=0
    for l in pr.links:
        u=urlparse(l)
        if (u.netloc.lower() in INTERNAL_HOSTS) or (not u.netloc and not u.scheme and (l.startswith('/') )):
            internal.append(l); xlinks.append({'from_id':pid,'from_slug':a['slug'],'href':l})
        elif l.startswith('#'):
            xlinks.append({'from_id':pid,'from_slug':a['slug'],'href':l,'note':'in-page anchor; target id present='+str(l[1:] in pr.ids)})
        else: ext+=1
    if t=='Link':
        lu=fields.get('link-url','')
        if urlparse(lu).netloc.lower() in INTERNAL_HOSTS: internal.append(lu)
        else: ext+=1
    embeds=sorted({k for k in pr.tags if k in('iframe','object','embed','script')} | ({'object'} if t=='Video' else set()))
    gists=re.findall(r'gist\.github\.com/[\w/]*?(\d+)\.js',allhtml)
    for (tg,k,u) in pr.media:
        media.append({'post_id':pid,'slug':a['slug'],'tag':tg,'attr':k,'url':u,'host':urlparse(u if not u.startswith('//') else 'https:'+u).netloc})
    for k in ('video-source',):
        if fields.get(k):
            vp=P(); vp.feed(fields[k]); vp.close()
            for (tg,kk,u) in vp.media: media.append({'post_id':pid,'slug':a['slug'],'tag':tg,'attr':'video-source:'+kk,'url':u,'host':urlparse(u).netloc})
    m={'id':pid,'type':t,'format':a['format'],'date_gmt':a['date-gmt'],'date_local':a['date'],'unix_timestamp':int(a['unix-timestamp']),
       'slug':a['slug'],'url':a['url'],'url_with_slug':a['url-with-slug'],'title':title,'title_rule':rule,'tags':tags,'word_count':words,
       'has_images':pr.tags.get('img',0)>0,'image_count':pr.tags.get('img',0),'has_embeds':bool(embeds),'embed_kinds':embeds+(['gist'] if gists else []),
       'gist_ids':gists,'has_code':pr.tags.get('pre',0)>0,'has_more_break':any(c=='more' for c in pr.comments),
       'title_derived':rule.startswith('derived'),'internal_links':internal,'external_link_count':ext,'note_count':int(a['note-count']),
       'source_flags':{k:a[k] for k in('bookmarklet','feed-item','reblogged-from-url','reblogged-root-url') if k in a},
       'html_problems':sorted(set(pr.problems)),'inline_styles':pr.styles,'tag_counts':pr.tags}
    if t=='Link': m['link_url']=fields.get('link-url','')
    if t=='Quote': m['quote_source_html']=fields.get('quote-source','')
    if t=='Video': m['video_players']=[w for w,_ in players]
    # literal markdown remnants in rendered HTML
    rem=[]
    if re.search(r'<p>&gt;|<p>>',re.sub(r'&amp;','&',p.findtext('regular-body') or '')) or re.search(r'<p>\s*>',allhtml): rem.append('literal "> " blockquote marker in <p>')
    if re.search(r'\]\(http|\*\*\w|(?<![\w`])_[A-Za-z]+_(?!\w)',''.join(pr.text)): rem.append('possible unrendered markdown in text')
    m['markdown_remnants']=rem
    manifest.append(m)
MANUAL={
 '56330542825':'nested <figure> in <figure><a>; literal "&gt;" quote marker; <p><!-- more --></p>; swap 4 Tumblr _540 imgs for S3 originals (designtaxi orig dead); protocol-relative YouTube iframe',
 '10442291777':'literal "&gt;" quote marker; <figure> inside <a> inside <p>; tags "00" and "00:/" collide/unsafe as slugs',
 '13978467678':'4 gist <script> embeds -> inline saved gist code; skitch screenshot lost',
 '711528353':'Video: SlideShare Flash SWF dead -> replace player with link/thumbnail or modern SlideShare iframe',
 '1058182569':'body is a dead SlideShare Flash <object> + link -> replace',
 '7115413149':'2 images on dead thruflo.largeblue.net, not archived (lcl.png, pull.jpg)',
 '5665958762':'lead image on dead thruflo.largeblue.net, not archived',
 '548437735':'skitch image dead, not archived',
 '546581363':'Alexa traffic graph dead (dynamic, not archived)',
 '921673055':'links to pre-Tumblr post thruflo.com/wrong-problems/2009/10/25/espra-trustmap.html (not in corpus, not archived)',
 '19444400150':'reblog of newschallenge(1).tumblr.com; trail content truncated ("Twitter is a…"); tumblr_blog attribution markup',
 '16353208336':'i.imm.io image dead -> restore from Wayback 20141224202624',
 '15455625970':'static.thruflo.com image dead -> restore from Wayback',
 '10241524277':'img hrefs to dead static.thruflo.com full-size (1/3 archived) -> repoint to self-hosted',
 '1075891283':'img/link href to dead skitch -> repoint to self-hosted Tumblr copy',
 '6415771652':'link to old www.thruflo.com/2009/...html -> rewrite to /post/6415875710/its-about-actualisation; "-html" slug',
 '6415706690':'"-html" slug (pre-Tumblr import), keep',
 '6971464134':'internal link has dead Disqus #comment-70785432 fragment',
 '580921109':'Link post without link-text (derived title); cl.o.se link',
}
for m in manifest: m['attention']=MANUAL.get(m['id'],'')
manifest.sort(key=lambda m:m['unix_timestamp'])
json.dump(manifest,open(S+'legacy-manifest.json','w'),indent=1,ensure_ascii=False)
STATUS=[('64.media.tumblr.com','live (sampled 3 URLs, 2026-12-10); fetch with Accept: image/* (browser Accept gets an HTML wrapper page)'),
 ('s3-eu-west-1.amazonaws.com','live (3/3 verified); full-res originals of the Tumblr _540 copies'),
 ('editorial.designtaxi.com','DEAD (404); Tumblr copy exists'),
 ('static.thruflo.com','DEAD (HTTP 520); check Wayback: dominatrix.jpg + IMAG0545 archived, IMAG0546/0547 not'),
 ('thruflo.largeblue.net','DEAD (DNS); no Wayback capture (CDX of host) - LOST unless author has originals'),
 ('img.skitch.com','DEAD (redirects to Evernote); no Wayback capture - LOST'),
 ('i.imm.io','DEAD (DNS); Wayback snapshot 20141224202624 available'),
 ('traffic.alexa.com','DEAD (DNS; Alexa retired); dynamic chart, no Wayback capture'),
 ('static.slidesharecdn.com','DEAD tech (Flash SWF, EOL 2020)'),
 ('www.youtube.com','live (oEmbed 200)'),('gist.github.com','live (GitHub API 200; owner thruflo); content saved to legacy/research/gists/')]
for x in media:
    x['status']=next((v for k,v in STATUS if x['host'].endswith(k)),'unchecked')
json.dump(media,open(S+'legacy-media.json','w'),indent=1)
json.dump(xlinks,open(S+'legacy-internal-links.json','w'),indent=1)
# CSV too
import csv
with open(S+'legacy-manifest.csv','w',newline='') as fh:
    w=csv.writer(fh); cols=['id','type','format','date_gmt','unix_timestamp','slug','url_with_slug','title','tags','word_count','has_images','has_embeds','embed_kinds','internal_links','external_link_count']
    w.writerow(cols)
    for m in manifest: w.writerow([('|'.join(m[c]) if isinstance(m[c],list) else m[c]) for c in cols])
for m in manifest:
    print(m['id'],m['type'][:4],m['date_gmt'][:10],m['word_count'],m['image_count'],m['embed_kinds'],len(m['internal_links']),m['external_link_count'],'|',m['title'][:60],'|',m['html_problems'],m['markdown_remnants'],m['source_flags'].keys() if m['source_flags'] else '')
print(len(media),'media refs'); 
