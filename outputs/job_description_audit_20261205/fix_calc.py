from pathlib import Path
from zipfile import ZipFile
from tempfile import NamedTemporaryFile
import os
import re

p = Path(__file__).with_name('侏罗纪公园职业特色与描述审查.xlsx')
with ZipFile(p) as z:
    parts = {n: z.read(n) for n in z.namelist()}
name = 'xl/workbook.xml'
xml = parts[name]
tag = b'<x:calcPr calcMode="autoNoTable" fullCalcOnLoad="1" iterate="1" iterateCount="100" iterateDelta="0.001"/>'
if b'<x:calcPr' in xml:
    xml, count = re.subn(rb'<x:calcPr\b[^>]*/>', tag, xml)
    assert count == 1, count
else:
    assert b'</x:workbook>' in xml
    xml = xml.replace(b'</x:workbook>', tag + b'</x:workbook>')
parts[name] = xml
styles = parts['xl/styles.xml']
assert b'<x:name val="Carlito"' in styles
parts['xl/styles.xml'] = styles.replace(b'<x:name val="Carlito"', b'<x:name val="Helvetica Neue"')
theme = parts['xl/theme/theme1.xml']
assert b'<a:latin typeface="Calibri Light"' in theme and b'<a:latin typeface="Calibri"' in theme
theme = theme.replace(b'<a:latin typeface="Calibri Light"', b'<a:latin typeface="Helvetica Neue"').replace(b'<a:latin typeface="Calibri"', b'<a:latin typeface="Helvetica Neue"')
parts['xl/theme/theme1.xml'] = theme
with NamedTemporaryFile(dir=p.parent, suffix='.xlsx', delete=False) as tmp:
    tmp_name = Path(tmp.name)
with ZipFile(tmp_name, 'w') as z:
    for n, data in parts.items():
        z.writestr(n, data)
os.replace(tmp_name, p)
print(p)
