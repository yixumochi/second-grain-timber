"""Rebuild Second Grain's three editable plates from the checked-in records.
Run with Python 3.9+ from anywhere. No dependencies or remote requests.
"""
import json
import math
from collections import Counter, defaultdict
from pathlib import Path
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'portfolio' / 'svgs'
INK, BLUE, PAPER = '#1c2420', '#0033ff', '#faf9f4'
GREY, RULE = '#505d58', '#b8c1bb'
TAN, SAGE, CLAY = '#d4b590', '#acc3bc', '#e6c6ae'


def read(name):
    return json.loads((ROOT / name).read_text(encoding='utf-8'))


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


def fmt(x):
    return f'{x:.3f}'.rstrip('0').rstrip('.') if isinstance(x, float) else str(x)


def tag(parent, name, **attrs):
    return ET.SubElement(parent, name, {k.replace('_', '-'): fmt(v) for k, v in attrs.items()})


def group(parent, name):
    return tag(parent, 'g', id=name)


def text(g, x, y, value, size=17, color=INK, bold=False, align='start', tracking=0):
    t = tag(g, 'text', x=x, y=y, fill=color, font_size=size, text_anchor=align,
            font_weight=700 if bold else 400, letter_spacing=tracking)
    t.text = value
    return t


def line(g, x, y, a, b, color=RULE, width=1, dash=None):
    e = tag(g, 'line', x1=x, y1=y, x2=a, y2=b, stroke=color, stroke_width=width)
    if dash:
        e.set('stroke-dasharray', dash)


def poly(g, points, fill, ink=INK, width=.75):
    tag(g, 'polygon', points=' '.join(fmt(x)+','+fmt(y) for x,y in points),
        fill=fill, stroke=ink, stroke_width=width, stroke_linejoin='round')


def rect(g, x, y, w, h, fill):
    tag(g, 'rect', x=x, y=y, width=w, height=h, fill=fill)


def dim(g, x, y, a, label, size=17):
    line(g, x, y, a, y, BLUE, 1.3)
    for t in (x, a):
        line(g, t-4, y+6, t+4, y-6, BLUE, 1.6)
    text(g, (x+a)/2, y-10, label, size, BLUE, True, 'middle')


class Plate:
    def __init__(self, title, note, mode, eyebrow, retained, driven):
        self.root = ET.Element('svg', {'xmlns':'http://www.w3.org/2000/svg',
            'viewBox':'0 0 1800 1100', 'width':'1800', 'height':'1100',
            'font-family':'Arial, Helvetica, sans-serif'})
        tag(self.root, 'title').text = title
        tag(self.root, 'desc').text = note
        for name in ('paper','guides','geometry','seams','dimensions','annotations','legend'):
            setattr(self, name, group(self.root, 'layer-'+name))
        rect(self.paper, 0, 0, 1800, 1100, PAPER)
        a = self.annotations
        text(a, 62, 50, eyebrow, 16, BLUE, True, tracking=1.7)
        text(a, 1738, 50, mode+'     /     mm', 16, GREY, True, 'end', 1)
        text(a, 60, 120, title, 50)
        line(a, 62, 152, 1738, 152, INK, 1.6)
        contrast = group(self.legend, 'mode-comparison')
        line(contrast, 62, 990, 1738, 990, INK, 1.3)
        for x, label, copy, color in [(62, 'RETAINED', retained, INK),
                                        (820, 'STOCK-DRIVEN', driven, BLUE)]:
            text(contrast, x, 1014, label, 15, color, True, tracking=1.6)
            text(contrast, x, 1042, copy, 22, color)
        line(contrast, 62, 1057, 1738, 1057)
        text(self.legend, 62, 1083, note, 15.5, GREY)

    def save(self, filename):
        ids = [e.get('id') for e in self.root.iter() if e.get('id')]
        check(len(set(ids)) == len(ids), 'Duplicate SVG object id')
        ET.indent(self.root)
        file = OUT / filename
        ET.ElementTree(self.root).write(file, encoding='utf-8', xml_declaration=True)
        ET.parse(file)
        print(file.name, len(self.root.findall('.//polygon')), 'polygons')


def dot(a,b):
    return sum(x*y for x,y in zip(a,b))


def sub(a,b):
    return tuple(x-y for x,y in zip(a,b))


def cross(u,v):
    a,b,c = u
    x,y,z = v
    return (b*z-c*y, c*x-a*z, a*y-b*x)


def center(pts):
    return tuple(sum(col)/len(pts) for col in zip(*pts))


def camera(azimuth, elevation):
    # Positive depth points towards the eye. Right and down are orthonormal.
    a, e = map(math.radians, (azimuth, elevation))
    eye = (math.cos(a)*math.cos(e), math.sin(a)*math.cos(e), math.sin(e))
    right = (-math.sin(a), math.cos(a), 0)
    return right, cross(right, eye), eye


def project(cam, scale, origin, p):
    return tuple(origin[i]+scale*dot(cam[i],p) for i in (0,1))


def shade(color, amount):
    return '#' + ''.join(f'{round(min(255,int(color[i:i+2],16)*amount)):02x}' for i in (1,3,5))


def paint(parent, solids, cam, scale, origin, width):
    """Painter order on convex timber solids, then visible faces back to front."""
    eye = cam[2]
    for name, vertices, faces, hue in sorted(solids,key=lambda item:dot(center(item[1]),eye)):
        g = group(parent,name)
        mid = center(vertices)
        visible = []
        for indices in faces:
            pts = [vertices[i] for i in indices]
            n = cross(sub(pts[1],pts[0]),sub(pts[2],pts[0]))
            c = center(pts)
            sign = 1 if dot(n,sub(c,mid))>0 else -1
            n = tuple(sign*t/math.hypot(*n) for t in n)
            if dot(n,eye) > 1e-7:
                light = .91+.18*n[2]+.07*n[0]-.05*n[1]
                visible.append((dot(c,eye),pts,shade(hue,light)))
        for _,pts,fill in sorted(visible):
            poly(g,[project(cam,scale,origin,p) for p in pts],fill,INK,width)


PRISM = [[0,1,2,3],[4,5,6,7]] + [[i,(i+1)%4,4+(i+1)%4,4+i] for i in range(4)]
CORNERS = [(a,b,c) for c in (-1,1) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))]


def bench():
    data = read('showcase/assets/ai-process/bench-geometry.json')
    contacts = read('case2/explore/data/contact-schedule.json')
    audit = read('case2/explore/data/geometry-validation.json')
    ids = [{p['id'] for p in data[s]['parts']} for s in ('before','after')]
    pairs = {tuple(sorted(c['part_ids'])) for c in contacts}
    check(ids[0]==ids[1]=={x for pair in pairs for x in pair} and len(ids[0])==716,
          'Strip identities differ')
    check(len(pairs)==audit['retained_contact_count']==audit['original_contact_count']==1264
          and audit['contact_graph_status']=='UNCHANGED', 'Contact graph changed')
    note = 'Working scale: 100 mm/source unit (uncalibrated physical units); contact_graph_status = UNCHANGED.'
    sheet = Plate('02 · Geometric Adaptation — Contour Bench', note, 'PAIRED AXONOMETRICS',
                  'MODE 02 / STOCK AS A CONSTRAINT · GEOMETRY',
                  '716 strip identities and 1,264 contact pairs',
                  'A wider pitch extends the bench from 3.623 m to 6.058 m.')
    a,d,l = sheet.annotations,sheet.dimensions,sheet.legend
    cam = camera(-14,24)
    scale = .204
    stations = ['S001','S040','S080']
    marks = defaultdict(list)
    for index,state in enumerate(('before','after')):
        rec = data[state]
        parts = rec['parts']
        length = rec['lengthMm']
        pitch = rec['pitchMm']
        check(len(parts)==716 and math.isclose(max(p['y']+p['thickness'] for p in parts),length),
              'Inconsistent strip extents')
        origin = (389,380+index*365)
        geometry = []
        for p in parts:
            pts = [(x,y,z) for y in [p['y'],p['y']+p['thickness']] for x,z in p['polygon']]
            geometry.append((state+'-'+p['id'],pts,PRISM,BLUE if p['rib'] in stations else '#ddc9ad'))
        paint(group(sheet.geometry,state),geometry,cam,scale,origin,.57)
        y = 238+index*365
        text(a,63,y,('01    /    BEFORE','02    /    AFTER')[index],16,BLUE,True,tracking=1.3)
        text(a,60,y+54,('Thin section','Available stock')[index],34)
        if state == 'before':
            text(a,63,y+79,'Thin-pool cap: 408 < 716 required',16,GREY)
        text(a,63,y+110,'Section',17,GREY)
        text(a,63,y+135,' × '.join(f'{v:.1f}' for v in rec['sectionMm'])+' mm',24,INK,True)
        text(a,63,y+174,'Station pitch',17,GREY)
        text(a,63,y+204,f'{pitch:.1f} mm',24,INK,True)
        x0 = origin[0]
        y0 = origin[1]+145
        dx,dy = [scale*length*vec[1] for vec in cam[:2]]
        bar = group(d,state+'-length')
        bar.set('transform',f'translate({x0} {y0}) rotate({math.degrees(math.atan2(dy,dx))})')
        for t in (0,math.hypot(dx,dy)):
            line(bar,t,-28,t,5,'#8194ce',.85)
        dim(bar,0,0,math.hypot(dx,dy),f'{length:,.0f} mm',20)
        for rib in stations:
            row = [p for p in parts if p['rib']==rib]
            p = max(row,key=lambda p:p['y'])
            s = p['y']+p['thickness']/2
            u,v = project(cam,scale,origin,(0,s,0))
            marks[rib].append((u,v))
            text(a,u,v-136,rib,15,BLUE,True,'middle')
            top = min(project(cam,scale,origin,(x,t['y'],z))[1]
                      for t in row for x,z in t['polygon'])
            line(sheet.guides,u,v-127,u,top-4,BLUE,1,'4 5')
    for rib,((x,y),(u,v)) in marks.items():
        # Link corresponding station labels through the open band between views.
        line(sheet.guides,x,y+151,u,v-155,'#768ed7',1.5,'6 6')
    text(l,1355,213,'TOPOLOGY CHECK',15,BLUE,True,tracking=1.5)
    for y,value,label in [(266,'716 / 716','Strip IDs'),(329,'1,264 / 1,264','Contact pairs')]:
        text(l,1354,y,value,34,INK)
        text(l,1356,y+21,label,17,GREY)
    line(l,1355,369,1738,369)
    text(l,1355,395,'80 stations  ·  3 tracked in blue',18,BLUE)
    text(l,62,962,'At six strips per bar, the 68 thin bars could supply at most 408 strips.',23)
    text(l,1738,962,'Same scale   /   Same camera',17,BLUE,True,'end')
    sheet.save('02-bench-topology-adaptation.svg')


def shelter():
    parts = read('assets/analysis/members.json')['members']
    allocation = read('assets/update/allocation.json')
    bars = allocation['cut_bars']
    cut = {p['part_id']:p for bar in bars for p in bar['pieces']}
    tiers = [
        ('Primary Structural Frame',TAN,('POST','PRIMARY','SECONDARY','BRACE')),
        ('Secondary Backing & Framing',SAGE,('WALL_BACKING','ROOF_BACKING','OPENING_TRIMMER')),
        ('Enclosure & Deck',CLAY,('WALL_CLADDING','ROOF_COVERING','DECK'))]
    counts = Counter(p['role'] for p in parts)
    check([counts[k] for _,_,roles in tiers for k in roles]==[4,4,8,3,15,3,2,91,5,20],
          'Unexpected shelter role counts')
    families = defaultdict(list)
    for p in parts:
        rec = cut[p['part_id']]
        check(rec['member_id']==p['parent_member_id'] and rec['member_interval_mm']==p['member_interval_mm'],
              'Allocation and geometry disagree')
        families[p['parent_member_id']].append(p)
    check(len(families)==125 and len(parts)==155 and len(bars)==87, 'Unexpected shelter totals')
    note = ('30 recorded seam locations derived from adjacent part intervals; 2 cladding seams '
            '(CLADDING_NORTH_001, CLADDING_EAST_001) lack explicit host_ids in analysis '
            'and are not claimed as verified physical connections.')
    sheet = Plate('01 · Material Allocation — Timber Shelter', note, 'EXPLODED AXONOMETRIC',
                  'MODE 01 / STOCK AS A RESOURCE · COMPONENT',
                  'Fixed design envelope (2.36 × 1.27 × 2.05 m)',
                  'Mixed-section allocation and 30 seams keep the envelope unchanged.')
    a,l = sheet.annotations,sheet.legend
    cam = camera(53,17)
    scale = .159
    offsets = {'DECK':-610,'ROOF_COVERING':435}

    def position(p, signs):
        box = p['box']
        xyz = [v-b for v,b in zip(box['center'],(1180,635,880))]
        xyz[2] += offsets.get(p['role'],0)
        for axis,s,h in zip(box['axes'],signs,box['half']):
            for k in range(3):
                xyz[k] += s*h*axis[k]
        return xyz

    for n,(name,hue,roles) in enumerate(tiers):
        x = 62+n*571
        origin = (x+265,552)
        pool = [p for p in parts if p['role'] in roles]
        rect(a,x,195,17,17,hue)
        text(a,x+29,210,f'0{n+1}   /   {len(pool)} PARTS',16,BLUE,True,tracking=1.3)
        text(a,x,252,name,30)
        scene = [('part-'+p['part_id'].replace('::','-'),[position(p,s) for s in CORNERS],
                  PRISM,hue) for p in pool]
        paint(group(sheet.geometry,'tier-'+str(n+1)),scene,cam,scale,origin,1)
        if n<2:
            for point in [(-1180,-635,0),(1180,635,0)]:
                u,v = project(cam,scale,origin,point)
                line(sheet.dimensions,u,v,u+571,v,'#a3ada6',1,'5 7')
        line(l,x,847,x+532,847)
        rows = [('4 posts   /   4 primary beams','8 secondary members   /   3 braces'),
                ('15 wall backing members   /   3 roof supports','2 opening trimmers'),
                ('91 cladding boards   /   5 roof boards   /   20 deck parts',
                 '22 cladding seams   /   8 deck seams')][n]
        for j,label in enumerate(rows):
            text(l,x,881+j*30,label,18,BLUE if (n,j)==(2,1) else GREY)
    # The enclosure tier is last. Locate the butt cut from both adjoining boxes.
    seam_count = Counter()
    for name,seq in sorted(families.items()):
        seq.sort(key=lambda p:p['member_interval_mm'][0])
        for p,q in zip(seq,seq[1:]):
            station = q['member_interval_mm'][0]
            check(abs(p['member_interval_mm'][1]-station)<1e-5,'Noncontiguous seam')
            end = position(p,(1,0,0))
            check(math.dist(end,position(q,(-1,0,0)))<1e-5,'End faces do not meet')
            seam_count[p['role']] += 1
            # Offset from centre to the exposed face of the same cut plane.
            sign = 1 if dot(p['box']['axes'][2],cam[2])>0 else -1
            u,v = project(cam,scale,origin,position(p,(1,0,sign)))
            mark = group(sheet.seams,'seam-'+name+'-'+str(p['part_id']).replace('::','-'))
            tag(mark,'title').text = f'{name} / {station:g} mm'
            ring = name in ('CLADDING_NORTH_001','CLADDING_EAST_001')
            tag(mark,'circle',cx=u,cy=v,r=3.825,fill=PAPER,stroke=BLUE if ring else PAPER,stroke_width=1.7)
            if not ring:
                tag(mark,'circle',cx=u,cy=v,r=2.975,fill=BLUE)
    check(seam_count=={'WALL_CLADDING':22,'DECK':8} and
          allocation['summary']['assumptions']['supported_seams']==30,'Seam counts differ')
    text(l,62,964,'87 stock bars → 155 parts / 125 members / 30 recorded seams',27)
    text(l,1738,963,'Open rings mark two seams without recorded host IDs.',17,BLUE,False,'end')
    sheet.save('01-shelter-material-hierarchy.svg')


def pavilion():
    record = read('case3/data/case3.json')
    geom,alloc = record['geometry'],record['allocation']
    parts = geom['parts']
    bars = {b['stock_id']:b for b in alloc['cut_bars']}
    check(len(parts)==98 and len(bars)==52,'Unexpected pavilion inventory')
    ties = sorted(p['start_mm'][0] for p in parts if '_TIE' in p['member_id'])
    posts = sorted({p['start_mm'][0] for p in parts if p['role']=='POST'})
    check(ties==list(range(0,4801,800)) and posts==[0,2400,4800],'Unexpected frame grid')
    axes = geom['axis_design_mm']
    rise = axes['ridge_center']-axes['truss_eave']
    beams = [p for p in parts if p['member_id'].startswith('C3_BEAM_')]
    check(len(beams)==4 and all(p['assignment']['source_length_mm']==2438.4 and
          p['installed_axis_length_mm']==2400 for p in beams),'Bay stock changed')
    note = '98 installed parts from 52 stock bars; physical fasteners and foundation anchorage remain unverified.'
    sheet = Plate('03 · Architectural Modulation — Open Pavilion', note, 'SIDE ELEVATION   +   CUTTING DETAIL',
                  'MODE 03 / STOCK AS A DESIGN DRIVER · ARCHITECTURAL SYSTEM',
                  'Open sides and a gable roof',
                  '2,438.4 mm boards set the 2,400 mm bays and 800 mm truss pitch.')
    a,d,l = sheet.annotations,sheet.dimensions,sheet.legend
    line(sheet.guides,1166,183,1166,968)
    text(a,62,199,'01    /    LONGITUDINAL ELEVATION',16,BLUE,True,tracking=1.4)
    text(a,62,242,'Two equal bays',31)
    scale = .149
    x0,y0 = 174,874
    X = lambda x:x0+scale*x
    Y = lambda z:y0-scale*z
    for i,x in enumerate(ties):
        line(sheet.guides,X(x),278,X(x),920,'#9daec9',1,'6 6')
        text(d,X(x),277,f'{x:,}',15,BLUE,False,'middle')
        if i:
            dim(d,X(ties[i-1]),311,X(x),'800',16)
    # Eye at negative Y: the longitudinal X axis is horizontal, world Z is vertical.
    cam = ((1,0,0),(0,0,-1),(0,-1,0))
    colors = {'POST':TAN,'PRIMARY':'#b39776','BRACE':SAGE,'SECONDARY':'#e5d5bd'}
    scene = [(p['member_id'],p['vertices_mm'],p['faces'],colors[p['role']]) for p in parts]
    paint(group(sheet.geometry,'elevation'),scene,cam,scale,(x0,y0),1.05)
    line(d,90,y0,986,y0,INK,1.5)
    for i,x in enumerate(posts):
        line(d,X(x),y0,X(x),920 if i==1 else 971,BLUE)
        if i:
            dim(d,X(posts[i-1]),920,X(x),'2,400')
    text(d,908,913,'← from 2,438.4 mm stock',18,BLUE)
    dim(d,X(0),968,X(4800),'4,800',19)
    for z in ('ridge_center','truss_eave'):
        y = Y(axes[z])
        line(d,892,y,999,y,BLUE,1.2)
        line(d,975,y+5,983,y-5,BLUE,1.5)
    line(d,979,Y(axes['ridge_center']),979,Y(axes['truss_eave']),BLUE,1.3)
    text(d,997,442,f'{rise:,.0f}',20,BLUE,True)
    text(d,997,466,'Truss rise',16,GREY)
    text(a,1210,199,'02    /    RAFTER BLANK',16,BLUE,True,tracking=1.4)
    r = next(p for p in parts if 'RAFTER' in p['member_id'] and p['assignment']['stock_id']=='120235_001')
    op = r['end_operations']
    stock = bars[r['assignment']['stock_id']]
    axis = math.dist(r['start_mm'],r['end_mm'])
    extra = op['angular_bounding_allowance_mm']
    trim = op['total_square_trim_allowance_mm']
    length = stock['length_mm']
    kerf = stock['kerf_loss_mm']
    blank = r['blank_length_mm']
    angle = op['miter_from_square_deg']
    check(abs(blank-axis-extra-trim)<1e-5 and length==1828.8 and kerf==3,'Rafter balance changed')
    text(a,1210,242,'From axis to blank',31)
    text(a,1210,291,r['member_id']+'    /    '+stock['stock_id'],16,GREY)
    # Local longitudinal section, with the total square trim split equally for display.
    x,y,w = 1210,375,520
    s = w/length
    h = r['section_mm'][1]*s
    dim(d,x,y-17,x+w,f'{length:,.1f} stock')
    rect(sheet.geometry,x,y,w,h,'#dfe4de')
    rect(sheet.geometry,x,y,blank*s,h,'#b7c8fa')
    rect(sheet.geometry,x+blank*s,y,kerf*s,h,BLUE)
    left = x+trim*s/2
    right = left+axis*s
    poly(sheet.geometry,[(left,y+h),(right,y+h),(right+extra*s,y),(left+extra*s,y)],TAN,INK,1.2)
    line(d,left+extra*s/2,y+h/2,right+extra*s/2,y+h/2,INK,1,'7 4')
    dim(d,x,y+h+46,x+blank*s,f'{blank:,.1f} blank')
    text(a,1210,511,f'{angle:.2f}° from square   /   {kerf:g} mm kerf',18,GREY)
    text(a,1210,551,'Trim shown equally at both ends for clarity.',16,GREY)
    for i,(label,val) in enumerate([('Installed axis',axis),('Angled ends',extra),('Square trim',trim)]):
        yy = 624+i*60
        line(l,1210,yy-36,1738,yy-36)
        text(l,1210,yy,label,21)
        text(l,1738,yy,('' if i==0 else '+  ')+f'{val:,.1f} mm',22,INK,False,'end')
    line(l,1210,774,1738,774,BLUE,2)
    text(l,1210,821,'Required blank',23,BLUE,True)
    text(l,1738,821,f'{blank:,.1f} mm',32,BLUE,True,'end')
    text(l,1210,896,'Residual after one crosscut',19,GREY)
    text(l,1738,896,f'{length-blank-kerf:,.1f} mm',21,INK,True,'end')
    text(a,1130,242,'7 trusses   /   800 mm pitch',18,BLUE,False,'end')
    sheet.save('03-pavilion-stock-modulation.svg')


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True,parents=True)
    bench()
    shelter()
    pavilion()
