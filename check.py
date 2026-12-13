import json, csv
from pathlib import Path

def check():
    root = Path(__file__).resolve().parent / 'docs'
    def load(key):
        return json.loads((root/'data'/(key+'.json')).read_text(encoding='utf8'))
    rows = load('drama_seasons')
    verified = sum(r['type']=='웹툰' and r['status']=='VERIFIED' for r in rows)
    assert verified == load('analysis')['verified']
    assert rows and all(r['sources'] for r in rows)
    assert len(rows)==len({(r['drama'],r['season']) for r in rows})
    for f in (root/'data').glob('*.csv'):
        with f.open(encoding='utf-8-sig', newline='') as src:
            assert len(list(csv.DictReader(src)))==len(load(f.stem)), f
    print(len(rows), 'seasons,', verified, 'verified webtoon adaptations')
if __name__=='__main__':
    check()
