import zipfile, json,sys,math,xml.etree.ElementTree as ET
from pathlib import Path
p=Path(__file__).parent
data=json.loads((p/'snapshot.json').read_text(encoding='utf8'))
data['newJobs']=json.loads((p/'characters.json').read_text(encoding='utf8'))
def check():
    z=zipfile.ZipFile(p/'始祖复苏职业更新提案-击杀成长版.xlsx')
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
    a,b,c,d,e,f,g,h,q=map(cells, range(1,10))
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
        assert b['F'+str(i+17)]==r[9] and b['F'+str(i+28)]==r[10]
        assert b['E'+str(i+7)]==r[9] and (r[13] is None or r[9]>r[13])
        assert b['E'+str(i+17)]==(r[13] or '每天一发')
        assert r[5] in f['H'+str(i+162)] and r[8] in f['H'+str(i+162)]
        assert b['G'+str(i+7)]==r[17] and b['H'+str(i+7)]==r[18]
        assert r[17] in f['H'+str(i+162)] and r[18] in f['H'+str(i+162)]
        for t in ('击杀纪录','击杀记录','打破纪录','刷新纪录','空之境界','约会大作战','妖精的尾巴','某科学','为美好的世界','《','侏罗纪','刷点','累计施法','技能等级','成长任务'):
            assert all(t not in x for x in r if isinstance(x,str))
    for k,(hp,atk,mana,frac,target) in zip('CDEF',[(200,0,100,1,200),(1200,24,300,1,1200),(1350,534,300,1,2500),(5000,1000,500,.5,25000)]):
        def verify(row,seq):
            for n,v in enumerate(seq,row):
                assert math.isclose(h[k+str(n)],v),(k,n,h[k+str(n)],v)
        verify(7,[hp,atk,mana,frac,mana*frac,target,.5])
        heal=min(.08*hp,.4*mana)
        ray=min(.8*mana+1.5*atk,4*mana)
        verify(18,[min(.35*hp+1.6*atk,1.1*hp),heal,min(.06*hp+.30*mana,.08*target,.5*target),
                   min(.2*hp+1.2*atk,.8*hp),ray,ray*.7,min(4*mana*frac,2400),min(550,250+mana*frac/2)])
        verify(29,[hp*.5,heal,heal/4,0])
    for n,r in enumerate(data['newJobs'],7):
        gain=min(r[20]*50,r[21])
        initial={'基础攻击':0,'生命上限':200,'法力上限':100}[r[19]]
        assert [q[col+str(n)] for col in 'BCDEFGHIJ']==[r[1],r[19],50,r[20],r[21],gain,initial,initial+gain,r[17]]
    for n,(before,after,d1,d2) in enumerate([(70,150,180,180),(16,28,'自身','自身'),(42,57,550,575),
                                            (40,160,300,325),(80,120,1000,1050),(400,800,300,350)],16):
        assert [q[col+str(n)] for col in 'DEFHI']==[before,after,after-before,d1,d2]
    for n in range(26,33):
        k,lost,hit=[q[col+str(n)] for col in 'BDH']
        maximum=min(300,100+2*k)
        cost=max(0,maximum-lost)
        back=min(hit*2,300-maximum) if cost else 0
        assert [q[col+str(n)] for col in 'CEFGIJ']==[maximum,cost,cost*4,250+cost/2 if cost else 0,back,maximum+back]
    print('PASS 9 sheets, 161 job IDs and rates, 31 attack estimates, 6 kill rules, 4 panel cases, 7 blast simulations')
check()
