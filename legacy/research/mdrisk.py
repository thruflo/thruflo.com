# Flag places where raw HTML pasted into a CommonMark .md body could be re-interpreted as markdown.
import xml.etree.ElementTree as ET, re
D='/Users/thruflo/Development/thruflo/thruflo.com/legacy/tumblr-api/'
F=['regular-body','link-description','quote-text','quote-source','video-caption','conversation-text']
for f in ['read-0-50.xml','read-50-100.xml']:
    for p in ET.parse(D+f).getroot().find('posts').findall('post'):
        for fld in F:
            h=p.findtext(fld) or ''
            if not h: continue
            # strip <pre>..</pre> (CommonMark type-1 html block, safe)
            h2=re.sub(r'<pre>.*?</pre>','<pre/>',h,flags=re.S)
            lines=h2.split('\n')
            for i,l in enumerate(lines):
                prev=lines[i-1] if i else ''
                if prev.strip()=='' and l.strip() and not l.lstrip().startswith('<'):
                    print(p.get('id'),fld,'text-start-after-blank:',l[:90])
                if prev.strip()=='' and re.match(r'( {4}|\t)',l):
                    print(p.get('id'),fld,'indented-after-blank:',l[:90])
            if re.search(r'(?m)^\s*(\*|-|\+|\d+\.)\s',h2) and fld!='conversation-text': print(p.get('id'),fld,'line starts like md list marker')
            if '\\' in h2: print(p.get('id'),fld,'contains backslash')
            if re.search(r'[`*_]{1,2}\w',re.sub(r'<[^>]+>','',h2)): print(p.get('id'),fld,'contains md emphasis/code chars in text:',re.findall(r'.{20}[`*_]{1,2}\w.{10}',re.sub(r'<[^>]+>','',h2))[:3])
