# picks the emojis that can be a thing in the game, out of emojibase-data (MIT), and splits them into parts for labelling
import json,re,sys,os
src,out=sys.argv[1],sys.argv[2]; d=json.load(open(src)); G={0:'smileys',1:'people',3:'nature',4:'food',5:'travel',6:'activities',7:'objects',8:'symbols',9:'flags'}
faces='😀 😂 😢 😡 😱 😴 🤒 🥶 🥵 😍 🤗 🤫 🤔 🤩 😇 😈 👿 💀 ☠️ 💩 🤡 👹 👺 👻 👽️ 👽 👾 🤖 😺 🙀 🙈 💌 💘 💔 ❤️ ❤️‍🔥 💣️ 💣 💥 💫 💤 💬 💭 💦 💨 🕳️ 💯 💋 💢'.split()
people='👋 ✋ 👊 👏 🙏 🤝 👍️ 👍 👎 ✍️ 💅 🤳 💪 🦾 🦿 🦵 🦶 👂️ 👂 👃 🧠 🫀 🫁 🦷 🦴 👀 👁️ 👅 👄 👶 🧒 👦 👧 🧑 👱 👨 🧔 👩 🧓 👴 👵 👮 🕵️ 💂 🥷 👷 🫅 🤴 👸 👳 🧕 🤵 👰 🤰 🤱 👼 🎅 🤶 🧑‍🎄 🦸 🦹 🧙 🧚 🧛 🧜 🧝 🧞 🧟 🧌 💆 💇 🚶 🧍 🏃 💃 🕺 🕴️ 👯 🧖 🧗 🤺 🏇 ⛷️ 🏂️ 🏂 🏌️ 🏄️ 🏄 🚣 🏊️ 🏊 ⛹️ 🏋️ 🚴 🤸 🤼 🤹 🧘 🛀 🛌 👭 👫 👬 💏 💑 👪️ 👪 🗣️ 👤 👥 🫂 👣 🧑‍⚕️ 🧑‍🎓 🧑‍🏫 🧑‍⚖️ 🧑‍🌾 🧑‍🍳 🧑‍🔧 🧑‍🏭 🧑‍💼 🧑‍🔬 🧑‍💻 🧑‍🎤 🧑‍🎨 🧑‍✈️ 🧑‍🚀 🧑‍🚒'.split()
symbols='⚠️ ♻️ ❓️ ❓ ❗️ ❗ ♾️ 🔞x ☮️ ✝️ ☯️ ⚛️'.split(); flags='🏁 🚩 🏴‍☠️ 🏳️ 🏳️‍🌈'.split()
moons='🌑 🌒 🌓 🌔 🌖 🌗 🌘'.split(); norm=lambda s:s.replace('\ufe0f','')
S=lambda L:{norm(x) for x in L}; F,P,Y,X,M=S(faces),S(people),S(symbols),S(flags),S(moons); parts={k:[] for k in ('animals','food','places','objects1','objects2','people')}
for x in d:
    e,g,v=x['emoji'],x.get('group'),x.get('version') or 0; n=norm(e)
    if v>16 or g is None or g==2: continue
    ok={0:n in F,1:n in P,3:True,4:True,5:not re.search(r"o.clock|thirty|clock face",x['label']) and n not in M,6:True,7:True,8:n in Y,9:n in X}[g]
    if not ok: continue
    line=f"{e}  {x['label']}  ({', '.join(x.get('tags') or [])})"
    parts['animals' if g==3 else 'food' if g==4 else 'places' if g==5 else 'people' if g in(0,1,8,9) else 'objects1' if g==6 or len(parts['objects1'])<165 else 'objects2'].append(line)
os.makedirs(out,exist_ok=True)
for k,L in parts.items(): open(f'{out}/{k}.txt','w').write('\n'.join(L)+'\n'); print(k,len(L))
print('all',sum(map(len,parts.values())))
