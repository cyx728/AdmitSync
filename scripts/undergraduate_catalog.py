"""Extract (code, title) pairs from a saved official programme page.

Use python3 scripts/undergraduate_catalog.py SCHOOL_ID FILE to preview rows.
Requires lxml for HTML, pdfplumber for HKUST PDFs. Only course names and codes are
retained. A row is a reference, not a statement about compulsory attendance.
"""
import json
import re
import sys
from pathlib import Path


def clean(value):
    return " ".join(value.replace("\u200b", "").replace("\xad", "").split())


def text(element):
    return clean(element.text_content())


def courseleaf(doc):
    for tr in doc.xpath('//tr[td[contains(@class,"codecol")]]'):
        cells = tr.xpath('./td')
        if len(cells) < 2:
            continue
        codes = [text(a) for a in cells[0].xpath('.//a[contains(@class,"code")]')]
        if not codes:
            continue
        for note in cells[1].xpath('.//sup'):
            note.drop_tree()
        titles = [clean(t) for t in re.split(r'<br\s*/?>', html_text(cells[1]))]
        if len(titles) == len(codes):
            for code, title in zip(codes, titles):
                yield code, re.sub(r'^(?:and|or|&)\s+', '', title)


def html_text(element):
    for br in element.xpath('.//br'):
        br.tail = '<br>' + (br.tail or '')
    return element.text_content()


def hkust(path):
    import pdfplumber
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            lines = page.extract_text_lines()
            for i, line in enumerate(lines):
                match = re.fullmatch(r'([A-Z]{4} \d{4}[A-Z]?) (.+) \d+(?:-\d+)?', line['text'])
                if not match or line['x0'] > 130:
                    continue
                code, name = match.groups()
                # A wrapped title continues in the title column, not the code column.
                for continuation in lines[i + 1:]:
                    if not 135 <= continuation['x0'] <= 205 or continuation['top'] - line['bottom'] > 5:
                        break
                    name += ' ' + continuation['text']
                    line = continuation
                yield code, name


def extract(school, doc):
    if school == 'edinburgh':
        for a in doc.xpath('//a[contains(@href,"cx")]'):
            match = re.search(r'cx([a-z]{4}\d{5})\.htm', a.get('href'), re.I)
            if match:
                yield match[1].upper(), text(a)
    elif school == 'st-andrews':
        for a in doc.xpath('//td/a[contains(@href,"modules/catalogue/?code=")]'):
            cell = a.getparent().getnext()
            if cell is not None and re.fullmatch(r'[A-Z]{2}\d{4}', text(a)):
                yield text(a), text(cell)
    elif school == 'lse':
        for a in doc.xpath('//a[contains(@href,"courseGuides/")]'):
            match = re.match(r'(.+?)\s*\([01](?:\.\d+)?\)', clean(a.tail or ''))
            if match and 'suspended' not in (a.tail or '').lower():
                yield text(a), match[1]
    elif school in ('surrey', 'uwa', 'exeter', 'caltech'):
        for row in doc.xpath('//tr[td]'):
            cells = [text(t) for t in row.xpath('./td')]
            if len(cells) < 3:
                continue
            if school == 'uwa' and re.fullmatch(r'[A-Z]{4}\d{4}', cells[1]):
                yield cells[1], cells[2]
            elif school == 'surrey' and row.xpath('.//a[contains(@href,"/module/")]'):
                yield cells[0], cells[1]
            elif school == 'exeter' and row.xpath('.//button[@class="module-link"]'):
                yield cells[0], cells[1]
            elif school == 'caltech' and re.fullmatch(r'[A-Za-z/]{1,10} \d+[a-z]?', cells[0]):
                yield cells[0], cells[1]
    elif school in ('york', 'birkbeck'):
        for a in doc.xpath('//a[contains(@href,"/module/")]'):
            match = re.search(r'/module/([A-Z]+\d+[A-Z0-9-]*)', a.get('href'))
            if match:
                yield match[1], text(a)
    elif school in ('aberdeen', 'liverpool'):
        for a in doc.xpath('//dt/a|//td/a'):
            match = re.fullmatch(r'(.+)\s+\(([A-Z]{2,5}\d{3,4}[A-Z]?)\)', text(a))
            if match:
                yield match[2], match[1]
    elif school in ('sheffield', 'nottingham', 'loughborough'):
        selector = {
            'sheffield': '//article[contains(@class,"ug-course-structure")]//dt[contains(@class,"standalone-accordion")]',
            'nottingham': '//div[contains(@class,"modulesContainer")]//h4[contains(@class,"accordion")]',
            'loughborough': '//*[starts-with(@id,"modules_")]//span[@class="toggle__button-container"]',
        }[school]
        for item in doc.xpath(selector):
            yield '', text(item)
    elif school == 'utoronto':
        for item in doc.xpath('//h3[contains(@class,"accordion")]'):
            match = re.fullmatch(r'([A-Z]{3}\d{3}[HY]\d) - (.+)', text(item))
            if match:
                yield match.groups()
    elif school == 'ucsd':
        for item in doc.xpath('//p[@class="course-name"]'):
            match = re.match(r'([A-Z]{2,7} (\d{1,3})[A-Z]*)\. (.+?)\s+\(\d', text(item))
            if match and int(match[2]) < 200:
                yield match[1], match[3]
    elif school == 'bu':
        for item in doc.xpath('//li[not(ul)]'):
            match = re.fullmatch(r'([A-Z]{3} [A-Z]{2,4} \d{3})[: ]+(.+)', text(item))
            if match and not re.search(r'\b[A-Z]{2} \d{3}|\bor\b', match[2]):
                yield match.groups()
    elif school in ('rice', 'wesleyan', 'denison', 'haverford', 'wake-forest'):
        pattern = {
            'rice': r'([A-Z]+ \d+) - (.+)',
            'wesleyan': r'([A-Z]+\d+[A-Z]*) (.+)',
            'denison': r'([A-Z]+ \d+[A-Z]*) - (.+?) \(\d.*Credit.*\)',
            'haverford': r'([A-Z]+ [HB]\d+[A-Z]*) (.+?) \([\d.]+ Credit.*\)',
            'wake-forest': r'([A-Z]+ \d+[A-Z]*)\. (.+?)\.? \([\d.-]+ h\)',
        }[school]
        for item in doc.xpath('//p[contains(@class,"courseblocktitle")]'):
            if school == 'rice' and 'Course Level: Undergraduate' not in text(item.getparent()):
                continue
            match = re.fullmatch(pattern, text(item))
            if match:
                yield match.groups()
    elif school == 'sewanee':
        yield from courseleaf(doc)
        for item in doc.xpath('//p[contains(@class,"courseblocktitle")]'):
            match = re.fullmatch(r'([A-Z]+ \d+[A-Z]*) (.+?) \(\d[^)]*\)', text(item))
            if match:
                yield match.groups()
    elif school in ('rwth', 'sutd', 'oxford', 'kyoto', 'amsterdam'):
        selector = {
            'rwth': '//div[@class="elementor-widget-container"]/ul/li',
            'sutd': '//span[@class="richText"]/ul/li|//td//a',
            'oxford': '//li[small]/a',
            'kyoto': '//section//ul/li',
            'amsterdam': '//div[contains(@class,"cor-study-course__name")]',
        }[school]
        for item in doc.xpath(selector):
            title = text(item)
            if school == 'rwth' and (len(title) > 62 or 'if not taken' in title or 'Module(s)' in title):
                continue
            yield '', title
    elif school in ('eth', 'kcl'):
        selector = '//li[contains(text(),"credits")]' if school == 'eth' else '//div[@class="modules-section"]//li'
        for item in doc.xpath(selector):
            match = re.fullmatch(r'(.+) \(\d+ credits\)', text(item))
            if match:
                yield '', match[1]
    elif school in ('yale', 'ubc', 'wpi'):
        selector, pattern = {
            'yale': ('//div[@class="text"]/ul/li', r'([A-Z&]+ [1-4]\d{3}) (.+)'),
            'ubc': ('//div[@class="accordion-tab"]', r'(MATH [1-4]\d{2}[A-Z]?) : (.+)'),
            'wpi': ('//div[contains(@class,"views-field-title")]//a', r'(MA [0-4]\d{3})\. (.+)'),
        }[school]
        for item in doc.xpath(selector):
            match = re.fullmatch(pattern, text(item))
            if match:
                yield match.groups()
    elif school == 'princeton':
        for item in doc.xpath('//p|//li[not(ul)]'):
            yield from re.findall(r'(COS [1-4]\d{2}) \(([^)]+)\)', text(item))
    elif school == 'unsw':
        undergraduate = False
        for tr in doc.xpath('//tr'):
            if text(tr) in ('Undergraduate', 'Postgraduate', 'Research'):
                undergraduate = text(tr) == 'Undergraduate'
            cells = tr.xpath('./td')
            if undergraduate and len(cells) >= 2 and re.fullmatch(r'[A-Z]{4}\d{4}', text(cells[0])):
                yield text(cells[0]), text(cells[1])
    elif school == 'uw':
        for b in doc.xpath('//p/b'):
            match = re.match(r'([A-Z &]+ [1-4]\d\d) (.+?) \(\d', text(b))
            if match:
                yield match.groups()
    elif school == 'sfu':
        for a in doc.xpath('//h3/a[contains(@href,"/courses/")]'):
            if re.fullmatch(r'[A-Z]+ [1-4]\d\d[A-Z]?', text(a)):
                yield text(a), re.sub(r'\s+\([\d.-]+\)$', '', clean(a.tail or '').lstrip('- '))
    elif school == 'ut-austin':
        for item in doc.xpath('//p[contains(@class,"courseblocktitle")]'):
            parts = item.xpath('./span')
            if len(parts) >= 2 and re.fullmatch(r'[A-Z &]+ [A-Z]?\d[0-7]\d[A-Z]?', text(parts[0])):
                yield text(parts[0]), text(parts[1])
    elif school == 'harvard':
        for item in doc.xpath('//article[contains(@class,"course-teaser")]'):
            codes, names = item.xpath('.//strong'), item.xpath('.//h2')
            if codes and names and re.fullmatch(r'COMPSCI (?:\d{1,2}|1\d{3})[a-zA-Z]*', text(codes[0])):
                yield text(codes[0]), text(names[0])
    elif school == 'adelaide-university':
        for item in doc.xpath('//span[@class="card-title__code"]'):
            names = item.getparent().xpath('.//a')
            if names and re.fullmatch(r'[A-Z]+[1-4]\d{3}', text(item)):
                yield text(item), text(names[0])
    elif school == 'snu':
        for a in doc.xpath('//td/a[starts-with(@href,"#")]'):
            yield a.get('href')[1:], text(a)
    elif school == 'utokyo':
        for cell in doc.xpath('//tr/td[2]'):
            for name in html_text(cell).split('<br>'):
                if clean(name) not in ('Course Title', 'Subject Group Title'):
                    yield '', clean(name)
    elif school in ('yonsei', 'korea-university', 'skku', 'aalto', 'mcgill', 'ucsb',
                    'usyd', 'lingnan', 'hamilton', 'ceu-cardenal-herrera'):
        for tr in doc.xpath('//tr[td]'):
            cells = [text(c) for c in tr.xpath('./td')]
            if len(cells) < 2:
                continue
            code, title = cells[:2]
            if school in ('yonsei', 'korea-university'):
                for i, cell in enumerate(cells[:-1]):
                    if re.fullmatch(r'[A-Z]{3,5}\d{3,4}', cell):
                        yield cell, cells[i + 1]
            if school == 'skku' and len(cells) >= 6 and 'Bachelor' in cells[5]:
                yield code, title
            if school == 'aalto' and re.fullmatch(r'[A-Z]+-[A-Z]\d{4}', code):
                yield code, title
            if school == 'mcgill' and re.fullmatch(r'[A-Z]+ \d{3}[A-Z0-9]*', code):
                yield code, title.rstrip('.')
            if school == 'ucsb' and re.fullmatch(r'1?\d{1,2}[A-Z]*', code):
                yield 'ECON ' + code, title
            if school == 'hamilton' and re.fullmatch(r'[A-Z]+\d{3}[A-Z ]*\d\d', code):
                yield code[:-2].strip(), title
            if school == 'ceu-cardenal-herrera' and title.isdigit():
                yield '', code
            if school in ('usyd', 'lingnan'):
                match = re.fullmatch(r'([A-Z]{3,5}\d{4}) (.+)', code)
                if match and (school == 'usyd' or match[1].startswith('ECO')):
                    yield match.groups()
    else:
        yield from courseleaf(doc)


def courses(school, path):
    if school == 'hkust':
        rows = hkust(path)
    else:
        from lxml import html
        doc = html.fromstring(path.read_text(encoding='utf-8', errors='replace'))
        rows = extract(school, doc)
    result = {}
    for code, name in rows:
        code, name = clean(code).removesuffix('[J]'), clean(name)
        name = re.split(r' \((?:or placement|must |required |students |taken |lab only|not required|if not taken)', name, flags=re.I)[0]
        name = re.split(r' \((?:Select one course|Writing Requirement:)', name, flags=re.I)[0]
        if school == 'bu':
            name = re.sub(r'\s*\([\d.]+ units?\)[*^]*$', '', name)
            if re.fullmatch(r'\(.+\)', name):
                name = name[1:-1]
            if name.lower() in {'study abroad only', 'fall only', 'spring only'}:
                continue
        # These departmental pages mix undergraduate and graduate listings.
        if school in ('wesleyan', 'haverford', 'wake-forest') and re.search(r'[5-9]\d{2}[A-Z]*$', code):
            continue
        if school == 'florida' and re.search(r' [5-9]\d{3}[A-Z]*$', code):
            continue
        if school == 'princeton' and name in ('fall', 'spring', 'fall & spring'):
            continue
        if school == 'amsterdam' and name.startswith(('Specialisation courses', 'Free-choice electives')):
            continue
        if name.casefold() in ('and', 'or'):
            continue
        if school == 'utokyo' and name.startswith(('(', '*')):
            continue
        if name.startswith('(or ') or code.startswith('0-'):
            continue
        if code and not re.fullmatch(r'[A-Za-z0-9_&./ :\-]{1,30}', code):
            continue
        if not (2 <= len(name) <= 175 and any(c.isalpha() for c in name)) or '�' in name:
            continue
        if re.search(r'^(?:and |or |see |select |choose |any |modules?$|optional modules|core modules|compulsory modules)', name, re.I):
            continue
        key = re.sub(r'\s+', '', code).upper() or name.casefold()
        result.setdefault(key, (code, name))
    return list(result.values())


def assemble(programs):
    """Pack (name, fields, source, courses) tuples for a single institution."""
    seen, rows, links, listings = {}, [], [], []
    for name, fields, url, records in programs:
        ids = {}
        for code, title in records:
            key = code.replace(' ', '').upper() or title.casefold()
            if key not in seen:
                seen[key] = len(rows)
                rows.append([code, title])
            elif rows[seen[key]][1].startswith(title + ' ('):
                rows[seen[key]][1] = title
            ids[seen[key]] = None
        listings.append([name, fields, url, len(ids), len(links) if ids else None])
        if ids:
            links.append(list(ids))
    listings.sort(key=lambda item: (not item[3], item[0].lower()))
    return listings, {'courses': rows, 'links': links}


def encode(data):
    return (json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('],[', '],\n[') + '\n').encode()


def update(school, url, path):
    """Replace one verified program using its exact source URL, preserving all other links."""
    import hashlib
    folder = Path(__file__).resolve().parents[1] / 'data' / 'undergraduate'
    index_path = folder / 'index.json'
    index = json.loads(index_path.read_bytes())
    item = index[school]
    output = folder / (school + '.json')
    existing = json.loads(output.read_bytes()) if item.get('count') else None
    programs = []
    changed = False
    for name, fields, source, count, position in item['programs']:
        if source == url:
            records = courses(school, path)
            if not records:
                raise ValueError('No course rows detected. Check the saved page and its format.')
            changed = True
        elif count:
            records = [existing['courses'][i] for i in existing['links'][position]]
        else:
            records = []
        programs.append((name, fields, source, records))
    if not changed:
        raise ValueError('Source not present in the school index.')
    item['programs'], table = assemble(programs)
    payload = encode(table)
    item['count'] = len(table['courses'])
    item['version'] = hashlib.sha256(payload).hexdigest()[:12]
    output.write_bytes(payload)
    index_path.write_bytes(encode(index))


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('school')
    parser.add_argument('file', type=Path)
    parser.add_argument('--update', metavar='SOURCE_URL', help='Replace the matching program in the local index')
    args = parser.parse_args()
    if args.update:
        update(args.school, args.update, args.file)
    else:
        print(json.dumps(courses(args.school, args.file), ensure_ascii=False, indent=2))
