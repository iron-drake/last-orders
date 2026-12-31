#!/usr/bin/env python3
# checks one or more lists of things: python3 check.py things/animals.txt [emojis/animals.txt]
import sys,re,collections
V={'sort':'animal person monster food drink plant vehicle tool weapon boom instrument toy clothing furniture building nature light paper treasure machine feeling other'.split(),'size':list('12345'),'moves':'walks hops flies floats crawls rolls swims stays'.split(),'out':['over','under','air','door','-'],'in':['up','through','-'],'bell':['y','-'],'wolf':['l','f','-'],'ghost':['l','f','-'],'wind':['l','f','-'],'year':['l','f','-']}
F='emoji names sort size moves out in bell wolf ghost wind year does'.split(); norm=lambda s:s.replace('\ufe0f','')
rows,bad=[],0; path=sys.argv[1]
for n,l in enumerate(open(path,encoding='utf8'),1):
    l=l.rstrip('\n')
    if not l.strip(): continue
    p=l.split('|')
    if len(p)!=13: print(f'line {n}: {len(p)} fields instead of 13: {l[:80]}'); bad+=1; continue
    r=dict(zip(F,p)); rows.append(r)
    for k,ok in V.items():
        if r[k] not in ok: print(f'line {n} {r["emoji"]}: {k} is "{r[k]}"'); bad+=1
    names=[x for x in r['names'].split(',')]
    if any(x!=x.strip() or not x or x!=x.lower() for x in names): print(f'line {n} {r["emoji"]}: names must be lower case, without empty ones or spaces around commas'); bad+=1
    if len(names)<3: print(f'line {n} {r["emoji"]}: only {len(names)} names'); bad+=1
    w=len(r['does'].split())
    if not 3<=w<=11: print(f'line {n} {r["emoji"]}: "does" has {w} words'); bad+=1
if len(sys.argv)>2:
    want=[l.split('  ')[0] for l in open(sys.argv[2],encoding='utf8') if l.strip()]; have={norm(r['emoji']) for r in rows}; miss=[e for e in want if norm(e) not in have]; print('missing emojis:',len(miss),' '.join(miss))
c=collections.Counter(x for r in rows for x in r['names'].split(',')); twice=[k for k,v in c.items() if v>1]; print('names used for two emojis:',len(twice),', '.join(twice[:60]))
d=collections.Counter(r['does'] for r in rows); print('same "does" twice:',[k for k,v in d.items() if v>1])
print(len(rows),'things,',len(c),'names,',bad,'faults')
for k in ('out','in','bell','wolf','ghost','wind','year'): t=collections.Counter(r[k] for r in rows); print(f'  {k:6}',' '.join(f'{a} {100*b//max(1,len(rows))}%' for a,b in t.most_common()))
