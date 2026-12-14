"""Extract (code, title) pairs from a saved official programme page.

Use python3 scripts/undergraduate_catalog.py SCHOOL_ID FILE to preview rows.
Requires lxml for HTML, pdfplumber for PDFs and pypdfium2 for Trinity College. Only course names and codes are
retained. A row is a reference, not a statement about compulsory attendance.
"""
import json
import re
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


# Some departments publish the curriculum in a simple table with no semantic markup.
TABLE_CODES = {
    'stanford': r'Math \d+[A-Za-z]*', 'uchicago': r'[A-Z]+ [12]\d{4}',
    'richmond': r'MATH \d{3}', 'leeds': r'[A-Z]+\d{4}', 'macquarie': r'[A-Z]+[1-3]\d{3}',
    'queens-ca': r'[A-Z]+ \d{3}', 'bowdoin': r'[A-Z]+ \d{4}', 'georgetown': r'[A-Z]+ \d{4}',
    'tel-aviv': r'\d{4}\.\d{4}', 'essex': r'[A-Z]+\d{3}-[456]-[A-Z0-9-]+',
    'uts': r'\d{5}', 'saic': r'\d{4}', 'rutgers': r'01:640:[0-4]\d{2}',
}


def department_table(school, doc):
    limit = {'georgetown': 1, 'uts': 5}.get(school)
    for table in doc.xpath('//table')[:limit]:
        for row in table.xpath('.//tr[td]'):
            cells = [text(e) for e in row.xpath('./td')]
            if len(cells) < 2:
                continue
            code, title = cells[:2]
            if school == 'essex' and len(cells) >= 3:
                code, title = cells[1:3]
            elif school == 'uts':
                if len(cells) < 3 or cells[2] not in ('1', '2', '3'):
                    continue
                code, title = title, code
            elif school == 'saic':
                code, title = title.split(' (')[0], code
            elif school == 'rutgers':
                code, title = title.removeprefix('Course #'), code
            if re.fullmatch(TABLE_CODES[school], code):
                yield code, title


# Select only elements containing a complete title. Keep titles without public codes.
DEPARTMENT_LISTS = {
    'ucla': ('//div[@class="view-grouping-header"]', r'((?:Math|PIC) M?\d{1,3}[A-Z]*) -- (.+)'),
    'middlebury': ('//a', r'(MATH \d{4})[A-Z]: (.+)'),
    'colgate': ('//a', r'([A-Z/]+ [1-4]\d{2}[A-Z]?) - (.+)'),
    'tufts': ('//li', r'(MATH \d{1,3}) (.+)'),
    'waterloo': ('//li', r'([A-Z]+ [1-4]\d{2}[A-Z]?) [–-] (.+)'),
    'sorbonne': ('//li', r'(UL[23]IN[A-Z0-9]{3}), (.+)'),
    'stevens': ('//a[starts-with(@href,"courses/")]', r'([A-Z]+ [1-4]\d{2}[A-Z]?) (.+)'),
    'reading': ('//section[@class="fade-panel"]//h4', r'()(.+)'),
    'sophia': ('//span[starts-with(@class,"subject-")]', r'()((?!General Studies).+)'),
    'psl': ('//a[contains(@href,"detail-de-lue")]', r'()((?!UE libre).+)'),
    'lancaster': ('//*[contains(@class,"year-modules")]//h3/button[contains(@class,"accordion-title")]', r'()(.+)'),
    'sciences-po': ('//td//li', r'()((?!.*(?:minor|related to)).+)'),
    'grinnell': ('//span', r'(.+) \((CSC \d{3})\)'),
    'ohio-state': ('//p', r'([A-Z& ]+ [1-4]\d{3}(?:\.\d+)?[A-Z]*) (.+)'),
    'rochester': ('//li', r'(ECON \d{3}): (.+)'),
    'umass': ('//li', r'([A-Z]+ \d{3}[A-Z]?): (.+?) \(\d+ ?cr\)'),
    'harvey-mudd': ('//li', r'([A-Z]+ ?\d{3}[A-Z]? HM) (.+)'),
    'wellesley': ('//h3[@class="cat-course-head"]', r'(MATH \d{3}[A-Z]?) (.+)'),
    'vassar': ('//li', r'(ECON \d{3}) (.+)'),
    'holy-cross': ('//li', r'(ECON \d{3}) (.+)'),
    'bates': ('//li', r'(MATH \d{3}[A-Z]?) (.+)'),
    'bath': ('//div[@class="reveal-tricker"]/h2', r'()(.+)'),
    'brunel': ('//span[@class="module-title"]', r'([A-Z]+\d{4}) - (.+)'),
    'soas': ('//h3', r'()(.+) - \d+ credits Open'),
    'huddersfield': ('//h2[@class="accordion-header"]', r'()(.+)'),
    'bradford': ('//summary|//h5', r'()(.+)'),
    'anu': ('//a', r'(MATH[1-4]\d{3}) - (.+)'),
    'auckland': ('//*[contains(text(),"COMPSCI")]', r'(COMPSCI [1-3]\d{2}) - (.+)'),
    'canterbury': ('//a', r'(ECON[1-3]\d{2}) (.+)'),
    'mcmaster': ('//p', r'([A-Z]+ 1[A-Z0-9]{3}) – (.+)'),
    'texas-tech': ('//li|//p', r'(MATH [1-4]\d{3}) [–-] (.+)'),
    'berkeley': ('//tr/td[1]', r'([A-Z]+ [A-Z]?\d+[A-Z]*) – (.+)'),
    'stony-brook': ('//tr/td[1]', r'([A-Z]+ [1-4]\d{2}) - (.+)'),
}


def department_list(school, doc):
    xpath, pattern = DEPARTMENT_LISTS[school]
    for element in doc.xpath(xpath):
        for note in element.xpath('.//sup'):
            note.drop_tree()
        for part in re.split(r',? (?:or|OR) (?=[A-Z]+ [A-Z]?\d)', text(element)):
            match = re.fullmatch(pattern, part)
            if match and school == 'grinnell':
                yield match[2], match[1]
            elif match:
                yield match[1], match[2].split(' (depending on')[0].split(' and ECON 230:')[0]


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
    elif school == 'mit' and doc.xpath('//span[@class="courseblockterms"]'):
        for block in doc.xpath('//div[@class="courseblock"]'):
            terms = block.xpath('.//span[@class="courseblockterms"]')
            heading = block.xpath('.//h4[@class="courseblocktitle"]')
            if heading and terms and re.match(r'^U\b', text(terms[0])):
                match = re.fullmatch(r'([A-Z0-9]+\.[a-zA-Z0-9]+)(?:\[J\])? (.+)', text(heading[0]))
                if match:
                    yield match.groups()
    elif school == 'cornell':
        for item in doc.xpath('//h3[div[@class="title-subjectcode"]]'):
            code = text(item.xpath('./div[@class="title-subjectcode"]')[0])
            titles = item.xpath('./div[@class="title-coursedescr"]/a')
            if titles and re.fullmatch(r'[A-Z]+ [1-4]\d{3}', code):
                yield code, text(titles[0])
    elif school == 'caltech' and doc.xpath('//div[@class="course-description2__label"]'):
        for item in doc.xpath('//div[@class="course-description2__label"]'):
            code = text(item)
            titles = item.getparent().xpath('./h2')
            if titles and re.fullmatch(r'[A-Za-z/]+ (?:\d{1,2}|1\d\d)(?: [a-z]+)?', code):
                yield code, text(titles[0])
    elif school == 'ubc' and doc.xpath('//article[contains(@class,"node--type-course")]'):
        for title in doc.xpath('//article[contains(@class,"node--type-course")]//*[self::h2 or self::h3 or self::h4]'):
            match = re.fullmatch(r'([A-Z]+_V [1-4]\d\d[A-Z]?) \([^)]+\) (.+)', text(title))
            if match:
                yield match.groups()
    elif school == 'cambridge':
        for a in doc.xpath('//a[@href]'):
            if re.fullmatch(r'[A-Za-z0-9_-]+/', a.get('href')) and text(a) != 'Registration':
                yield '', text(a)
    elif school in ('purdue', 'uiuc', 'strathclyde', 'birmingham'):
        for tr in doc.xpath('//tr[td]'):
            cells = [text(cell) for cell in tr.xpath('./td')]
            if len(cells) < 2:
                continue
            code, title = cells[:2]
            if school == 'birmingham':
                match = re.fullmatch(r'L[CIH] (.+)', code)
                if match and title.isdigit():
                    yield '', match[1]
            if school == 'purdue' and re.fullmatch(r'CS(?:CI)? [1-4]\d{4}', code):
                yield code, title
            if school == 'uiuc' and re.fullmatch(r'CS [1-4]\d{2}', code):
                yield code, title
            if school == 'strathclyde' and re.fullmatch(r'CS\d{3}', code):
                yield code, title
    elif school == 'usc':
        for li in doc.xpath('//li[not(ul)]'):
            yield from re.findall(r'([A-Z]{2,6} [1-4]\d{2}[a-z]*) (?:- )?(.+?)\*? \(\d\)', text(li))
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
            'wpi': ('//div[contains(@class,"views-field-title")]//a', r'([A-Z]+ [0-4]\d{3})\. (.+)'),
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
    elif school in TABLE_CODES:
        yield from department_table(school, doc)
    elif school in DEPARTMENT_LISTS:
        yield from department_list(school, doc)
    elif school == 'nagoya':
        for p in doc.xpath('//h2[.="Curriculum"]/following-sibling::p[1]'):
            for title in html_text(p).split('<br>'):
                yield '', title
    elif school == 'kent':
        for a in doc.xpath('//a[contains(@href,"/courses/modules/module/")]'):
            match = re.fullmatch(r'([A-Z]+\d{3,4}) (.+) \(.+ credits at Level [456]\)', text(a))
            if match:
                yield match.groups()
        for name in doc.xpath('//*[starts-with(@id,"tab--stage")]//button/div/span[1]'):
            yield '', text(name)
    elif school in ('khalifa', 'swansea'):
        for tr in doc.xpath('//tr[td]'):
            cells = [text(e) for e in tr.xpath('./td')]
            if school == 'khalifa' and len(cells) >= 3 and re.fullmatch(r'[A-Z]+ [1-4]\d{2}', cells[0]):
                yield cells[0], cells[1]
            if school == 'swansea' and len(cells) >= 4 and re.fullmatch(r'[A-Z]+-?[A-Z0-9]*\d[A-Z0-9]*', cells[3]):
                yield cells[3], cells[0]
    elif school == 'hanyang':
        for row in doc.xpath('//tr[td]'):
            cells = [text(cell) for cell in row.xpath('./td')]
            if len(cells) == 5 and re.fullmatch(r'[A-Z]{3}\d{4}', cells[2]):
                yield cells[2], cells[3]
    elif school == 'nus':
        for item in doc.xpath('//li'):
            for note in item.xpath('.//sup'):
                note.drop_tree()
            match = re.fullmatch(r'([A-Z]+[1-4]\d{3}[A-Z]?) (.{1,90})', text(item))
            if match:
                yield match[1], re.sub(r'\s*\d+$', '', match[2])
    elif school == 'southampton':
        for a in doc.xpath('//a[contains(@href,"/modules/")]'):
            for title in a.xpath('.//h3[@class="card__title"]'):
                yield a.get('href').rstrip('/').split('/')[-1].upper(), text(title)
    elif school == 'sussex':
        for a in doc.xpath('//a[@data-module-code]'):
            yield a.get('data-module-code'), text(a)
    elif school == 'western':
        for a in doc.xpath('//a[starts-with(@href,"2026/")]'):
            previous = a.getprevious()
            prefix = previous.tail if previous is not None else a.getparent().text
            match = re.search(r'([A-Z]+ \d{4}[A-Z]?):$', clean(prefix or ''))
            if match:
                yield match[1], text(a)
    elif school == 'glasgow':
        for item in doc.xpath('//li'):
            match = re.fullmatch(r'(.+) (COMPSCI[1-4]\d{3})', text(item))
            if match:
                yield match[2], match[1]
    elif school == 'vanderbilt':
        for item in doc.xpath('//tr/td[1]'):
            match = re.fullmatch(r'ECON (\d{4}(?: or \d{4})?): (.+)', text(item))
            if match:
                for code in match[1].split(' or '):
                    yield 'ECON ' + code, match[2]
    else:
        yield from courseleaf(doc)


# Printed programme handbooks. Page numbers are 1-based and refer to the linked PDF.
CUHK_PAGES = {41: 41, 44: 46, 49: 50, 53: 55, 58: 60, 63: 65}
PDF_ROWS = {
    'kenyon': r'(ECON \d{3}): (.+?)(?: \(prerequisite:.*)?',
    'heriot-watt': r'(F[0-9]{2}[A-Z]{2}) (.+)',
    'cuhk': r'([A-Z]{4}[1-4]\d{3}) (.+) [1-6]',
    'newcastle': r'([A-Z]{3}\d{4}) (.+?) (?:\d{2,3} ){2,3}[456]',
    'rhul': r'[123] ((?:EC|MN)\d{4}) (.+) \d+ [456] M(?:N)?C',
    'manchester': r'([A-Z]{4}\d{5}[A-Z]?) (.+) [12]0',
    'asu': r'(?:OR )?([A-Z]{3} [1-4]\d{2}) (.+?)(?: \(MATH\))?(?: C \d)?',
    'groningen': r'(.+?) (W[A-Z]{3}\d{3}-\d{2}) \d{1,2}',
    'claremont-mckenna': r'• (.+) \(([A-Z]+ ?\d{3}[A-Z]?(?: [A-Z]{2})?)\)',
    'colby': r'.*?(EC\d{3}): (.+?)(?: R\*?)+',
}


def pdf_courses(school, path, url):
    import pdfplumber
    with pdfplumber.open(path) as pdf:
        pages = pdf.pages
        if school == 'cuhk':
            if '#page=' not in url:
                raise ValueError('CUHK handbook requires a specific programme URL with #page=…')
            first = int(url.split('#page=')[-1])
            pages = pages[first - 1:CUHK_PAGES[first]]
        if school == 'asu':
            pages = pages[:3]
        for page in pages:
            lines = page.extract_text().splitlines()
            for i, line in enumerate(lines):
                match = re.fullmatch(PDF_ROWS[school], clean(line))
                if not match:
                    continue
                code, title = match.groups()
                if school in ('groningen', 'claremont-mckenna'):
                    code, title = title, code
                if school == 'cuhk' and i + 1 < len(lines):
                    # Line wraps in the 2025–26 Business School handbook, excluding subheadings.
                    more = lines[i + 1]
                    if more in ('Analysis', 'Applications', 'Concepts', 'Estate', 'Finance',
                                'Hong Kong', 'Organizations', 'from A Local Perspective'):
                        title += ' ' + more
                if school == 'newcastle' and i + 1 < len(lines):
                    more = lines[i + 1]
                    if more != 'OR' and re.fullmatch(r'[A-Z][a-zA-Z ]{2,32}', more):
                        title += ' ' + more
                yield code, title.rstrip('*')


def pdf_tables(school, path, url):
    import pdfplumber
    with pdfplumber.open(path) as pdf:
        if school == 'tu-delft':
            for row in pdf.pages[0].extract_table():
                for cell in row[1:]:
                    match = re.fullmatch(r'(CSE\d+[A-Z]?) (.+)', clean(cell or '').split(' Entry requirements:')[0])
                    if match:
                        yield match.groups()
        elif school == 'uq':
            for page in pdf.pages[3:]:
                for row in page.extract_table():
                    for code, name in ((row[2], row[3]), (row[5], row[6])):
                        if name and re.fullmatch(r'[A-Z]{4}\d{4}1?', code or '') and 'Course' not in name:
                            yield code[:8], name
        elif school == 'ntu-sg':
            page = int(url.split('#page=')[-1])
            if page not in (8, 12, 16, 20, 28, 32):
                raise ValueError('Select a degree chart from the 2025 CCDS brochure')
            for row in pdf.pages[page - 1].extract_table()[3:]:
                for cell in row[1:-1]:
                    for name in (cell or '').split('•')[1:]:
                        title = re.sub(r'^([A-Z]) ([a-z]{2})', r'\1\2', clean(name))
                        title = title.replace('A I for Society', 'AI for Society').replace('M PE ', 'MPE ')
                        if not re.match(r'(MPE|BDE|ICC|Elective|Specialisation|Major Prescribed)', title):
                            yield '', title
        elif school == 'leiden':
            for page in pdf.pages[19:21]:
                for table in page.extract_tables():
                    for row in table:
                        cells = [clean(t) for t in row if t and clean(t)]
                        if len(cells) == 4 and re.fullmatch(r'4[A-Z0-9]{9}', cells[3]):
                            yield cells[3], cells[0]
        elif school == 'tohoku':
            for page in pdf.pages[26:29]:
                for row in page.extract_table():
                    if len(row) == 7 and row[3] and (row[4] or '').isdigit():
                        yield '', row[3]
        elif school == 'osaka':
            page = int(url.split('#page=')[-1])
            if page not in (1, 2, 3):
                raise ValueError('Select one of the three 2024 IUPS degree charts')
            for row in pdf.pages[page - 1].extract_table()[2:]:
                for cell in row:
                    for part in re.split('[◎□◇☆]', cell or ''):
                        title, n = re.subn(r'\(\d+(?:\.\d+)?\)', '', part)
                        if n == 1 and not re.search(r'※| to \d|Each|[＊*]', title):
                            yield '', clean(title)


def bulletin(school, path):
    """Return (page, subject, code, title) for course headings in the archived catalogs."""
    if school == 'carleton':
        import pdfplumber
        with pdfplumber.open(path) as pdf:
            for number, page in enumerate(pdf.pages, 1):
                words = page.extract_words(extra_attrs=['fontname'])
                page.close()
                # Descriptions are normal weight. Instructor names may also be bold.
                for i, word in enumerate(words[:-2]):
                    if 'Bold' not in word['fontname'] or not re.fullmatch('[A-Z]{2,5}', word['text']):
                        continue
                    if not re.fullmatch(r'[1-4]\d{2}[A-Z]?', words[i + 1]['text']):
                        continue
                    title = []
                    for w in words[i + 2:]:
                        if 'Bold' not in w['fontname'] or w['top'] - word['top'] > 28:
                            break
                        title.append(w['text'])
                    if title:
                        code = word['text'] + ' ' + words[i + 1]['text']
                        yield number, word['text'], code, ' '.join(title)
    else:
        import pypdfium2
        with pypdfium2.PdfDocument(path) as pdf:
            for i in range(len(pdf)):
                page = pdf[i]
                width, height = page.get_size()
                content = page.get_textpage()
                for left in (0, width / 2):
                    column = content.get_text_bounded(left, 0, left + width / 2, height)
                    for line in column.splitlines():
                        match = re.fullmatch(r'([A-Z]{3,5})([1-4]\d{2}[A-Z]?) - (.+)', clean(line))
                        if match:
                            yield i + 1, match[1], match[1] + match[2], match[3]
                content.close()
                page.close()


def archived_courses(school, path, url):
    from urllib.parse import parse_qs, urlsplit
    filters = parse_qs(urlsplit(url).fragment)
    subject = filters.get('search', [None])[0]
    yield from subject_rows(bulletin(school, path), subject)


def subject_rows(rows, subject):
    for _, field, code, title in rows:
        if subject and field != subject:
            continue
        if re.search(r'\b(and|for|of|in|to|the|with|on|a|at|from|by|or|an|as|its|into)$|[:,-]$', title, re.I):
            continue
        yield code, title


def courses(school, path, url=""):
    if school == 'hkust':
        rows = hkust(path)
    elif school in ('tu-delft', 'uq', 'osaka', 'ntu-sg', 'leiden', 'tohoku'):
        rows = pdf_tables(school, path, url)
    elif school in ('trinity-college', 'carleton'):
        rows = archived_courses(school, path, url)
    elif school in PDF_ROWS:
        rows = pdf_courses(school, path, url)
    else:
        from lxml import html
        doc = html.fromstring(path.read_text(encoding='utf-8', errors='replace'))
        rows = extract(school, doc)
    return clean_rows(school, rows)


def clean_rows(school, rows):
    result = {}
    for code, name in rows:
        code, name = clean(code).removesuffix('[J]'), clean(name)
        name = re.split(r' \((?:or placement|must |required |students |taken |lab only|not required|if not taken)', name, flags=re.I)[0]
        name = re.split(r' \((?:Select one course|Writing Requirement:)', name, flags=re.I)[0]
        name = re.split(r' \((?:select (?:one|two) of|Offered every semester, students|Critical Tracking, must|BMGT490 is only|The student must)', name, flags=re.I)[0]
        if school == 'bu':
            name = re.sub(r'\s*\([\d.]+ units?\)[*^]*$', '', name)
            if re.fullmatch(r'\(.+\)', name):
                name = name[1:-1]
            if name.lower() in {'study abroad only', 'fall only', 'spring only'}:
                continue
        # These departmental pages mix undergraduate and graduate listings.
        if school in ('wesleyan', 'haverford', 'wake-forest') and re.search(r'[5-9]\d{2}[A-Z]*$', code):
            continue
        if re.search(r"^(?:Graduate (?:Engineering|Programming)|Master[’']s Thesis)|for Graduate Students", name, re.I):
            continue
        if school == 'stevens' and re.search(r'Elective [1-4]00 Level', name):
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
            records = courses(school, path, url)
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
    parser.add_argument('--source', default='', help='Original URL with page number for multi-program PDFs')
    args = parser.parse_args()
    if args.update:
        update(args.school, args.update, args.file)
    else:
        print(json.dumps(courses(args.school, args.file, args.source), ensure_ascii=False, indent=2))
