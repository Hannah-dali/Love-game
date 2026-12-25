# -*- coding: utf-8 -*-
"""
Procesador HD (sin pérdida de nitidez 1:1) de todas las hojas de referencia del proyecto:
- Player Matias.png y Player Hannah.png -> spritesheets HD + 17 retratos HD
- Hoja de sprites de dioses griegos pixel art.png -> matias_griego.png, hannah_griego.png + retratos griegos
- Hoja de sprites de vestuario griego.png -> 8 prendas individuales (4 de Matías + 4 de Hannah)
- gato esmóquin pixelado.png -> spritesheet de Suki (idle, walk, sleep, play) + retrato
- Distintos elementos .png -> anillo, sobres negros, corazones (lleno/medio/vacío/roto), rosas y recuerdos
"""
import os, json
from collections import deque
import numpy as np
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = os.path.join(RAIZ, 'assets', 'referencias')
OUT_SPR = os.path.join(RAIZ, 'assets', 'sprites')
OUT_RET = os.path.join(RAIZ, 'assets', 'retratos')
OUT_ITM = os.path.join(RAIZ, 'assets', 'items')
OUT_GRK = os.path.join(RAIZ, 'assets', 'items', 'griego')

for d in (OUT_SPR, OUT_RET, OUT_ITM, OUT_GRK):
    os.makedirs(d, exist_ok=True)


def corridas(v, minimo=10, gap=3):
    v2 = v.copy()
    z = 0
    for i in range(len(v2)):
        if v2[i] == 0:
            z += 1
        else:
            if 0 < z <= gap:
                v2[i - z:i] = 1
            z = 0
    r, s = [], None
    for i, x in enumerate(v2):
        if x > 0 and s is None:
            s = i
        if x == 0 and s is not None:
            if i - s >= minimo:
                r.append((s, i))
            s = None
    if s is not None and len(v2) - s >= minimo:
        r.append((s, len(v2)))
    return r


def isolate_main(arr, max_components=1):
    """Mantiene solo los N componentes conexos más grandes del recorte para eliminar restos vecinos."""
    m = arr[:, :, 3] > 28
    H, W = m.shape
    vis = np.zeros_like(m, dtype=bool)
    comps = []
    ys, xs = np.where(m)
    for y0, x0 in zip(ys, xs):
        if vis[y0, x0]:
            continue
        q = deque([(y0, x0)])
        vis[y0, x0] = True
        pts = []
        while q:
            y, x = q.popleft()
            pts.append((y, x))
            for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                ny, nx = y + dy, x + dx
                if 0 <= ny < H and 0 <= nx < W and m[ny, nx] and not vis[ny, nx]:
                    vis[ny, nx] = True
                    q.append((ny, nx))
        comps.append(pts)
    if not comps:
        return arr
    comps.sort(key=len, reverse=True)
    keep = np.zeros((H, W), dtype=bool)
    for pts in comps[:max_components]:
        for y, x in pts:
            keep[y, x] = True
    out = arr.copy()
    out[~keep, 3] = 0
    return out


def tight_crop(im, box, pad=4, max_comp=1):
    x0, y0, x1, y1 = box
    x0 = max(0, x0); y0 = max(0, y0)
    x1 = min(im.width, x1); y1 = min(im.height, y1)
    sub_arr = np.array(im.crop((x0, y0, x1, y1)))
    if max_comp:
        sub_arr = isolate_main(sub_arr, max_comp)
    sub = Image.fromarray(sub_arr)
    a = sub_arr[:, :, 3] > 28
    if not a.any():
        return sub
    ys, xs = np.where(a)
    bx0, by0, bx1, by1 = int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1
    rec = sub.crop((bx0, by0, bx1, by1))
    out = Image.new('RGBA', (rec.width + pad * 2, rec.height + pad * 2), (0, 0, 0, 0))
    out.paste(rec, (pad, pad), rec)
    return out


def armar_hoja_personaje(crops_por_fila, orden=('idle', 'walk')):
    W = max(c.width for fs in crops_por_fila.values() for c in fs) + 8
    H = max(c.height for fs in crops_por_fila.values() for c in fs) + 6
    max_cols = max(len(crops_por_fila[a]) for a in orden)
    hoja = Image.new('RGBA', (max_cols * W, len(orden) * H), (0, 0, 0, 0))
    for r, anim in enumerate(orden):
        for i, c in enumerate(crops_por_fila[anim]):
            px = i * W + (W - c.width) // 2
            py = r * H + (H - c.height)  # pies apoyados sobre la misma línea base
            hoja.paste(c, (px, py), c)
    return hoja, {
        'cellW': int(W),
        'cellH': int(H),
        'hd': True,
        'rows': {a: {'row': r, 'frames': len(crops_por_fila[a])} for r, a in enumerate(orden)},
    }


def procesar_casual(meta):
    cfg_all = {
        'matias': {
            'archivo': 'Player Matias.png',
            'bandas': {'idle': (51, 301), 'walk': (338, 556)},
            'expr_banda': (827, 997), 'expr_x': (386, 1536),
            'expresiones': ['neutral', 'feliz', 'risa', 'sorpresa', 'nervioso', 'enojo', 'guino', 'calma'],
        },
        'hannah': {
            'archivo': 'Player Hannah.png',
            'bandas': {'idle': (51, 286), 'walk': (340, 550)},
            'expr_banda': (830, 1001), 'expr_x': (303, 1513),
            'expresiones': ['neutral', 'guino', 'risa', 'sorpresa', 'duda', 'feliz', 'enojada', 'complice', 'triste'],
        },
    }
    for nombre, cfg in cfg_all.items():
        im = Image.open(os.path.join(REF, cfg['archivo'])).convert('RGBA')
        alfa = np.array(im)[:, :, 3] > 40
        filas = {}
        for anim, (y0, y1) in cfg['bandas'].items():
            cols = corridas(alfa[y0:y1, 340:].sum(0), minimo=12)
            filas[anim] = [tight_crop(im, (c0 + 340, y0, c1 + 340, y1), pad=2) for c0, c1 in cols]
        hoja, m = armar_hoja_personaje(filas)
        hoja.save(os.path.join(OUT_SPR, f'{nombre}.png'))
        meta[nombre] = m

        # Retratos HD 1:1
        ey0, ey1 = cfg['expr_banda']
        ex0, ex1 = cfg['expr_x']
        n = len(cfg['expresiones'])
        paso = (ex1 - ex0) / n
        for i, expr in enumerate(cfg['expresiones']):
            x0 = int(ex0 + i * paso); x1 = int(ex0 + (i + 1) * paso)
            rec = tight_crop(im, (x0, ey0, x1, ey1), pad=4)
            lado = max(rec.width, rec.height)
            cuadro = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
            cuadro.paste(rec, ((lado - rec.width) // 2, lado - rec.height), rec)
            cuadro.save(os.path.join(OUT_RET, f'{nombre}_{expr}.png'))


def procesar_dioses_griegos(meta):
    im = Image.open(os.path.join(REF, 'Hoja de sprites de dioses griegos pixel art.png')).convert('RGBA')

    # Hannah griega: fila idle (7 cuadros) y fila walk (8 cuadros)
    h_idle_boxes = [
        (56, 6, 208, 234), (248, 6, 392, 234), (444, 6, 588, 234),
        (628, 6, 764, 234), (848, 6, 976, 234), (1040, 6, 1176, 234), (1280, 6, 1432, 234),
    ]
    h_walk_boxes = [
        (60, 235, 204, 446), (232, 235, 388, 446), (412, 240, 564, 446), (588, 240, 740, 446),
        (772, 240, 896, 446), (948, 244, 1092, 446), (1132, 244, 1288, 446), (1324, 248, 1480, 450),
    ]
    h_filas = {
        'idle': [tight_crop(im, b, pad=2) for b in h_idle_boxes],
        'walk': [tight_crop(im, b, pad=2) for b in h_walk_boxes],
    }
    hoja_h, mh = armar_hoja_personaje(h_filas)
    hoja_h.save(os.path.join(OUT_SPR, 'hannah_griego.png'))
    meta['hannah_griego'] = mh

    # Retrato de Hannah diosa griega
    rh = tight_crop(im, (60, 6, 206, 120), pad=4)
    lado = max(rh.width, rh.height)
    ch = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
    ch.paste(rh, ((lado - rh.width) // 2, lado - rh.height), rh)
    ch.save(os.path.join(OUT_RET, 'hannah_griego.png'))

    # Matías griego: poses idle y ciclo de caminata
    m_f0 = tight_crop(im, (18, 614, 142, 854), pad=2)   # frontal 1
    m_f1 = tight_crop(im, (154, 614, 262, 854), pad=2)  # frontal 2
    m_3q = tight_crop(im, (274, 618, 398, 854), pad=2)  # 3/4
    m_w1 = tight_crop(im, (398, 618, 546, 854), pad=2)  # paso 1
    m_w2 = tight_crop(im, (554, 622, 718, 854), pad=2)  # paso 2
    m_w3 = tight_crop(im, (722, 622, 894, 854), pad=2)  # paso 3
    m_w4 = tight_crop(im, (918, 622, 1126, 854), pad=2) # trote 1
    m_filas = {
        'idle': [m_f0, m_f1, m_f0, m_3q, m_3q, m_w1, m_f1],
        'walk': [m_3q, m_w1, m_w2, m_w3, m_w4, m_w3, m_w2, m_w1],
    }
    hoja_m, mm = armar_hoja_personaje(m_filas)
    hoja_m.save(os.path.join(OUT_SPR, 'matias_griego.png'))
    meta['matias_griego'] = mm

    rm = tight_crop(im, (18, 614, 142, 728), pad=4)
    lado = max(rm.width, rm.height)
    cm = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
    cm.paste(rm, ((lado - rm.width) // 2, lado - rm.height), rm)
    cm.save(os.path.join(OUT_RET, 'matias_griego.png'))


def procesar_prendas_griegas():
    im = Image.open(os.path.join(REF, 'Hoja de sprites de vestuario griego.png')).convert('RGBA')
    prendas = {
        # 4 prendas de Matías
        'matias_tunica': ((954, 46, 1164, 342), 1),
        'matias_faja': ((382, 354, 558, 606), 1),
        'matias_laurel': ((730, 620, 886, 708), 1),
        'matias_sandalias': ((486, 660, 726, 796), 2),
        # 4 prendas de Hannah
        'hannah_vestido': ((594, 50, 762, 334), 1),
        'hannah_cinta': ((22, 820, 226, 1002), 1),
        'hannah_diadema': ((1290, 634, 1522, 730), 1),
        'hannah_sandalias': ((748, 728, 940, 822), 2),
    }
    for nombre, (box, mc) in prendas.items():
        rec = tight_crop(im, box, pad=6, max_comp=mc)
        rec.save(os.path.join(OUT_GRK, f'{nombre}.png'))


def procesar_suki(meta):
    ruta = os.path.join(RAIZ, 'assets', 'gato', 'gato esmóquin pixelado.png')
    im = Image.open(ruta).convert('RGBA')
    boxes_por_fila = {
        'idle': [(50, 26, 216, 232), (276, 26, 434, 232), (498, 26, 656, 232), (716, 26, 875, 232), (936, 26, 1090, 232), (1146, 26, 1296, 232), (1358, 26, 1512, 232)],
        'walk': [(42, 280, 250, 438), (318, 280, 516, 438), (554, 280, 768, 438), (802, 280, 998, 438), (1034, 280, 1304, 438), (1326, 280, 1514, 438)],
        'sleep': [(42, 654, 224, 779), (294, 654, 524, 779), (566, 654, 784, 779), (860, 654, 1048, 779), (1130, 654, 1274, 779), (1346, 654, 1516, 779)],
        'play': [(30, 792, 208, 1000), (272, 792, 408, 1000), (478, 792, 668, 1000), (674, 776, 830, 1000), (874, 830, 1082, 1000), (1144, 792, 1300, 1000)],
    }
    orden = ('idle', 'walk', 'sleep', 'play')
    filas = {
        anim: [tight_crop(im, b, pad=3, max_comp=2) for b in boxes_por_fila[anim]]
        for anim in orden
    }
    hoja, ms = armar_hoja_personaje(filas, orden=orden)
    hoja.save(os.path.join(OUT_SPR, 'suki.png'))
    meta['suki'] = ms

    suki_heart = tight_crop(im, (1356, 24, 1514, 234), pad=8, max_comp=2)
    lado = max(suki_heart.width, suki_heart.height)
    cuadro = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
    cuadro.paste(suki_heart, ((lado - suki_heart.width) // 2, (lado - suki_heart.height) // 2), suki_heart)
    cuadro.save(os.path.join(OUT_RET, 'suki.png'))
    cuadro.save(os.path.join(RAIZ, 'assets', 'gato', 'suki_retrato.png'))


def procesar_elementos():
    ruta = os.path.join(RAIZ, 'assets', 'fotos', 'Distintos elementos .png')
    im = Image.open(ruta).convert('RGBA')
    items = {
        'anillo_sprite': (42, 30, 374, 206),
        'anillo_corazon': (434, 30, 674, 198),
        'sobre_cerrado': (20, 336, 204, 464),
        'sobre_abierto': (432, 304, 592, 468),
        'corazon_lleno': (1166, 198, 1254, 274),
        'corazon_medio': (1258, 198, 1342, 274),
        'corazon_vacio': (1346, 198, 1426, 274),
        'corazon_roto': (1430, 198, 1514, 274),
        'corazon_grande': (1154, 38, 1282, 150),
        'rosa_azul': (904, 316, 1044, 484),
        'rosa_blanca': (1064, 328, 1216, 496),
        'rosa_violeta': (1236, 332, 1372, 500),
        'frasco_amor': (1112, 520, 1260, 736),
        'dije_corazon': (1292, 536, 1384, 708),
        'llave_corazon': (1432, 536, 1512, 700),
        'rosa_cupula': (10, 720, 234, 988),
        'luna_estelar': (1254, 734, 1522, 978),
        'mono_negro': (28, 522, 210, 690),
    }
    for nombre, box in items.items():
        rec = tight_crop(im, box, pad=4)
        rec.save(os.path.join(OUT_ITM, f'{nombre}.png'))


def main():
    meta = {}
    procesar_casual(meta)
    procesar_dioses_griegos(meta)
    procesar_prendas_griegas()
    procesar_suki(meta)
    procesar_elementos()
    ruta = os.path.join(RAIZ, 'src', 'data', 'spritesMeta.js')
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    npc_meta = {
        'chica_castana': [[24, 26, 130, 230], [171, 26, 127, 228], [321, 27, 119, 229], [455, 26, 141, 232]],
        'chico_anteojos': [[790, 18, 100, 240], [928, 22, 98, 236], [1065, 19, 116, 239], [1217, 24, 112, 234]],
        'chica_auris': [[32, 282, 118, 221], [174, 281, 131, 222], [324, 284, 128, 210], [475, 284, 118, 216]],
        'chico_rubio': [[788, 281, 109, 221], [934, 283, 106, 220], [1080, 282, 114, 221], [1233, 283, 117, 221]],
        'chica_vestido': [[44, 520, 97, 225], [194, 521, 95, 221], [337, 521, 113, 220], [479, 521, 122, 220]],
        'chico_libro': [[800, 517, 90, 225], [957, 518, 93, 229], [1102, 520, 112, 229], [1264, 521, 95, 227]],
        'profe': [[40, 762, 78, 218], [142, 766, 77, 214], [238, 769, 72, 211], [341, 766, 74, 214]],
        'sofi': [[472, 768, 75, 217], [567, 772, 88, 212]],
        'chica_lila': [[787, 771, 92, 208], [890, 777, 80, 206], [977, 777, 99, 207], [1072, 778, 79, 205]],
        'chico_gorra': [[1193, 778, 84, 210], [1293, 778, 98, 213]],
    }
    with open(ruta, 'w', encoding='utf-8') as f:
        f.write('// Generado automáticamente por tools/procesar_sprites.py (resolución HD 1:1)\n')
        f.write('export const SPRITE_META = ' + json.dumps(meta, indent=2) + ';\n')
        f.write('export const NPC_META = ' + json.dumps(npc_meta, indent=2) + ';\n')
    print('HD listo:', json.dumps(meta, indent=2))


if __name__ == '__main__':
    main()
