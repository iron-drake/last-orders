#!/usr/bin/env python3
# joins the parts of the list into things.txt: every name stands for one thing only. A name that is the first one of a thing wins; otherwise the first list wins.
import glob,os,re,sys
here=os.path.dirname(os.path.abspath(__file__)); rows=[]; norm=lambda s:s.replace('\ufe0f','')
for p in [f'{here}/more.txt',*(f'{here}/mine/{n}.txt' for n in 'animals food people objects1 objects2 places'.split())]:
    if os.path.exists(p): rows+=[l.rstrip('\n').split('|') for l in open(p,encoding='utf8') if l.count('|')==12]
seen={}; out=[]
for r in rows:
    e=norm(r[0])
    if e in seen: # a second line for the same emoji only adds names
        seen[e][1]=','.join(dict.fromkeys(seen[e][1].split(',')+r[1].split(','))); continue
    seen[e]=r; out.append(r)
first={r[1].split(',')[0]:r for r in reversed(out)}; taken=set(); lost=[]
for r in out:
    keep=[]; r[12]=r[12].replace(' the player',' you').replace('the player ','you ')
    for n in r[1].split(','):
        n=n.strip().lower()
        if not n or n in taken or first.get(n,r) is not r: lost.append(n); continue
        taken.add(n); keep.append(n)
    r[1]=','.join(keep) or r[1].split(',')[0]
# the little sentence for several things: "slides past on its belly" becomes "slide past on their bellies"
NOUNS=set("afterwards always ankles arms as ashes backwards balls beans boots bus candles cheeks cherries circles coats consonants crumbs cups days degrees dishes directions doors ears eyes floors flowers focus forks friends gas glasses hands hats hills his holes holidays indoors its knees legs letters minutes months needles ones others pages pairs paws pills pockets questions robots sentences shoes signs_ socks soups spoons standards stars stories strips suspicious sweets teeth themselves things this times tips toes towards trousers upwards us vampires walls wheels windows wings wishes words years yes politely".split())
ADV='always|never|only|also|still|just|once|nearly|mostly|then|simply|suddenly|slowly|finally|already|almost|politely'
def verb(w):
    if w in NOUNS or not re.fullmatch(r"[a-z]+s|does|is|was|has",w) or w.endswith('ss'): return w
    if w in('is','was','has','does','goes'): return {'is':'are','was':'were','has':'have','does':'do','goes':'go'}[w]
    if w in('lies','ties'): return w[:-1]
    if re.search(r'[^aeiou]ies$',w): return w[:-3]+'y'
    if re.search(r'(ss|sh|ch|x|zz)es$',w): return w[:-2]
    return w[:-1]
# "it" is not always the thing itself. Here it means something else and stays:
KEEP=set("🏜️ 🔫+💨 💧+🔥 🐍 🐋 🌸 🍁 😱 👋 🧑‍🌾 🧑‍🚒 👷 💇 🏊 🏋️ 🏒 🧩 📖 💼 🦦 🎥 ☀️ 🔍 ✏️ 🖌️ 🌪️ 🔬 📱 🏹 🎮 💾 🦌 🌅 👸+❄️ 🐊 🕷️ 👾 🦭 🪳 🍵 🦴 ☯️ 🗺️ 🐒 🦧 🎺 👰 🔋 🦸 🧑‍💻 🔥+🍖".replace('\ufe0f','').split())
# here the object "it" is the thing itself
SELF=set("🪷 🍉 🍋 🥪 🧠 🏆 🥌 🎲 🧸 🖼️ 👜 🎩 🪖 🔊 🎸 💸 📦 🧲 ⛵ 🪭 👚 🧑‍🎄 🍣 ".replace('\ufe0f','').split())
FIX={l.split('|')[0].replace('\ufe0f',''):l.rstrip('\n').split('|')[1] for l in open(f'{here}/many.txt',encoding='utf8') if '|' in l}
def many(e,t):
    if e in FIX: return FIX[e]
    m=re.match(r"([A-Za-z']+)(.*)$",t,re.S); t=verb(m.group(1))+m.group(2)
    t=re.sub(rf"(\band (?:(?:{ADV}) )?|, (?!and )(?:(?:then|but) )?(?:(?:{ADV}) )?)([a-z]+)(?=[ ,.:]|$)",lambda x:x.group(1)+(verb(x.group(2)) if x.group(2) not in('others',) else x.group(2)),t)
    if e not in KEEP: t=re.sub(rf"\bit ((?:{ADV}) )?([a-z]+)\b",lambda x:'they '+(x.group(1) or '')+verb(x.group(2)) if re.fullmatch(r"[a-z]+s|can|could|will|would|had|might|may|must|should|says|looked|did|was|liked|came|won|itself",x.group(2)) and x.group(2)!='itself' else x.group(0),t)
    if e in SELF: t=re.sub(r"\bit\b(?! (?:is|was|does|has|can|says)\b)",'them',t)
    if not re.search(r"cat (?:hides|takes off|follows|has already put) .*\bits\b",t): t=re.sub(r"\bits\b",'their',t)
    t=re.sub(r"\bitself\b",'themselves',t); t=re.sub(r"\btheir (belly|head|hat|neck|tail|fin|chest|nose|horn|arm|mouth|lid|smile|bun|swamp|watch|throat)\b",lambda x:'their '+{'belly':'bellies','watch':'watches'}.get(x.group(1),x.group(1)+'s') if x.group(1) in('belly','head','hat','tail','nose','arm','mouth','lid','chest','fin') else x.group(0),t); return t
# what a thing is good for, usually more than one purpose: everybody in the story needs two different things
KIND={'food':'food','drink':'food throat','clothing':'style','light':'light','toy':'fun','instrument':'fun','animal':'company','person':'company','monster':'company','paper':'words','treasure':'honour','vehicle':'journey ride modern','machine':'modern','plant':'plant'}
MORE,LESS={},{}
for l in open(f'{here}/kinds.txt',encoding='utf8'):
    if l.startswith('#') or ':' not in l: continue
    k,_,es=l.partition(':'); to=LESS if k.startswith('not ') else MORE; k=k.replace('not ','').strip()
    for e in es.split(): to.setdefault(e.replace('\ufe0f',''),[]).append(k)
known={r[0].replace('\ufe0f','') for r in out}; print('kinds.txt names what is not in the list:',*[e for e in {**MORE,**LESS} if e not in known])
def kind(r):
    e=r[0].replace('\ufe0f',''); return '+'.join(k for k in dict.fromkeys(KIND.get(r[2],'').split()+MORE.get(e,[])) if k not in LESS.get(e,[])) or 'other'
for r in out: r.append(many(r[0].replace('\ufe0f',''),r[12])); r.append(kind(r))
# emojis that have no line of their own stand for the thing that is meant: the dog's face is a dog
byname={n:r[0] for r in out for n in r[1].split(',')}; alias=[]
for f in sorted(glob.glob(f'{here}/emojis/*.txt')):
    for l in open(f,encoding='utf8'):
        m=re.match(r'(\S+)  (.*?)  \((.*)\)$',l.rstrip('\n'))
        if not m or norm(m.group(1)) in seen: continue
        words=[re.sub(r' face$|^oncoming |^front-facing | with .*$','',m.group(2).lower()),m.group(2).lower(),*[t.strip().lower() for t in m.group(3).split(',')]]
        hit=next((w for w in words if w in byname),None)
        if hit: alias.append(f'{m.group(1)}={hit}')
open(f'{here}/alias.txt','w',encoding='utf8').write('\n'.join(alias)+'\n'); print(len(alias),'more emojis')
open(f'{here}/things.txt','w',encoding='utf8').write('\n'.join('|'.join(r) for r in out)+'\n')
print(len(out),'things,',len(taken),'names,',len(lost),'names given to another thing')
