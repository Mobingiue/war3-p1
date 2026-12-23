import zipfile, json,sys,math,xml.etree.ElementTree as ET
from pathlib import Path
p=Path(__file__).parent
data=json.loads((p/'snapshot.json').read_text(encoding='utf8'))
data['newJobs']=json.loads((p/'characters.json').read_text(encoding='utf8'))
def check():
    z=zipfile.ZipFile(p/'始祖复苏职业更新提案-角色成长版.xlsx')
    assert z.testzip()==None
    def parse(part):return ET.fromstring(z.read('xl/'+part+'.xml'))
    ss=[''.join(i.itertext()) for i in parse('sharedStrings')]
    def cells(i):
        r={}
        for c in parse(f'worksheets/sheet{i}').iterfind('.//{*}c'):
            v=c.findtext('{*}v')
            assert c.get('t')!='e', c.attrib
            if v!=None:r[c.get('r')]=ss[int(v)] if c.get('t')=='s' else v if c.get('t')=='str' else float(v)
        return r
    a,b,c,d,e,f,g=map(cells, range(1,8))
    miss=1
    probs={}
    for idx,limit,hit in data['rolls']:
        probs[idx]=miss*hit/limit
        miss*=1-hit/limit
    probs={i:x/(1-miss) for i,x in probs.items()}
    assert a['C7']==135 and a['D7']==140
    for idx,name,*_ in data['list']+data['newJobs']:
        n=str(idx+6)
        assert f['B'+n]==idx and f['C'+n]==name
        assert math.isclose(f['E'+n],probs.get(idx,0))
        assert math.isclose(f['F'+n],1/140 if (idx>155 or probs[idx]>0 and idx!=151) else 0)
    assert math.isclose(f['E168'],1) and math.isclose(f['F168'],1)
    for i,(id,name,hp,rng,atk,dice,sides,cd,core) in enumerate(data['stats'],9):
        avg=atk+dice*(sides+1)/2
        assert d['B'+str(i)]==id and math.isclose(d['K'+str(i)],avg/cd)
        assert math.isclose(d['M'+str(i)],(avg+100)*1.8/cd) if core else d['M'+str(i)]=='不适用'
    assert all(b['B'+str(i)]==i+149 for i in range(7,13))
    for i,r in enumerate(data['newJobs']):
        assert b['C'+str(i+7)]==r[1] and b['D'+str(i+7)]==r[2]
        assert f['I'+str(i+162)]==r[3] and b['F'+str(i+7)]==r[3]
        assert b['F'+str(i+17)]==r[13] and b['F'+str(i+28)]==r[10]
        assert len(r[15])==3 and len(r[16])==4
        assert all(l<h for seq in [r[15],r[16]] for l,h in zip(seq,seq[1:]))
    print('PASS 7 sheets, 161 job IDs and rates, 31 attack estimates, 6 new roles')
check()
