from pathlib import Path
import json,zipfile,struct,os,re
from xml.sax.saxutils import quoteattr
import xml.etree.ElementTree as ET
p=Path(__file__).parent
book=p/'始祖复苏职业更新提案-角色数值版.xlsx'
roles=json.loads((p/'characters.json').read_text(encoding='utf8'))
ns='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
rels='<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
links='<x:hyperlinks xmlns:r="'+ns+'">'
for i,role in enumerate(roles,1):
    rels+=f'<Relationship Id="rId{i}" Target={quoteattr(role[12])} Type="{ns}/hyperlink" TargetMode="External"/>'
    links+=f'<x:hyperlink ref="I{27+i}" r:id="rId{i}"/>'
rels+='</Relationships>'
links+='</x:hyperlinks>'
name='xl/worksheets/_rels/sheet2.xml.rels'
sheet='xl/worksheets/sheet2.xml'
with zipfile.ZipFile(book) as z,zipfile.ZipFile(book.with_suffix('.tmp'),'w',zipfile.ZIP_DEFLATED) as w:
    for item in z.infolist():
        if item.filename==name:
            assert z.read(name).decode()==rels
            continue
        content=z.read(item)
        if item.filename==sheet:
            text=content.decode()
            if '<x:hyperlinks' not in text:
                text,n=re.subn(r'(?=<x:(?:printOptions|pageMargins|pageSetup|drawing)\b|</x:worksheet>)',lambda m:links,text,count=1)
                assert n==1
            ET.fromstring(text)
            content=text.encode()
        w.writestr(item,content)
    w.writestr(name,rels)
os.replace(book.with_suffix('.tmp'),book)
with zipfile.ZipFile(book) as z:
    assert [el.attrib['Target'] for el in ET.fromstring(z.read(name))]==[r[12] for r in roles]
    assert [el.attrib['ref'] for el in ET.fromstring(z.read(sheet)).iterfind('.//{*}hyperlink')]==['I'+str(i) for i in range(28,34)]
folder=p/'特效素材'
index=json.loads((folder/'资源清单.json').read_text(encoding='utf8'))
assert set(i['model'] for i in index)==set(m.split(chr(92))[-1] for r in roles for m in r[11])
paths=set()
for item in index:
    paths.add(item['model'])
    paths.update(item['assets'])
target=p/'六人职业特效素材.zip'
if not target.exists():
    with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED) as z:
        z.write(folder/'资源清单.json','资源清单.json')
        for fn in sorted(paths):
            z.write(folder/'JPFX'/fn,'JPFX/'+fn)
with zipfile.ZipFile(target) as z:
    assert z.testzip()==None
    refs=set()
    for item in index:
        data=z.read('JPFX/'+item['model'])
        assert data[:4]==b'MDLX'
        off=4
        while off<len(data):
            key,n=struct.unpack_from('<4sI',data,off)
            off+=8
            if key==b'TEXS':
                for pos in range(off,off+n,268):
                    path=data[pos+4:pos+264].split(b'\x00')[0].decode().replace(chr(92),'/')
                    if path:
                        assert z.read(path)[:4] in (b'BLP1',b'BLP2')
                        refs.add(path)
            off+=n
        assert off==len(data)
    assert len(refs)+len(index)==len(paths)
    print(len(index),'models',len(refs),'textures',target.stat().st_size,'bytes')
