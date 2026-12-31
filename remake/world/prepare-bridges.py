"""Fit the surveyed upper surfaces in bridge-profiles.json, independent of game builds.

Run from the root with Python 3.10+, NumPy, SciPy and Node. Supply a directory
of original DGT .laz tiles (requires laspy[lazrs] and pyproj) or cached clips
of the same tiles as structured .npy files, one per tile. The float32 fields
x, z, y are in local metres. The uint8 cls field is the original classification.
Keep classes 1, 2, 3, 6 and 26 within 6 m of the centrelines, excluding
withheld points. See projected_tiles for the PT-TM06 and Cascais conversion.
Use one survey epoch. A class 2 return can be on a slab. The manually reviewed
lower controls use open approaches and the 50 cm DGT bare-earth model.

    python remake/world/prepare-bridges.py .cache/remake/bridge-fit/points-full --check
"""
import argparse
from collections import defaultdict
import json
from pathlib import Path
import subprocess

import numpy as np
from scipy.spatial import cKDTree


ROOT = Path(__file__).resolve().parent
SOURCE = ("Contains data © DGT – Direção-Geral do Território, Dados LiDAR de Portugal continental, "
          "LO-*-07-2025_v02, financed by PRR RE-C08-i02, CC BY 4.0 "
          "(https://creativecommons.org/licenses/by/4.0/). Reprojected and fitted to the Braga "
          "snapshot in metres, Y = Cascais − 185 m. Covered grades inferred from exposed returns "
          "and DGT MDT 50 cm (Treescape mosaic). "
          "https://dados.gov.pt/pt/datasets/dados-lidar-de-portugal-continental")

# Select reviewed spans explicitly. Exclude custom models, rail-only decks and
# crossings where points cannot distinguish the walking surface from the roof,
# foliage or a lower flight. Order here also determines the order of the file.

DECKS = {
    "Avenida Padre Júlio Fragata": (20320014, 170673581),
    "Infias / EN 101": (21048080, 21048096, 22617322, 22617326, 1069341067, 1469201035),
    "Avenida Doutor António Alves Palha": (21584784, 1461299114, 1461299155),
    "Largo do Areal": (23412430, 109267121, 1491368167, 1491368168),
    "Avenida Imaculada Conceição": (95453434,),
    "Rua São Martinho / Avenida António Macedo": (95460366, 95460372, 1471840056),
    "EN 101 / EN 205-4": (95463292, 95463294),
    "EN 101": (95463584, 1466635172, 107577263),
    "Avenida António Macedo": (107615088, 151252791, 151252794, 165617836, 467549555, 1302461564, 1469682571),
    "Rua da Fábrica": (132463321,),
    "Avenida Mestre José Veiga": (132692428, 1322598161),
    "Via da Falperra / Avenida Miguel Torga": (142917300, 142917305, 1472546611, 1472546617),
    "Avenida Clermont Ferrand": (143563389, 143563699, 466517819, 1375368771),
    "Rua do Regimento de Infantaria n.º 8": (144891143, 1491368179, 1491368183),
    "Hospital de Braga": (144904078, 144904083, 170673168),
    "Avenida General Carrilho da Silva Pinto": (145007138,),
    "Sameiro over Avenida João Paulo II": (146227470,),
    "Avenida Padre Júlio Fragata footbridge": (146497014, 1467159969, 1455900604),
    "Rua 5 de Outubro": (146628821, 1462465545, 1462465548),
    "Avenida Robert Smith": (147268406, 147268407, 1463242653, 1467468538),
    "Rua Victor de Sá": (147286002,),
    "Avenida Conde Dom Henrique": (149014303, 255580322, 371203787),
    "Avenida Doutor Artur Soares": (152223518, 170673222, 1469620946),
    "Rua da Naia": (160380695, 1463262573),
    "Rua Max Grundig": (170673561,),
    "Rua Luis Soares Barbosa": (473336060, 473336061),
    "Rua dos Barbosas": (1455095000,),
    "Avenida São Pedro de Maximinos": (160377744, 160378785, 160378787),
    "Rua Frei Bartolomeu dos Mártires": (170673229, 170673230, 1460949312, 1461299069),
    "Avenida João Paulo II": (220809989,),
    "Avenida da Liberdade": (298882886, 510031084, 1317883992, 1325598222, 1455370655, 1455404423, 1455404424, 1455404426, 1455404428, 1455404429, 1455404430, 1457277290, 1457277291, 1457318219, 1457318220, 1457328008, 1457328009),
    "Ecovia do Rio Este": (170673248, 196223191, 196223284, 259938555, 259938945, 383798134, 506837760,
                          506837764, 506837767, 536445339, 1097113759, 1172606541, 1172606543, 1455236012),
    "Rio Este / parking aisle": (504843424,),
    "Calçada dos Padres": (1472546606,),
    "Cangosta do Boular": (1172997721,),
    "Rua Nova da Estação": (1469346372,),
    "Rua Frei Bartolomeu dos Mártires portal walks": (700855297, 700855299),
    "Ecovia da Ribeira de Castro": (651245204, 1159208744, 1172997723),
    "Rua do Cruzeiro": (831704985, 1391816897),
    "Rua Padre Cruz": (1178099129, 1353985534, 1391816896),
    "Largo Santa Justa": (1233370187, 1455849994),
    "Largo da Soutinha": (1455698296, 1455698300),
    "Rua Bernardo Sequeira": (1462454905, 1462454908, 1463188011),
    "Avenida João Paulo II footbridges": (142906183, 142907826, 196223066, 1025358168, 1025358169, 262578340, 262578342, 262578343, 262578344, 262578345),
    "Avenida João XXI footbridge": (151254453, 151254454, 151254455),
    "Avenida António Macedo footbridges": (151252802, 151252804, 1069884277, 768955615, 768955616, 768955617),
    "Avenida Frei Bartolomeu dos Mártires footbridge": (178313489, 178313490, 178313491, 1324946437, 1324946439),
    "Maximinos private footbridge": (570795471,),
}

# Untagged extensions: (kind, directed start, directed end, signed length).
# Positive lengths select the start, negative lengths the end, zero the whole line.
APPROACHES = {
    "Rotunda Ibero-Americana": (
        (1, (2316.7, -711.5), (2296.3, -748.6), 0),
    ),
    "EN 101": (
        (1, (134.8, -2172.4), (139.5, -2149.6), 17),
        (8, (132.2, -2161.4), (133.7, -2155.1), 0),
        (0, (-110, -2338.1), (-297, -2469.7), 7),
        (2, (-110, -2338.1), (-87.8, -2329.7), 8),
        (2, (-154.9, -2250.1), (-116.8, -2327.4), -7),
        (0, (-281.7, -2435.4), (-116.8, -2327.4), -7),
    ),
    "Rua da Naia": (
        (2, (-1336.3, 1014.1), (-1345.8, 1009.3), 0),
        (2, (-1384.7, 984.7), (-1402.9, 969.9), 9),
    ),
    "Rua Luis Soares Barbosa": (
        (8, (1558.4, -1418.4), (1580.5, -1419.8), 11),
    ),
    "Ecovia do Rio Este": (
        (8, (1485.9, 94.4), (1487.7, 96), 0),
    ),
    "Rua da Fábrica": (
        (8, (1756.3, -245.6), (1740.5, -279.7), 9),
    ),
    "Avenida Clermont Ferrand": (
        (2, (1530.9, -1532.1), (1356, -1463.9), 6),
        (2, (1530.9, -1532.1), (1422.9, -1493.9), 5),
        (2, (1134.1, -1356), (1299.2, -1371.3), -6),
        (2, (1423.7, -1417), (1452.4, -1444.2), 5),
        (2, (1537.7, -1521.1), (1539.4, -1523.2), 0),
        (8, (1470.2, -1437.4), (1541.8, -1514.3), -69),
        (8, (1563.5, -1537.9), (1775.3, -1788.1), 10),
    ),
    "Avenida Robert Smith": (
        (2, (1791.3, 920.9), (1812.1, 928.2), -5),
        (2, (1934.1, 903.7), (1812.1, 928.2), -4),
        (8, (1752.2, 932.5), (1757.4, 931.7), 0),
        (8, (1813.1, 923.8), (1815.5, 923.3), 0),
        (2, (1755.5, 936.5), (1778.6, 921.3), 6),
        (2, (1755.5, 936.5), (1691.3, 951), 6),
    ),
    "Avenida António Macedo": (
        (0, (-217.5, -760.2), (-298.4, -677.7), 21),
        (0, (-306.9, -647.3), (-213.3, -753.2), -21),
        (8, (-220.1, -764.1), (-362.8, -582.9), 21),
        (8, (-210.8, -749.4), (-383.6, -465.5), 21),
        (8, (373.1, -1126.6), (356.8, -1094.7), -32),
        (8, (455.5, -1253.2), (449.9, -1229.7), -21.6),
        (8, (-318.9, -660.3), (-321.1, -659.1), 0),
        (8, (-438.5, -451.5), (-381.8, -549.4), 11),
        (8, (375.6, -1074.9), (386.1, -1083.9), 0),
        (8, (386.1, -1083.9), (483.7, -1146.9), 10),
        (8, (-45.3, -826), (-112.5, -804.7), -9),
    ),
    "Avenida São Pedro de Maximinos": (
        (8, (-1111, 490.8), (-1098.5, 511.1), -11),
        (2, (-995.2, 456.9), (-1007, 450.7), -5),
        (2, (-861.3, 568), (-882.6, 546.8), -15),
        (2, (-1051.5, 433), (-1148.7, 552.6), 6),
    ),
    "Avenida Doutor Artur Soares": (
        (3, (98.4, -891.3), (-1.6, -1025.2), 6),
        (8, (115.6, -846.1), (120.5, -836.6), 0),
        (8, (87.6, -884.2), (85, -887.4), 0),
        (3, (-1.6, -1025.2), (93.5, -888), -9),
        (3, (122.6, -849.4), (131.1, -841.5), 0),
        (3, (131.1, -841.5), (127.2, -851.6), 0),
        (8, (85, -887.4), (82.6, -890.6), 0),
    ),
    "Rotunda Santos da Cunha": (
        (1, (-583, 799.5), (-634.4, 707.5), 30),
        (1, (-615.7, 995.8), (-582.4, 931.7), -10),
        (8, (-597.1, 817.6), (-596, 798.9), 0),
        (8, (-539.1, 789.7), (-574.9, 787.3), -50),
    ),
    "Rua do Cruzeiro / Rua Padre Cruz": (
        (2, (-1017.6, 936.6), (-1009.1, 937.6), 0),
        (2, (-996.9, 945.8), (-994.7, 947.3), 0),
        (2, (-994.7, 947.3), (-988.2, 962.4), 0),
        (2, (-975.3, 945.3), (-994.7, 947.3), 0),
        (2, (-988.2, 962.4), (-1000.4, 978.2), 0),
        (2, (-1014.9, 997.1), (-1068.3, 1084.5), 27),
        (8, (-1001.7, 970.6), (-998.3, 950.9), 0),
        (8, (-967.8, 945.5), (-1001.9, 991.3), -27),
        (8, (-1016.1, 1009.3), (-1061.4, 1088.9), 27),
    ),
    "Hospital de Braga": (
        (4, (2189.6, -2086.2), (2172, -2111.3), 0),
        (4, (2172, -2111.3), (2165.6, -2101.4), 0),
        (4, (1960.3, -2120.4), (2095.5, -2167.7), -12),
    ),
    "Avenida Doutor António Alves Palha": (
        (8, (1629.2, 216.7), (1612.8, 220.1), 0),
        (8, (1678.9, 223.5), (1660.2, 226.6), -6),
        (8, (1632.9, 232.6), (1611.4, 241.7), 17),
        (8, (1675.3, 206.7), (1658, 210.4), 0),
    ),
    "Avenida Miguel Torga": (
        (8, (1561.8, 1243), (1289.4, 1557.4), -48),
        (8, (1266.9, 1564), (1191.8, 1585), 26),
        (8, (1327.5, 1573.6), (1308.7, 1577.1), 0),
        (8, (1280.9, 1583), (1212.5, 1616.1), 19),
        (8, (1328.2, 1576.2), (1327.5, 1573.6), 0),
    ),
    "Largo do Areal": (
        (8, (1033, -1356.2), (1036.6, -1333.8), 0),
        (2, (1016, -1332.3), (1025.5, -1331.9), 0),
    ),
    "Avenida General Carrilho da Silva Pinto": (
        (8, (2809.6, -960.8), (2805.6, -960.2), 0),
        (8, (2794.8, -981.7), (2794.6, -983.5), 0),
        (8, (2802.5, -953.4), (2809.6, -960.8), 0),
    ),
    "Avenida Imaculada Conceição": (
        (8, (-515.3, 796.8), (-497.8, 801.5), 0),
        (8, (-476.3, 831.5), (-477, 829.3), -4.2),
    ),
    "Avenida da Liberdade": (
        (7, (556.8, 769.2), (563.7, 787.3), 4),
        (8, (556.1, 771.2), (562, 785.4), 0),
        (8, (570.6, 744.2), (534, 660.3), 6),
    ),
    "Largo Santa Justa": (
        (1, (-25.9, 949.8), (-29.7, 960.3), 6),
        (7, (-22.5, 939), (-16.7, 940.5), 0),
        (8, (-16.7, 940.5), (-19.3, 887.6), 7),
        (1, (-22.5, 939), (-23.4, 942), 0),
        (8, (-34.3, 955), (-41.3, 966.1), 0),
        (8, (-27.1, 936.6), (-27.5, 939.4), 0),
    ),
    "Ecovia da Ribeira de Castro": (
        (7, (-940.8, -1450.5), (-942.3, -1456), 0),
    ),
    "Rua 5 de Outubro": (
        (2, (-616.6, 1338.8), (-616.8, 1357.7), -7),
        (7, (-612.4, 1376), (-764, 1574.7), 8),
        (7, (-418.2, 1263.8), (-612.4, 1376), -10),
        (8, (-611.6, 1355.1), (-611.5, 1355.6), 0),
    ),
    "Rua Frei Bartolomeu dos Mártires": (
        (8, (1528.6, -265.6), (1522.6, -263.4), 0),
        (8, (1540.2, -329.8), (1532.2, -329), 0),
        (8, (1515.6, -324.7), (1510.3, -322.6), 0),
    ),
    "Avenida Mestre José Veiga": (
        (8, (2039.2, -467.1), (2047.8, -451.8), -7),
    ),
    "Infias / EN 101": (
        (8, (486.1, -1147.5), (483.7, -1146.9), 0),
    ),
    "Avenida Frei Bartolomeu dos Mártires": (
        (8, (1727, 548), (1728.4, 549.2), 0),
        (8, (1704.2, 553), (1703.3, 558.3), 0),
    ),
}


# Lateral offsets in metres, to the right of each directed segment. These move
# the sampling strip onto the measured deck, never the mapped path or its length.
OFFSETS = {
    (-597.1, 817.6): (0, 0, -.55, -1.3), (-539.1, 789.7): (0, .2, -.4, 0, 0, 0, 0),
    (-318.9, -660.3): (-.3, 0, -.3), (-476.3, 831.5): (0, 0, .7),
    (1704.2, 553): (-2, 0, -1, 0), (1727, 548): (.65, 0), (1675.3, 206.7): (-2,),
    (375.6, -1074.9): (.5,), (-515.3, 796.8): (.8, 0), 1462465545: (-.4,),
    142906183: (0, 0, 0, 2.85, 1.6, 0, 1.2), 196223066: (0, -.15, 0, 0, .45),
    473336060: (.65,), 473336061: (-.15, .55), 1455095000: (-.9,),
    1463262573: (1.5,), 142907826: (3.15,), 151254453: (2.1,), 1069884277: (1.75,),
    147286002: (2.1, 2.1), 768955616: (-1.6,), 768955617: (-1.4,),
    151252802: (-1.6, 1.25), 151252804: (-1.25, 0, 1),
    151254454: (.4, -1.6, -.9), 151254455: (-1.6, 0, -1.65),
    1025358168: (0, 0, 1.5), 1025358169: (1, 0, 0),
    262578342: (.15, -1.35, -.8), 262578343: (-.3,), 262578345: (.8,),
    1324946437: (0, -2.05, -2.05), 1324946439: (1.3,),
    768955615: (0, 0, -1.35), 506837760: (-1.6,), 196223284: (-1,),
    1172606543: (-.9, -.9), 1472546606: (-.55,),
    262578340: (.6,), (2794.8, -981.7): (-.8, 0, .5),
}

# Where two flights fall inside one strip, select the layer using approximate
# elevations at the turns. These bounds reject other layers and handrails.
# No guide elevation is ever output, substituted or used in the regression.
FLIGHTS = {
    (-597.1, 817.6): (-23.69, -20.88, -20.8, -17.5, -15.67),
    (-539.1, 789.7): (-23.6, -22.95, -20.55, -18.68, -18.15, -17, -16.76, -15.67),
    (-318.9, -660.3): (-8.6, -11.35, -11.5, -14.2),
    (-476.3, 831.5): (-25.65, -22.64, -22.55, -19.96),
    (1704.2, 553): (0, .22, .24, 0, -.2), (1727, 548): (-.23, .1, .22),
    (1675.3, 206.7): (-4.45, -3.85), (375.6, -1074.9): (-1.3, -2.6),
    142906183: (-7, -4.25, -4.25, -1.05, -1.2, -4.3, -4.3, -7),
    196223066: (-9.7, -4, -4, -6.8, -6.8, -9.5),
    (1558.4, -1418.4): (11.3, 11.3, 11.3, 11.3),
    473336061: (8.18, 8.18, 8.2), 1455095000: (-25.65, -24.23),
    151252802: (1.6, -.15, -3.4), 151252804: (1.6, -1.3, -1.3, -3.2),
    151254454: (-7.5, -5, -5, -2.1), 151254455: (-2, -4.9, -4.9, -7.5),
    1025358168: (-8, -5.3, -5.2, -2.6), 1025358169: (-8.1, -5, -5, -2.5),
    262578342: (-3.1, -.3, -.3, -3.1), 262578343: (-5.6, -3.1), 262578345: (-3.1, -5.7),
    1324946437: (-2.5, -2.5, -.8, .1), 1324946439: (-2.9, 0),
    768955615: (-13.3, -11, -11, -8.6),
    768955616: (-8.6, -8.6), 768955617: (-8.6, -8.6),
    147286002: (30.9, 29.6, 28.7), (2794.8, -981.7): (4.8, 2.1, 2.1, -.35),
}


# The default is class 26 (bridge) followed by class 2 (ground). The following
# surveyed surfaces also form continuous strips in returns classified as
# unclassified (1), low vegetation (3) or buildings (6). Restrict those classes
# to these reviewed strips, using the height gates above for overlapping floors.
CLASSES = {
    (-318.9, -660.3): (26, 1, 2),
    142906183: (6, 1, 2), 196223066: (6, 1, 2), 473336060: (6,), 473336061: (6,),
    (1558.4, -1418.4): (6,), 1455095000: (1, 2), 259938945: (3, 2), 146497014: (1, 2), 1467159969: (1, 2),
    768955615: (26, 1, 2),
}


def sources():
    # Use the original adapter for coordinates and JS arithmetic for the exact
    # last chainage. Never retain the snapshot's import-time row numbers.
    script = """
        import {loadWorld} from './tools/snapshot.mjs'
        const roads = loadWorld().roads.filter(r => !r.underground && r.kind <= 9)
        console.log(JSON.stringify(roads.map(({p, name, kind, width, meta}) => {
          const s = [0]
          for (let i = 2; i < p.length; i += 2)
            s.push(s.at(-1) + Math.hypot(p[i] - p[i-2], p[i+1] - p[i-1]))
          return {way:meta?.[0] || 0, bridge:!!meta?.[2], p, name, kind, width, s}
        })))
    """
    raw = subprocess.check_output(["node", "--input-type=module", "-e", script], cwd=ROOT.parents[1])
    by_way, untagged = defaultdict(list), defaultdict(list)
    for road in json.loads(raw):
        p = road["p"]
        if road["way"] and road["bridge"]:
            by_way[road["way"]].append(road)
        if not road["way"]:
            untagged[road["kind"], tuple(p[:2]), tuple(p[-2:])].append(road)
    for name, ways in DECKS.items():
        for way in ways:
            if len(by_way[way]) != 1:
                raise ValueError(f"Check changed bridge {way}")
            yield by_way[way][0], name, 0
    for name, approaches in APPROACHES.items():
        for kind, a, b, span in approaches:
            rows = untagged[kind, a, b]
            if len(rows) != 1:
                raise ValueError(f"Check changed approach {kind} {a} {b}")
            yield rows[0], f"{name} approach", span


def station(u, h, grade):
    """Estimate centre height at u=0, rejecting rails, vehicles and other levels."""
    if len(h) < 3:
        return
    # Find the densest height band before fitting. At steep stairs, height
    # differences inside one sample can be a genuine part of the flight.
    mid = np.median(h)
    if np.ptp(h) > .5 and grade < .5:
        ordered = np.sort(h)
        count = np.searchsorted(ordered, ordered + .38) - np.arange(len(h))
        i = count.argmax()
        mid = np.median(ordered[i:i + count[i]])
    mask = abs(h - mid) < .16 + grade * abs(u)
    for _ in range(3):
        if mask.sum() < 3 or np.ptp(u[mask]) < .23 or abs(u[mask].mean()) > .85:
            return
        a, b = np.linalg.lstsq(np.column_stack([np.ones(mask.sum()), u[mask]]), h[mask], rcond=None)[0]
        mask = abs(h - a - b * u) < (.19 if grade > .5 else .10)
    if mask.sum() >= 3 and abs(b) <= grade + .08:
        return a


def sample(tree, cloud, road, distances):
    way, kind = road["way"], road["kind"]
    path = np.reshape(road["p"], (-1, 2))
    s = np.array(road["s"])
    key = way or tuple(road["p"][:2])
    offsets = OFFSETS.get(key, ())
    if np.any(np.diff(s) <= 0):
        raise ValueError(f"Zero-length road segment on {key}")
    if offsets and len(offsets) != len(s) - 1 or key in FLIGHTS and len(FLIGHTS[key]) != len(s):
        raise ValueError(f"Changed alignment {key}")
    classes = CLASSES.get(key, (26, 2))
    grade = .75 if kind == 9 else .3 if kind == 8 else .18
    half = .85 if kind >= 7 else min(road["width"] * .36, 2)
    reach = .85 if kind == 9 else 1.15
    values = np.full(len(distances), np.nan)
    used = np.zeros(len(distances), dtype=int)
    for j, d in enumerate(distances):
        i = max(0, np.searchsorted(s, d) - 1)
        v = (path[i+1] - path[i]) / (s[i+1] - s[i])
        normal = np.array([-v[1], v[0]])
        p = path[i] + v * (d - s[i]) + normal * (offsets[i] if offsets else 0)
        # The last flights of these ramps end at laterally displaced spans.
        # Stretch the survey trace to the landing, retaining the source chainage.
        if i == len(s) - 2:
            extra = {1025358168: 2.6, 1025358169: 2.6, 151254454: 1.55}.get(way, 0)
            p += v * extra * (d - s[i]) / (s[i+1] - s[i])
        # Both adjoining flights reach the shifted crown on João Paulo II.
        if way == 142906183 and i in (2, 4):
            p += v * 2.85 * ((d - s[i]) / (s[i+1] - s[i]) - (i == 4))
        ids = tree.query_ball_point(p, np.hypot(half, reach))
        delta = tree.data[ids] - p
        u = delta @ v
        valid = (abs(u) < reach) & (abs(delta @ normal) < half)
        h = cloud["y"][ids].astype(float)
        if key in FLIGHTS:
            valid &= abs(h - np.interp(d + u, s, FLIGHTS[key])) < .68
        for code in classes:
            mask = valid & (cloud["cls"][ids] == code)
            y = station(u[mask], h[mask], grade)
            if y is not None:
                values[j], used[j] = y, code
                break
    # A few isolated bins can still pick a lower street or a parallel railing.
    near = abs(distances[:, None] - distances)
    supported = np.isfinite(values)
    agree = abs(values[:, None] - values) < .14 + grade * near
    for _ in range(2):
        neighbours = (near < 4) & supported[None, :]
        supported &= (agree & neighbours).sum(axis=1) >= .52 * neighbours.sum(axis=1)
    return values, used, supported


def fit(s, h, tolerance):
    """Fit a continuous polyline, adding controls only where the grade changes."""
    indices = [0, len(s)-1]
    while True:
        indices.sort()
        knots = s[indices]
        basis = np.column_stack([np.interp(s, knots, row) for row in np.eye(len(knots))])
        y = np.linalg.lstsq(basis, h, rcond=None)[0]
        error = abs(basis @ y - h)
        i = error.argmax()
        if error[i] <= tolerance:
            return np.column_stack([knots, y])
        if i in indices:
            # At an endpoint, refine the adjacent interval.
            spans = [(b-a, a) for a, b in zip(indices, indices[1:]) if i in (a, b) and b > a+1]
            if not spans:
                raise ValueError("Unresolved profile at a joint")
            length, start = max(spans)
            i = start + length//2
        indices.append(i)


def grade_limit(kind):
    return .65 if kind == 9 else .28 if kind == 8 else .18


def profile(tree, cloud, road, name, span, verbose):
    way, kind, p = road["way"], road["kind"], road["p"]
    length = road["s"][-1]
    lo, hi = (length + span if span < 0 else 0), (span if span > 0 else length)
    if way == 570795471:
        # Only the crown of the private railway footbridge is visible.
        lo, hi = road["s"][1:3]
    if way == 1455900604:
        # The eastern landing and folded ramp are obscured by trees.
        hi = 30
    if not 0 <= lo < hi <= length:
        raise ValueError(f"Check extent {way} {p[:2]}")
    pitch = .5 if kind == 9 else 1.3
    d = np.linspace(lo, hi, int(np.ceil((hi - lo) / pitch)) + 1)
    y, cls, ok = sample(tree, cloud, road, d)
    count = int(ok.sum())
    name = road["name"] or name
    key = f"{way or p[:2]} {name}"
    gap = max(np.diff(np.r_[lo, d[ok], hi]))
    # Short, obscured intervals of São Martinho and João Paulo II have
    # measured support on both sides. A short Rio Este walk has a 4.8 m
    # gap between a measured landing and a continuous class 26 strip.
    max_gap = 8 if way in (1471840056, 142906183) else 5.2
    # The two Santos da Cunha ramps pass under the tree canopy. Use only
    # gaps bracketed by returns on the same flight, with a matching rise.
    santos = not way and tuple(p[:2]) in ((-597.1, 817.6), (-539.1, 789.7))
    if santos and ok[0] and ok[-1]:
        steps = np.diff(d[ok])
        grades = (np.diff(y[ok]) / steps)[steps > 5.2]
        if np.all((grades > .10) & (grades < .24)):
            max_gap = 12
    fraction = .6 if (way == 1172606541 or santos) and ok[0] and ok[-1] else .7
    edge_gap = max(d[ok][0] - lo, hi - d[ok][-1]) if count else hi - lo
    if count < 2 or count < fraction * len(d) or gap > max_gap or edge_gap > pitch:
        raise ValueError(f"Sparse coverage {key}, {count}/{len(d)}, largest gap {gap:.1f} m")
    fitted = fit(d, np.interp(d, d[ok], y[ok]), .065 if kind < 7 else .11)
    slope = max(abs(np.diff(fitted[:, 1]) / np.diff(fitted[:, 0])))
    if slope > grade_limit(kind):
        raise ValueError(f"Check level changes {key}, {slope:.1%}")
    controls = [[round(float(pos), 3), round(float(level), 2)] for pos, level in fitted]
    controls[0][0], controls[-1][0] = lo, hi
    codes = "+".join(str(c) for c in sorted(set(cls[ok]), reverse=True))
    evidence = f"{name}, DGT {codes}, {count}/{len(d)} stations"
    if (way or tuple(p[:2])) in OFFSETS:
        evidence += ", lateral sampling"
    if gap > 4:
        evidence += f", {gap:.1f} m interpolated"
    if way == 570795471:
        evidence += ", crown only"
    if way == 1455900604:
        evidence += ", eastern landing obscured"
    if verbose:
        print(key, f"{count}/{len(d)}, gap {gap:.1f} m, max {slope:.1%}", controls)
    return dict(way=way, kind=kind, start=p[:2], end=p[-2:], profile=controls, evidence=evidence)


def decks(cloud, verbose, lines):
    tree = cKDTree(np.column_stack([cloud["x"], cloud["z"]]))
    joins = defaultdict(list)
    result = []
    errors = []
    selected = set()
    for road, name, span in lines:
        p = road["p"]
        key = road["way"], road["kind"], tuple(p[:2]), tuple(p[-2:])
        if key in selected:
            raise ValueError(f"Duplicate selection {key}")
        selected.add(key)
        try:
            deck = profile(tree, cloud, road, name, span, verbose)
        except ValueError as exc:
            errors.append(str(exc))
            continue
        result.append(deck)
        first, last = deck["profile"][0], deck["profile"][-1]
        if first[0] == 0:
            joins[tuple(deck["start"])].append(first)
        if last[0] == road["s"][-1]:
            joins[tuple(deck["end"])].append(last)
    # Each edge of a split bridge has its own fit. Shared landings must agree.
    for point, ends in joins.items():
        levels = [end[1] for end in ends]
        if max(levels) - min(levels) > .20:
            errors.append(f"Review joint {point} {levels}")
        for end in ends:
            end[1] = round(float(np.median(levels)), 2)
    for record in result:
        s, y = np.array(record["profile"]).T
        grade = grade_limit(record["kind"])
        if np.any(np.diff(s) <= 0) or np.any(abs(np.diff(y)) > grade * np.diff(s)):
            errors.append(f"Check joined profile {record['evidence']}")
    if errors:
        raise ValueError("\n".join(errors))
    return result


# The ground grid follows the top slab in these particular gaps. Preserve the
# lower grade between visible class 2 returns or exposed 50 cm DGT MDT samples.
# Coordinates are local x, z, y. Width is the full affected strip in metres.
# Do not carve through a street between an elevated deck and a deeper tunnel.
def lower(label, width, *points):
    x, z, y = np.diff(np.array(points), axis=0).T
    lengths = np.hypot(x, z)
    if len(points) < 2 or width <= 0 or np.any(lengths <= 0) or np.any(abs(y) > .18 * lengths):
        raise ValueError(f"Check lower grade {label}")
    return dict(points=points, width=width, evidence=label)


LOWER = [
    lower("Hospital de Braga, north service road, class 2 either side of both viaducts", 5,
          (2149.4, -2104, 78.47), (2158.5, -2097.9, 78.52), (2166.1, -2093, 78.58),
          (2173.7, -2088.2, 78.71), (2181.3, -2083.4, 78.95), (2193.9, -2075.3, 79.87),
          (2199, -2072.2, 80.37)),
    lower("Hospital de Braga, south service road, class 2 either side of both viaducts", 5,
          (2145, -2096.9, 78.46), (2152.6, -2092.1, 78.49), (2162.7, -2085.6, 78.57),
          (2167.8, -2082.4, 78.67), (2175.4, -2077.6, 78.85), (2188, -2069.5, 79.2),
          (2193.1, -2066.3, 79.35)),
    lower("Hospital de Braga, emergency access, class 2 across the viaduct gap", 4.4,
          (2092.4, -2156.6, 76.99), (2096.5, -2162.2, 77.07),
          (2100, -2167.1, 77.44), (2103.5, -2172, 77.54)),
    lower("Avenida João Paulo II below the Sameiro stairs, class 2 on open bends", 6,
          (4402.2, 891.8, 347.02), (4403.9, 882.9, 347.39),
          (4408.5, 859.4, 348.34), (4410, 850.5, 348.65)),
    lower("Infias below EN 101, westbound, class 2 between exposed approaches", 3.6,
          (563.6, -1434.5, -5.97), (551.6, -1434.3, -6.09),
          (515.6, -1433.7, -6.31), (512.6, -1433.7, -6.31)),
    lower("Infias below EN 101, eastbound, class 2 between exposed approaches", 3.6,
          (506, -1428.7, -6.22), (515, -1428.6, -6.16),
          (551, -1429.5, -5.99), (557, -1429.6, -5.91)),
    lower("EN 101 below the EN 101 viaduct, class 2 across the MDT step", 9.9,
          (148.2, -2193.7, -43.4), (139.5, -2198.7, -44.13),
          (127.4, -2205.6, -45.2), (120.4, -2209.6, -45.82)),
    lower("Rua da Fonte under Avenida São Pedro de Maximinos, class 2 by the retaining wall", 4.4,
          (-905.4, 507.9, -25.96), (-908.1, 513.3, -25.85), (-914.4, 525.8, -25.66),
          (-917.2, 531.1, -25.6), (-920.7, 538.3, -25.66), (-924, 545.5, -25.87)),
    lower("Maximinos below Rua do Cruzeiro and Rua Padre Cruz, class 2 mean of paired track beds", 8,
          (-1000.4, 920, -26.87), (-1004.6, 960, -26.89),
          (-1010.9, 1012, -26.9), (-1012.9, 1030, -26.93)),
    lower("Rua Frei José Vilaça below the railway, class 2 and MDT", 6.8,
          (-1119.8, 1662.8, -41.99), (-1122.8, 1662.4, -42.04),
          (-1134.7, 1660.6, -41.92), (-1137.7, 1660.4, -41.86), (-1143.7, 1660.2, -41.6)),
    lower("Rua Frei José Vilaça south walk, class 2 under the railway", 1.8,
          (-1119.3, 1666.6, -42.02), (-1122.3, 1666.1, -42.09),
          (-1134.1, 1664.2, -41.98), (-1136.2, 1663.9, -41.96)),
    lower("Rua Frei José Vilaça north walk, lower class 2 band beside the retaining wall", 1.8,
          (-1109.2, 1659.3, -41.61), (-1115.1, 1658, -41.8), (-1120.9, 1656.7, -41.93),
          (-1132.8, 1655, -41.87), (-1140.7, 1653.8, -41.64), (-1148.7, 1653.3, -41.23),
          (-1156.7, 1653.5, -40.68), (-1166.7, 1654, -39.98), (-1174.6, 1654.9, -39.4),
          (-1182.6, 1656, -38.82)),
    lower("Rua Victor de Sá uphill, class 2 bracketing the offset footbridge", 3.9,
          (1867.9, 1285.2, 21.58), (1865.8, 1294, 22.57), (1862.8, 1299.2, 23.3),
          (1861.9, 1300.8, 23.54), (1855.9, 1304.7, 24.45), (1850.9, 1308, 25.06)),
    lower("Rua Victor de Sá downhill, class 2 bracketing the offset footbridge", 3.9,
          (1847.1, 1320.3, 26.29), (1857.2, 1313.9, 24.95), (1864.9, 1309.1, 23.98),
          (1869.8, 1303.2, 23.25), (1871.9, 1299.4, 22.82)),
    lower("Avenida Padre Júlio Fragata under Largo do Areal, eastbound, class 2 and MDT", 6.8,
          (998, -1333, 18.5), (1002, -1333.7, 18.55), (1038.4, -1340.4, 18.97), (1045.2, -1341.6, 19.04)),
    lower("Avenida Padre Júlio Fragata under Largo do Areal, westbound, class 2 and MDT", 6.8,
          (1045.7, -1351.7, 19.02), (1037.8, -1350.4, 18.89),
          (1001.3, -1344.2, 18.26), (996.4, -1343.3, 18.16)),
    lower("Avenida Padre Júlio Fragata below Regimento de Infantaria, westbound, MDT", 6.8,
          (885.5, -1328, 13.61), (880.5, -1327.4, 13.36), (845.8, -1322.9, 11.65), (839.8, -1322.1, 11.35)),
    lower("Avenida Padre Júlio Fragata below Regimento de Infantaria, eastbound, MDT", 6.8,
          (837.8, -1311.3, 11.19), (845.8, -1312.2, 11.58), (869.6, -1314.8, 12.72), (879.6, -1315.9, 13.24)),
    lower("Walk below Regimento de Infantaria, MDT and class 2 along the lower edge", 1.8,
          (837.4, -1325.7, 11.12), (845.3, -1326.7, 11.52), (884, -1331.7, 13.42), (887, -1332.1, 13.6)),
    lower("Avenida João Paulo II under Rotunda Ibero-Americana, eastbound, class 2 and MDT", 6.8,
          (2304.1, -723.1, -11.18), (2306.8, -724.4, -11.12), (2323, -732.4, -10.49), (2328.4, -735, -10.38)),
    lower("Avenida João Paulo II under Rotunda Ibero-Americana, westbound, class 2 and MDT", 6.8,
          (2326.9, -743.3, -10.25), (2321.5, -740.7, -10.45), (2308, -734.1, -10.79), (2300.8, -730.6, -11.22)),
    lower("Rua São Martinho below Avenida António Macedo, MDT either side of the covered road", 9.9,
          (-439.2, -394.2, -15.47), (-442.6, -402.5, -15.96), (-451.3, -423.4, -17.6), (-454.4, -431.2, -18.04)),
    lower("Rua São Martinho east walk, MDT outside the covered path", 1.8,
          (-450.1, -433.6, -18.22), (-448.1, -429, -18.06), (-439, -407.9, -16.15), (-437, -403.3, -16.06),
          (-435.5, -399.6, -15.75), (-433.1, -394.1, -15.27)),
    lower("Rua São Martinho west walk, MDT outside the covered path", 1.8,
          (-456.2, -422, -17.44), (-454.1, -416.4, -16.9), (-446.4, -396.8, -15.59), (-444.6, -392.2, -15.49)),
    lower("Avenida Padre Júlio Fragata, middle level below Clermont Ferrand, class 2 and MDT eastbound", 6.8,
          (1349.2, -1386.3, 9.06), (1354.1, -1385.5, 8.97), (1372.5, -1380.7, 7.97),
          (1378.1, -1378.8, 7.84), (1383.6, -1376.2, 7.61)),
    lower("Avenida Padre Júlio Fragata, middle level below Clermont Ferrand, class 2 and MDT westbound", 6.8,
          (1393.4, -1384, 8.16), (1388.2, -1386.9, 8.3), (1369.4, -1393.8, 8.97),
          (1363.6, -1395.4, 9.18)),
    lower("Walk beneath both Avenida Clermont Ferrand spans, class 2 and MDT between decks", 1.8,
          (1565.3, -1528.5, 10.64), (1561.2, -1529.9, 10.56), (1540.4, -1554.3, 10.6), (1537.6, -1557.6, 10.62)),
    lower("Walk beside Avenida Clermont Ferrand abutment, MDT", 1.8,
          (1535.8, -1535.2, 10.57), (1538.7, -1531.2, 10.54), (1545.5, -1521.7, 10.57), (1545.4, -1517.4, 10.5)),
    lower("Walk below Avenida Doutor Artur Soares, south side, class 2 and MDT", 1.8,
          (106.3, -854.9, -1.59), (108.8, -856.6, -1.59), (125.5, -867.6, -1.68), (128, -869.3, -1.65)),
    lower("Walk below Avenida Doutor Artur Soares, north side, MDT", 1.8,
          (112.9, -886, -2.23), (109.6, -883.8, -2.23), (98.3, -877.4, -2.34), (95.7, -875.9, -2.31)),
    lower("Ecovia do Rio Este below Avenida da Liberdade, exposed path MDT", 2.2,
          (582.3, 754.1, -27.5), (580.4, 754.8, -27.57), (573.7, 757.3, -27.59), (548.9, 766.8, -27.65)),
    lower("Ecovia do Rio Este below Frei Bartolomeu, exposed path MDT", 2.2,
          (1596.1, -72.7, -11.99), (1593.8, -70, -11.96), (1590.8, -67.3, -11.92),
          (1572.2, -47.2, -11.66), (1569.5, -43.6, -11.54)),
    lower("Opposite Rio Este walk below Frei Bartolomeu, inferred between exposed MDT ends", 1.5,
          (1572.8, -29.8, -11.53), (1574.6, -32.2, -11.6),
          (1596.3, -60, -11.78), (1598, -62.2, -11.78)),
    lower("Ecovia do Rio Este below Rua Bernardo Sequeira, exposed path MDT", 2.2,
          (1303.3, 257.4, -15.54), (1299.6, 261.2, -15.64), (1289, 271.4, -15.58), (1285.8, 274.5, -15.57)),
    lower("Rua Cidade do Porto, class 2 and MDT, inferred from the open ramp to the portal", 6.8,
          (-559.5, 878.9, -31.92), (-561.2, 881.4, -31.73), (-564.6, 886.3, -31.34),
          (-566.6, 889.2, -31.12), (-570.3, 894.6, -30.3),
          (-572.9, 898.8, -29.67), (-576, 903.9, -29.1)),
    lower("Circular Norte at Rua Nova da Estação, class 2 to the east portal edge", 6.8,
          (-826.8, 117.8, -37.14), (-823.3, 108.4, -36.88), (-821.6, 103.7, -36.74), (-820.9, 101.9, -36.69)),
    lower("Circular Norte at Rua Nova da Estação, class 2 to the west portal edge", 6.8,
          (-830.4, 100.9, -36.51), (-831.1, 102.8, -36.58), (-831.8, 104.6, -36.63), (-835.3, 114, -37.01)),
    lower("Agrolongo portal, class 2 and MDT, last two metres inferred", 3.6,
          (-108.2, -318.3, 2.96), (-101.2, -318.7, 2.07), (-95.2, -319, 1.33), (-89.2, -319.3, .75),
          (-83.2, -319.6, .15), (-77.3, -319.9, -.41), (-75.1, -320, -.56)),
    lower("Dom João II portal, class 2 and MDT, last two metres inferred", 3.6,
          (2515.5, -614.9, -3.88), (2516.3, -623.8, -5.09), (2516.9, -629.8, -5.74), (2517.4, -635.8, -6.24),
          (2517.7, -638.8, -6.44), (2518, -641.9, -6.59)),
    lower("Clermont Ferrand, class 2 to the portal below Avenida Padre Júlio Fragata", 3.6,
          (1328.2, -1420.8, 3.76), (1327.6, -1416.9, 3.61), (1327.3, -1414.9, 3.55)),
    lower("Covered parking access south of Robert Smith, west portal, open aisle MDT", 4.4,
          (1869.7, 1122.3, 7.6), (1870.7, 1127.9, 7.6), (1873.1, 1130.1, 7.6), (1874.6, 1131.4, 7.6)),
    lower("Covered parking access south of Robert Smith, east portal, open ramp MDT", 4.4,
          (1889.8, 1129.7, 8.93), (1891.7, 1129.4, 9.09), (1897.2, 1128.7, 9.79), (1900.9, 1128.1, 10.22)),
    lower("Frei Bartolomeu at the south portal, class 2 below the middle ring", 6.8,
          (1531.1, -264.9, -14.93), (1531.7, -261.9, -14.78), (1532.2, -258.9, -14.7)),
]


def projected_tiles(files, lines):
    """Clip the original DGT tiles in PT-TM06 before projecting to local metres."""
    import laspy
    from pyproj import Transformer

    # A 7 m envelope around 5 m stations covers the lateral offsets and both
    # ends of every sample strip. Skip distant points before reprojection.
    centres = []
    for road, _, _ in lines:
        s = road["s"]
        d = np.linspace(0, s[-1], int(np.ceil(s[-1] / 5)) + 1)
        x, z = np.reshape(road["p"], (-1, 2)).T
        centres.append(np.column_stack([np.interp(d, s, x), np.interp(d, s, z)]))
    x, z = np.concatenate(centres).T
    project = Transformer.from_crs(4326, 3763, always_xy=True)
    e, n = project.transform(-8.425 + x / 83427.9, 41.55 - z / 111062.1)
    tree = cKDTree(np.column_stack([e, n]))
    local = Transformer.from_crs(3763, 4326, always_xy=True)
    for path in files:
        with laspy.open(path) as src:
            for pts in src.chunk_iterator(250_000):
                xy = np.column_stack([pts.x, pts.y])
                near = tree.query(xy, distance_upper_bound=7)[0] < 7
                keep = near & (pts.withheld == 0) & np.isin(pts.classification, (1, 2, 3, 6, 26))
                if not keep.any():
                    continue
                lon, lat = local.transform(*xy[keep].T)
                tile = np.empty(len(lon), dtype=[("x", "f4"), ("z", "f4"), ("y", "f4"), ("cls", "u1")])
                tile["x"] = (lon + 8.425) * 83427.9
                tile["z"] = (41.55 - lat) * 111062.1
                tile["y"] = np.asarray(pts.z)[keep] - 185
                tile["cls"] = pts.classification[keep]
                yield tile


def prepare(folder, verbose):
    clips, tiles = sorted(folder.glob("*.npy")), sorted(folder.glob("*.laz"))
    if not clips and not tiles:
        raise ValueError(f"No DGT tiles in {folder}")
    if clips and tiles:
        raise ValueError("Keep projected clips separate from original DGT tiles")
    lines = list(sources())
    data = [np.load(f, allow_pickle=False) for f in clips] if clips else list(projected_tiles(tiles, lines))
    if not data:
        raise ValueError(f"No DGT coverage in {folder}")
    cloud = np.concatenate(data)
    if not {"x", "z", "y", "cls"}.issubset(cloud.dtype.names or ()) or not np.isfinite(cloud["y"]).all():
        raise ValueError("Provide structured x, z, y, cls arrays with finite heights")
    upper = decks(cloud, verbose, lines)
    parts = ['{', '  "inferred": true,', '  "source": ' + json.dumps(SOURCE, ensure_ascii=False) + ',']
    for name, records in (("decks", upper), ("lower", LOWER)):
        parts.append(f'  "{name}": [')
        parts.append(",\n".join("    " + json.dumps(r, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
                                for r in records))
        parts.append('  ],' if name == "decks" else "  ]")
    print(f"{len(upper)} deck profiles and {len(LOWER)} lower grades")
    return "\n".join(parts + ["}", ""])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path, help="Directory of DGT .laz tiles or projected .npy clips")
    parser.add_argument("--out", type=Path, default=ROOT / "bridge-profiles.json")
    parser.add_argument("--check", action="store_true", help="Compare rebuilt data without overwriting the file")
    parser.add_argument("--verbose", action="store_true")
    args = parser.parse_args()
    data = prepare(args.folder, args.verbose)
    if args.check:
        if data != args.out.read_text(encoding="utf-8"):
            raise SystemExit(f"Out of date: {args.out}")
    else:
        args.out.write_text(data, encoding="utf-8", newline="\n")
