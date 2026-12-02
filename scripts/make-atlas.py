"""Build compact WGS84 geometry from Natural Earth 1:50m public-domain data."""
from pathlib import Path
import json
import urllib.request

BOX = (70, -12, 153, 65)
BASE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/"

def clip(poly):
    src=[p[:2] for p in poly]
    for axis,bound,positive in [(0,BOX[0],1),(0,BOX[2],-1),(1,BOX[1],1),(1,BOX[3],-1)]:
        if not src: break
        out=[]
        prev=src[-1]
        def inside(p): return (p[axis]-bound)*positive>=0
        for cur in src:
            if inside(cur)!=inside(prev):
                t=(bound-prev[axis])/(cur[axis]-prev[axis])
                out.append([prev[i]+(cur[i]-prev[i])*t for i in [0,1]])
            if inside(cur): out.append(cur)
            prev=cur
        src=out
    return src

def keep(line):
    return any(BOX[0]<p[0]<BOX[2] and BOX[1]<p[1]<BOX[3] for p in line)

def roundline(points):
    return [[round(n,4) for n in p[:2]] for p in points]

def load(name):
    with urllib.request.urlopen(BASE + name + ".geojson",timeout=25) as f:
        return json.load(f)["features"]

def polys(name):
    out=[]
    for feature in load(name):
        g=feature["geometry"]
        for poly in g["coordinates"] if g["type"]=="MultiPolygon" else [g["coordinates"]]:
            ring=clip(poly[0])
            if len(ring)>=4 and abs(sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(ring,ring[1:]+ring[:1])))>.001:
                out.append([roundline(ring)]+[roundline(r) for hole in poly[1:] if len(r:=clip(hole))>=4])
    return out

def lines(name):
    result=[]
    for f in load(name):
        g=f["geometry"]
        for l in g["coordinates"] if g["type"]=="MultiLineString" else [g["coordinates"]]:
            if keep(l): result.append(roundline(l))
    return result

out={"land":polys("ne_50m_land"),"lakes":polys("ne_50m_lakes"),"rivers":lines("ne_50m_rivers_lake_centerlines")}
path=Path(__file__).resolve().parents[1]/"src"/"data"/"atlas.json"
path.write_text(json.dumps(out,separators=(",",":")),encoding="utf-8")
print({k:len(v) for k,v in out.items()},path.stat().st_size)
