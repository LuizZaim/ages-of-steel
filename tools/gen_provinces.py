#!/usr/bin/env python3
"""Gera as províncias dos países novos (Ásia, Oriente Médio, Américas, Islândia) e as acrescenta a provinces.js.

Fonte: Natural Earth (domínio público): fronteiras de países 50m e cidades 10m (nomes das províncias = maior cidade dentro dela).
Uso:  python3 tools/gen_provinces.py [pasta_de_cache]      (baixa os dados na primeira vez; precisa de shapely e numpy)
O script parte de tools/provinces.base.js (as 374 províncias originais da Europa) e grava provinces.js.
"""
import json, math, os, sys, urllib.request
import numpy as np
import shapely
from shapely.geometry import shape, mapping, Point, MultiPoint, Polygon, MultiPolygon, box
from shapely.ops import unary_union
from shapely import affinity, STRtree
from shapely.geometry.polygon import orient

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = sys.argv[1] if len(sys.argv) > 1 else '/tmp/ne'
os.makedirs(CACHE, exist_ok=True)
RAW = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
def get(name):
    p = os.path.join(CACHE, name)
    if not os.path.exists(p):
        req = urllib.request.Request(RAW + name, headers={'User-Agent': 'AgesOfSteelGame/1.0'})
        open(p, 'wb').write(urllib.request.urlopen(req, timeout=120).read())
    return json.load(open(p, encoding='utf-8'))

# (rótulo do dono no mapa, países Natural Earth, nº de províncias, só o que está fora das províncias antigas?)
GROUPS = [
 ('USSR',                ['Russia','Kazakhstan','Uzbekistan','Turkmenistan','Kyrgyzstan','Tajikistan','Georgia','Armenia','Azerbaijan'], 64, True),
 ('Mongolia',            ['Mongolia'], 4, False),
 ('Japan',               ['Japan'], 8, False),
 ('Korea',               ['South Korea','North Korea'], 3, False),
 ('Taiwan',              ['Taiwan'], 1, False),
 ('China',               ['China'], 40, False),
 ('Thailand',            ['Thailand'], 4, False),
 ('Afghanistan',         ['Afghanistan'], 3, False),
 ('Iran',                ['Iran'], 6, False),
 ('Saudi Arabia',        ['Saudi Arabia'], 4, False),
 ('Iraq',                ['Iraq'], 3, False),
 ('French Levant',       ['Syria','Lebanon'], 2, False),
 ('British Mandates',    ['Israel','Palestine','Jordan'], 2, False),
 ('British India',       ['India','Pakistan','Bangladesh','Nepal','Bhutan','Sri Lanka'], 14, False),
 ('Burma',               ['Myanmar'], 4, False),
 ('Malaya',              ['Malaysia','Brunei','Singapore'], 3, False),
 ('Indochina',           ['Vietnam','Laos','Cambodia'], 5, False),
 ('Dutch East Indies',   ['Indonesia','Timor-Leste'], 8, False),
 ('Philippines',         ['Philippines'], 4, False),
 ('Australia',           ['Australia','Papua New Guinea'], 6, False),
 ('United States',       ['United States of America'], 14, False),
 ('Canada',              ['Canada'], 8, False),
 ('Mexico',              ['Mexico'], 5, False),
 ('Brazil',              ['Brazil'], 8, False),
 ('Argentina',           ['Argentina'], 5, False),
 ('Chile',               ['Chile'], 3, False),
 ('Colombia',            ['Colombia'], 3, False),
 ('Peru',                ['Peru'], 3, False),
 ('Venezuela',           ['Venezuela'], 3, False),
 ('Paraguay',            ['Paraguay'], 2, False),
 ('Bolivia',             ['Bolivia'], 3, False),
 ('Uruguay',             ['Uruguay'], 1, False),
 ('Ecuador',             ['Ecuador'], 2, False),
 ('British Guiana',      ['Guyana'], 1, False),
 ('Dutch Guiana',        ['Suriname'], 1, False),
 ('French Guiana',       ['France:Guiana'], 1, False),
 ('Guatemala',           ['Guatemala'], 1, False),
 ('El Salvador',         ['El Salvador'], 1, False),
 ('Honduras',            ['Honduras'], 1, False),
 ('Nicaragua',           ['Nicaragua'], 1, False),
 ('Costa Rica',          ['Costa Rica'], 1, False),
 ('Panama',              ['Panama'], 1, False),
 ('Cuba',                ['Cuba'], 2, False),
 ('Haiti',               ['Haiti'], 1, False),
 ('Dominican Republic',  ['Dominican Republic'], 1, False),
 ('British Caribbean',   ['Belize','Jamaica','The Bahamas','Trinidad and Tobago','Barbados'], 5, False),
 ('Greenland',            ['Greenland'], 2, False),
 ('New Zealand',          ['New Zealand'], 2, False),
 ('British Arabia',      ['Yemen','Oman','United Arab Emirates','Kuwait','Qatar','Bahrain'], 4, False),
 ('Cyprus',              ['Cyprus'], 1, False),
 ('Spanish Guinea',      ['Equatorial Guinea'], 1, False),
 ('Iceland',             ['Iceland'], 1, False),
 # África da Segunda Guerra: Norte da África, Chifre, África Oriental/Ocidental, Madagascar, África do Sul
 ('French Morocco',      ['Morocco','Western Sahara'], 5, False),
 ('French Algeria',      ['Algeria'], 9, False),
 ('French Tunisia',      ['Tunisia'], 2, False),
 ('Libya',               ['Libya'], 7, False),
 ('British Egypt',       ['Egypt'], 5, False),
 ('Italian East Africa', ['Ethiopia','Eritrea','Somalia','Somaliland','Djibouti'], 9, False),
 ('British East Africa', ['Sudan','South Sudan','Kenya','Uganda','Tanzania'], 13, False),
 ('French West Africa',  ['Senegal','Mali','Mauritania','Niger','Guinea','Ivory Coast','Burkina Faso','Benin','Gambia','Guinea-Bissau'], 14, False),
 ('French Equatorial Africa', ['Chad','Central African Republic','Gabon','Republic of the Congo','Cameroon'], 8, False),
 ('Madagascar',          ['Madagascar'], 2, False),
 ('British West Africa', ['Nigeria','Ghana','Sierra Leone','Liberia'], 6, False),
 ('Belgian Congo',       ['Democratic Republic of the Congo','Rwanda','Burundi'], 8, False),
 ('Portuguese Africa',   ['Angola','Mozambique'], 7, False),
 ('British Rhodesia',    ['Zimbabwe','Zambia','Malawi'], 4, False),
 ('South Africa',        ['South Africa','Namibia','Botswana','Lesotho','eSwatini'], 8, False),
]
KX, KY, PIV = 1.0, 1.0, (15, 36)  # África no tamanho e na posição reais, como num mapa-múndi (use <1 para reduzir só o sul, mantendo a costa norte)
def tf_xy(a):
    a = np.asarray(a, dtype=float); lat = a[:, 1]
    t = np.clip((34 - lat) / 34, 0, 1); t = t * t * (3 - 2 * t)
    kx = 1 + (KX - 1) * t; ky = 1 + (KY - 1) * t
    return np.stack([PIV[0] + (a[:, 0] - PIV[0]) * kx, PIV[1] + (lat - PIV[1]) * ky], axis=1)
def tf_pt(x, y):
    r = tf_xy([[x, y]])[0]; return float(r[0]), float(r[1])
AFRICA = {'Spanish Guinea','French Morocco','French Algeria','French Tunisia','Libya','British Egypt','Italian East Africa','British East Africa','French West Africa','French Equatorial Africa','Madagascar','British West Africa','Belgian Congo','Portuguese Africa','British Rhodesia','South Africa'}
COLONIAL = (AFRICA - {'South Africa'}) | {'British Arabia','Cyprus','British India','Burma','Malaya','Indochina','Dutch East Indies','French Levant','British Mandates','British Guiana','Dutch Guiana','French Guiana','British Caribbean'}
# A China de 1939: Manchúria e litoral norte ocupados pelo Japão (regra pelo centro da província: lon, lat)
def china_owner(c):
    lon, lat = c
    if lat >= 40 and lon >= 119: return 'Manchukuo'          # Manchúria (Japão)
    if lat >= 33 and lon >= 115.5 and lat < 40.5: return 'Japanese China'  # Pequim-Tianjin, Shandong, norte de Jiangsu
    if 29.5 <= lat < 33 and lon >= 118: return 'Japanese China'  # Xangai e Nanquim (baixo Yangtzé)
    return 'China'

base = open(os.path.join(ROOT, 'tools', 'provinces.base.js'), encoding='utf-8').read()
BASE = json.loads(base[base.index('{'):base.rindex('}') + 1])
feats = BASE['features']
# correção do mapa antigo: a província de Odessa era da Romênia, mas em 1939 pertencia à URSS
for _f in feats:
    if _f['properties']['name'] == 'Odessa': _f['properties']['owner'] = 'USSR'
old_geoms = [shape(f['geometry']) for f in feats]
old_union = unary_union([g.buffer(0.03) for g in old_geoms])

adm0 = get('ne_50m_admin_0_countries.geojson')['features']
byname = {}
for f in adm0:
    for k in ('NAME', 'NAME_LONG', 'ADMIN'):
        byname[f['properties'][k]] = f
cities = get('ne_10m_populated_places_simple.geojson')['features']
CP = [(Point(c['geometry']['coordinates']), c['properties']['name'], c['properties']['pop_max'] or 0) for c in cities]
ctree = STRtree([p for p, _, _ in CP])
CPA = [Point(*tf_pt(p.x, p.y)) for p, _, _ in CP]  # cidades no espaço já encolhido (para nomear as províncias da África)
ctreeA = STRtree(CPA)

def country_geom(names):
    gs = []
    for n in names:
        if n == 'France:Guiana':  # Guiana Francesa: o polígono sul-americano da França
            ff = byname.get('France')
            for pg in (shape(ff['geometry']).geoms if ff else []):
                if pg.centroid.x < -40 and pg.centroid.y < 10: gs.append(pg.buffer(0))
            continue
        f = byname.get(n)
        if not f: print('  (sem dados:', n, ')'); continue
        gs.append(shape(f['geometry']).buffer(0))
    return unary_union(gs)

def kmeans(pts, k, seed=7, it=40):
    rng = np.random.default_rng(seed)
    c = pts[rng.choice(len(pts), k, replace=False)]
    for _ in range(it):
        d = ((pts[:, None, :] - c[None, :, :]) ** 2).sum(-1); a = d.argmin(1)
        for i in range(k):
            m = pts[a == i]
            if len(m): c[i] = m.mean(0)
    return c

def split(geom, k, seed=7):
    """Divide a geometria em k células de Voronoi (em lon/lat achatado pelo cosseno da latitude)."""
    if k <= 1: return [geom]
    lat0 = geom.centroid.y; sx = math.cos(math.radians(max(-70, min(70, lat0))))
    g = affinity.scale(geom, sx, 1, origin=(0, 0))
    rng = np.random.default_rng(seed); minx, miny, maxx, maxy = g.bounds; pts = []
    area = g.area; n = 0
    while len(pts) < 4000 and n < 400000:
        xs = rng.uniform(minx, maxx, 4000); ys = rng.uniform(miny, maxy, 4000); n += 4000
        pts += [(x, y) for x, y in zip(xs, ys) if shapely.contains_xy(g, x, y)]
    pts = np.array(pts[:4000]); cs = kmeans(pts, k, seed)
    vor = shapely.voronoi_polygons(MultiPoint([tuple(c) for c in cs]), extend_to=box(minx - 5, miny - 5, maxx + 5, maxy + 5))
    out = []
    def warp(xy):
        x, y = xy[:, 0], xy[:, 1]
        dx = .22 * np.sin(y * 2.1 + x * .9) + .12 * np.sin(y * 5.3 - x * 3.1 + 1.7)
        dy = .22 * np.sin(x * 2.3 - y * 1.1 + .6) + .12 * np.sin(x * 5.1 + y * 3.7)
        return np.stack([x + dx, y + dy], axis=1)
    for cell in vor.geoms:
        cell = shapely.transform(shapely.segmentize(cell, 0.25), warp)
        part = g.intersection(cell.buffer(0))
        if part.is_empty: continue
        out.append(affinity.scale(part, 1 / sx, 1, origin=(0, 0)))
    return out

def clean(g, minarea):
    if g.geom_type == 'Polygon': parts = [g]
    else: parts = [p for p in getattr(g, 'geoms', []) if p.geom_type == 'Polygon']
    parts = [p for p in parts if p.area >= minarea]
    return unary_union(parts) if parts else None

# 1) geometria de cada grupo, com cobertura simplificada em conjunto (fronteiras de países vizinhos coincidem)
geoms = []
for label, names, k, clip in GROUPS:
    g = country_geom(names)
    if clip: g = g.difference(old_union)
    if label in AFRICA: g = shapely.transform(shapely.segmentize(g, 0.4), tf_xy)  # África reduzida só no sul (era irrealmente grande no mapa)
    if label == 'USSR': g = unary_union([q for q in (g.geoms if hasattr(g, 'geoms') else [g]) if q.centroid.x > 0])  # descarta a ponta da Tchukotka além de 180°
    geoms.append(g)
try:
    simp = list(shapely.coverage_simplify(np.array(geoms, dtype=object), 0.035))
except Exception as e:
    print('coverage_simplify falhou, usando simplify por país:', e); simp = [g.simplify(0.035) for g in geoms]

newf = []; nid = len(feats); used = set(f['properties']['name'] for f in feats)
report = []
for (label, names, k, clip), g in zip(GROUPS, simp):
    k = k if k <= 1 else (k + 1 if k == 2 else round(k * 2))  # densidade parecida com a da Europa
    if label in AFRICA and k > 2: k = round(k * 1.3)  # a África tinha províncias maiores que as das outras regiões
    g = clean(g.buffer(0), 0.4 if clip else 0.05)
    if g is None: print('vazio', label); continue
    cells = split(g, k)
    for cell in cells:
        cell = clean(cell.buffer(0), 0.02)
        if cell is None: continue
        isA = label in AFRICA
        hits = (ctreeA if isA else ctree).query(cell, predicate='contains')
        best = max(hits, key=lambda i: CP[i][2]) if len(hits) else None
        if best is not None: nm, ptu = CP[best][1], list(CP[best][0].coords[0]); pt = list(CPA[best].coords[0]) if isA else ptu
        else:
            rp = max(cell.geoms, key=lambda p: p.area).representative_point() if cell.geom_type == 'MultiPolygon' else cell.representative_point()
            near = (ctreeA if isA else ctree).nearest(rp); nm = CP[near][1]; ptu = list(CP[near][0].coords[0]); pt = [rp.x, rp.y]
        base_nm = nm; i = 2
        while nm in used: nm = f'{base_nm} {i}'; i += 1
        used.add(nm)
        pt = [round(pt[0], 2), round(pt[1], 2)]; ptu = [round(ptu[0], 2), round(ptu[1], 2)]
        owner, core = label, None
        if label == 'China':
            core = 'China'; owner = china_owner(pt)
        poly = cell if cell.geom_type == 'MultiPolygon' else MultiPolygon([cell])
        polys = [orient(p, sign=-1.0) for p in poly.geoms]
        flat = []
        for p in polys:
            q = shapely.set_precision(p, 0.01)
            flat += [x for x in (q.geoms if hasattr(q, 'geoms') else [q]) if x.geom_type == 'Polygon' and not x.is_empty and x.area > 0]
        polys = flat
        if not polys: continue
        geom = MultiPolygon(polys) if len(polys) > 1 else polys[0]
        cn = None; ppt = Point(ptu)
        for n_ in names:
            ff = byname.get(n_)
            if ff and shape(ff['geometry']).buffer(0).contains(ppt): cn = n_; break
        if cn is None and len(names) == 1: cn = names[0]
        props = {'name': nm, 'owner': owner, 'gid': f'{label}|{nid}', 'id': nid, 'nb': [], 'c': pt}
        if cn: props['cn'] = cn
        if isA: props['u'] = ptu
        if label in COLONIAL: props['col'] = 1
        if core: props['core'] = core
        pm = CP[best][2] if best is not None else 0
        props['tier'] = 'grande' if pm >= 9e6 else 'media' if pm >= 3e6 else 'peq'
        newf.append({'type': 'Feature', 'properties': props, 'geometry': mapping(geom)})
        nid += 1
    report.append((label, len([f for f in newf if f['properties']['gid'].startswith(label + '|')])))

# 2) vizinhança: novas × todas (tolerância para fronteiras de fontes diferentes)
allg = old_geoms + [shape(f['geometry']) for f in newf]
tree = STRtree(allg); TOL = 0.12
for idx, f in enumerate(newf):
    gi = len(old_geoms) + idx; g = allg[gi]
    for j in tree.query(g.buffer(TOL)):
        j = int(j)
        if j == gi: continue
        if g.distance(allg[j]) <= TOL:
            allf = (feats + newf)
            a, b = allf[gi]['properties'], allf[j]['properties']
            if j not in a['nb']: a['nb'].append(j)
            if gi not in b['nb']: b['nb'].append(gi)
# a África encolhida perdeu o contato com o Oriente Médio: liga o Egito (Sinai) à Palestina por terra
allf0 = feats + newf
eg = [i for i, f in enumerate(allf0) if f['properties'].get('gid', '').startswith('British Egypt|')]
pl = [i for i, f in enumerate(allf0) if f['properties'].get('gid', '').startswith('British Mandates|')]
if eg and pl:
    _a, _b = min(((a, b) for a in eg for b in pl), key=lambda ab: shape(allf0[ab[0]]['geometry']).distance(shape(allf0[ab[1]]['geometry'])))
    allf0[_a]['properties']['nb'].append(_b); allf0[_b]['properties']['nb'].append(_a)
for f in feats + newf: f['properties']['nb'] = sorted(set(f['properties']['nb']))
BASE['features'] = feats + newf
out = 'window.PROVINCES=' + json.dumps(BASE, separators=(',', ':'), ensure_ascii=False) + ';\n'
open(os.path.join(ROOT, 'provinces.js'), 'w', encoding='utf-8').write(out)
print(len(feats), '+', len(newf), '=', len(BASE['features']), 'províncias;', len(out) // 1024, 'KB')
for r in report: print('  ', r)
