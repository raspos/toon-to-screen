import json, csv, calendar
from datetime import date
from pathlib import Path

def latest_date(value):
    """Compare partial dates conservatively, without inventing a release day."""
    if len(value) == 4:
        value += '-12'
    if len(value) == 7:
        value += '-%02d' % calendar.monthrange(int(value[:4]), int(value[-2:]))[1]
    return date.fromisoformat(value)

def check():
    root = Path(__file__).resolve().parent / 'docs'
    def load(key):
        return json.loads((root/'data'/(key+'.json')).read_text(encoding='utf8'))
    rows = load('drama_seasons')
    verified = sum(r['type']=='웹툰' and r['status']=='VERIFIED' for r in rows)
    analysis = load('analysis')
    assert verified == analysis['verified']
    assert rows and all(r['sources'] for r in rows)
    assert len(rows)==len({(r['drama'],r['season']) for r in rows})
    assert len(rows) == len({r['id'] for r in rows})
    reviews = load('shared_ip')
    links = {r['season_id']: r for r in reviews}
    assert len(links) == len(reviews)
    assert set(links) == {r['id'] for r in rows if r.get('ip_relation')}
    included = 0
    for r in rows:
        if r['id'] not in links:
            continue
        link = links[r['id']]
        assert link['drama'] == r['drama'] and link['release'] == r['release']
        assert all(link[k] == r[k] for k in ('ip_relation','source_type','source_author',
                   'webtoon_title','webtoon_by','webtoon_platform','ip_note'))
        first = min(date.fromisoformat(s['release']) for s in rows if s['drama'] == r['drama'])
        assert link['sources'] and set(link['sources']).issubset(r['sources'])
        assert r['webtoon_title'] and r['source_type'] and r['type'] != '웹툰'
        if latest_date(link['webtoon_by']) <= first:
            assert r['ip_relation'] == 'SAME_IP' and r['release_status'] == 'VERIFIED', r['title']
            included += 1
        else:
            assert r['ip_relation'] == 'LATER_WEBTOON', r['title']
    assert included == analysis['shared_ip'] and verified + included == analysis['archive_total']
    snapshot = (root/'data'/'snapshot.js').read_text(encoding='utf8').strip()
    assert snapshot.startswith('window.snapshot=') and snapshot.endswith(';')
    assert json.loads(snapshot[16:-1]) == [rows, analysis, load('ip_economic_effects')]
    for f in (root/'data').glob('*.csv'):
        with f.open(encoding='utf-8-sig', newline='') as src:
            assert len(list(csv.DictReader(src)))==len(load(f.stem)), f
        if f.stem in ('drama_seasons', 'shared_ip'):
            with f.open(encoding='utf-8-sig', newline='') as src:
                for obj, export in zip(load(f.stem), csv.DictReader(src)):
                    for k, value in obj.items():
                        expected = ' | '.join(map(str, value)) if isinstance(value, list) else str(value)
                        assert export[k] == (expected if value is not None else ''), (f, k)
    print(len(rows), 'seasons,', verified, 'direct adaptations,', included, 'shared IP')
if __name__=='__main__':
    check()
