"""Daily review only. Keep the public data unchanged."""
import json, re, urllib.robotparser, urllib.request, urllib.parse
from pathlib import Path
out = Path('pending')
out.mkdir(exist_ok=True)
errors = []
for name, url in [('studio','https://studioncorp.com/ko/work'),('news','https://about.netflix.com/ko/newsroom')]:
    try:
        rules = urllib.robotparser.RobotFileParser()
        with urllib.request.urlopen(urllib.parse.urljoin(url,'/robots.txt'),timeout=30) as r:
            rules.parse(r.read().decode().splitlines())
        if not rules.can_fetch('Python-urllib',url):
            raise PermissionError(url)
        with urllib.request.urlopen(url,timeout=45) as r:
            body = r.read().decode().replace(r'\"','"')
        if name=='studio':
            items = []
            for m in re.finditer(r'\{"id":"\d+","title":',body):
                row=json.JSONDecoder().raw_decode(body[m.start():])[0]
                items.append({key:row.get(key) for key in ('id','title','channel','broadcastPeriod','originalUrl')})
        else:
            items = sorted(set(re.findall(r'href="([^"]*/news/[^"]+)"',body)))
        if not items:
            raise ValueError('No entries')
        (out/(name+'.json')).write_text(json.dumps(dict(source=url,items=items),ensure_ascii=False),encoding='utf8')
    except Exception as e:
        errors.append([url,str(e)])
if errors:
    (out/'errors.json').write_text(json.dumps(errors))
    raise SystemExit(str(errors))
