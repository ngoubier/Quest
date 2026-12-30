"""Usage : python3 tools/build-lettres.py (pip install fonttools brotli)"""
import json,os,re
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
here=os.path.dirname(os.path.abspath(__file__));f=TTFont(here+'/../game/fonts/fredoka-600.woff2');gs=f.getGlyphSet();cm=f.getBestCmap();U=f['head'].unitsPerEm
class P(BasePen):
    def __init__(s,g):super().__init__(g);s.o=[]
    def n(s,*p):return [round(v/U,4) for q in p for v in q]
    def _moveTo(s,p):s.o.append(['M']+s.n(p))
    def _lineTo(s,p):s.o.append(['L']+s.n(p))
    def _qCurveToOne(s,a,b):s.o.append(['Q']+s.n(a,b))
    def _curveToOne(s,a,b,c):s.o.append(['C']+s.n(a,b,c))
LETTRES = ''.join(re.findall(r"name: '([^']+)'", open(here+'/../game/data/pancartes.js').read().split('NEAR_SIGNS')[0]))  # les noms des pancartes de toit
out={}
for c in sorted(set(LETTRES)):
    g=gs[cm[ord(c)]];p=P(gs);g.draw(p);out[c]=[round(g.width/U,4),p.o]
open(here+'/../game/vue3d/lettres.js','w').write('// Contours des lettres de Fredoka, en em. Fait par tools/build-lettres.py : le relancer après avoir changé un nom de ROOF_SIGNS.\nexport const LETTRES = '+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n');print(len(out))
