"""
Fabrique public/3d/mannequin.bin à partir du corps de base de MakeHuman (licence CC0).

Tu n'as PAS besoin de lancer ce script pour utiliser le site : le fichier est déjà prêt.
Il sert seulement si tu veux changer la pose ou les morphologies.

  1. Télécharge dans un dossier « source » les fichiers du dépôt makehumancommunity/makehuman :
     data/3dobjs/base.obj, data/rigs/default.mhskel, data/rigs/default_weights.mhw
     et, dans un sous-dossier « t », les .target de data/targets/macrodetails listés plus bas.
  2. python3 generer.py chemin/vers/source chemin/vers/public/3d/mannequin.bin

Unité : 1 = 10 cm.
"""
import json, struct, sys
from pathlib import Path
import numpy as np

SRC, SORTIE = Path(sys.argv[1]), Path(sys.argv[2])

# ---------- lecture ----------
V, groupes, cur = [], {}, None
for l in open(SRC / 'base.obj'):
    p = l.split()
    if not p: continue
    if p[0] == 'v': V.append([float(x) for x in p[1:4]])
    elif p[0] == 'g': cur = p[1]
    elif p[0] == 'f': groupes.setdefault(cur, []).append([int(x.split('/')[0]) - 1 for x in p[1:]])
V = np.array(V)

def cible(nom):
    d = np.zeros_like(V)
    for l in open(SRC / 't' / nom):
        if l[0] == '#' or not l.strip(): continue
        i, x, y, z = l.split()
        d[int(i)] = [float(x), float(y), float(z)]
    return d

sq = json.load(open(SRC / 'default.mhskel'))
poids = json.load(open(SRC / 'default_weights.mhw'))['weights']
def joint(M, os, bout='head'):
    return M[sq['joints'][sq['bones'][os][bout]]].mean(0)
enfants = {}
for n, b in sq['bones'].items(): enfants.setdefault(b['parent'], []).append(n)
def descend(n):
    r = [n]
    for e in enfants.get(n, []): r += descend(e)
    return r
# Le collant (qui sert à coudre les habits) suit les points du corps les plus proches.
peau = np.unique([i for q in groupes['body'] for i in q])
suiveurs = np.unique([i for q in groupes['helper-tights'] for i in q])
dist = np.linalg.norm(V[suiveurs][:, None] - V[peau][None], axis=2)
pres = np.argsort(dist, axis=1)[:, :6]
inv = 1 / (np.take_along_axis(dist, pres, 1) + .01) ** 2
inv /= inv.sum(1, keepdims=True)
def masque(noms):
    w = np.zeros(len(V))
    for n in noms:
        for i, x in poids.get(n, []): w[int(i)] += x
    w[suiveurs] = (w[peau][pres] * inv).sum(1)
    return np.clip(w, 0, 1)

# ---------- pose : bras le long du corps ----------
def rot(axe, deg):
    a = np.asarray(axe, float); a /= np.linalg.norm(a); t = np.radians(deg)
    K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K

def poser(M):
    P = M.copy()
    for c, s in (('L', 1), ('R', -1)):
        for os, axe, deg in ((f'shoulder01.{c}', (0, 0, 1), -s * 8), (f'upperarm01.{c}', (0, 0, 1), -s * 21)):
            w = masque(descend(os))[:, None]; o = joint(P, os)
            P = P * (1 - w) + ((P - o) @ rot(axe, deg).T + o) * w
        w = masque(descend(f'upperleg01.{c}'))[:, None]; o = joint(P, f'upperleg01.{c}')
        P = P * (1 - w) + ((P - o) @ rot((0, 0, 1), -s * 4.5).T + o) * w
        ep, co, po = joint(P, f'upperarm01.{c}'), joint(P, f'lowerarm01.{c}'), joint(P, f'wrist.{c}')
        axe = np.cross(po - co, co - ep)
        w = masque(descend(f'lowerarm01.{c}'))[:, None]
        P = P * (1 - w) + ((P - co) @ rot(axe, 27).T + co) * w
    return P

U = 'universal-%s-young-%s-%s.target'
homme = V + .85 * cible('african-male-young.target') + .4 * cible('universal-male-young-averagemuscle-minweight.target') + .55 * cible('male-young-averagemuscle-averageweight-idealproportions.target')
femme = V + cible('african-female-young.target') + .55 * cible('female-young-averagemuscle-averageweight-idealproportions.target')
formes = {
    'homme': homme,
    'homme-': homme + .75 * cible(U % ('male', 'averagemuscle', 'minweight')),
    'homme+': homme + 1.15 * cible(U % ('male', 'averagemuscle', 'maxweight')) + .38 * cible(U % ('male', 'maxmuscle', 'maxweight')),
    'femme': femme,
    'femme-': femme + .75 * cible(U % ('female', 'averagemuscle', 'minweight')),
    'femme+': femme + 1.15 * cible(U % ('female', 'averagemuscle', 'maxweight')) + .25 * cible(U % ('female', 'maxmuscle', 'maxweight')),
}
bras = np.maximum(masque(descend('upperarm01.L')), masque(descend('upperarm01.R')))
corps_f = [q for g in ('body', 'helper-l-eye', 'helper-r-eye') for q in groupes[g]]
# Le buste est toujours couvert par un haut et un bas : on enlève ces faces pour alléger le fichier.
corps_f = [q for q in corps_f if not all(.35 < V[i, 1] < 3.0 and bras[i] < .05 and abs(V[i, 0]) < 1.6 for i in q)]
collant_f = groupes['helper-tights']

def compacte(faces):
    ids = np.unique([i for q in faces for i in q]); inv = {v: k for k, v in enumerate(ids)}
    return ids, np.array([[inv[i] for i in q] + ([inv[q[2]]] if len(q) == 3 else []) for q in faces])

poses = {}
for n, M in formes.items():
    P = poser(M); P[:, 1] -= P[np.unique([i for q in groupes['body'] for i in q]), 1].min(); poses[n] = P
TAILLE = {'homme': 18.0, 'femme': 16.8}  # 1 m 80 et 1 m 68
for s in TAILLE:
    k = TAILLE[s] / poses[s][np.unique([i for q in groupes['body'] for i in q]), 1].max()
    for n in poses:
        if n.startswith(s): poses[n] = poses[n] * k

ids_c, f_c = compacte(corps_f)
ids_v, f_v = compacte(collant_f)

# ---------- tours de poitrine, taille, hanches (cm) mesurés sur le collant ----------
def tour(P, y0, r=.13):
    ok = (np.abs(V[ids_v][:, 1] - y0) < r) & (bras[ids_v] < .1)
    pts = P[ids_v][ok][:, [0, 2]]
    pts = pts[np.lexsort((pts[:, 1], pts[:, 0]))]
    def demi(pp):
        h = []
        for p in pp:
            while len(h) > 1 and np.cross(h[-1] - h[-2], p - h[-2]) <= 0: h.pop()
            h.append(p)
        return h[:-1]
    h = np.array(demi(pts) + demi(pts[::-1]))
    return float(np.linalg.norm(h - np.roll(h, 1, 0), axis=1).sum() * 10)
import warnings; warnings.filterwarnings('ignore')
def cross2(a, b): return a[0] * b[1] - a[1] * b[0]
_c = np.cross
np.cross = lambda a, b: cross2(a, b) if len(a) == 2 else _c(a, b)
mesures = {}
for n, P in poses.items():
    mesures[n] = dict(poitrine=round(tour(P, 3.75), 1), taille=round(tour(P, 1.85), 1), hanches=round(tour(P, .1), 1), hauteur=round(float(P[ids_c][:, 1].max() * 10), 1))
    print(n, mesures[n])

# ---------- écriture ----------
morceaux, plan = [], {}
def ajoute(nom, arr):
    b = arr.tobytes(); pos = sum(len(m) for m in morceaux)
    plan[nom] = dict(debut=pos, taille=int(arr.size), type=str(arr.dtype))
    morceaux.append(b + b'\0' * (-len(b) % 4))
def par_colonne(a): return a.T.reshape(-1)
echelles = {}
for lot, ids in (('corps', ids_c), ('collant', ids_v)):
    base = poses['homme'][ids]
    ajoute(f'{lot}.homme', par_colonne(np.round(base * 1500).astype('int16')))
    for n, ref in (('femme', 'homme'), ('homme-', 'homme'), ('homme+', 'homme'), ('femme-', 'femme'), ('femme+', 'femme')):
        d = poses[n][ids] - poses[ref][ids]; e = float(np.abs(d).max() / 127)
        echelles[f'{lot}.{n}'] = e
        ajoute(f'{lot}.{n}', par_colonne(np.round(d / e).astype('int8')))
    ajoute(f'{lot}.repos', par_colonne(np.round(V[ids] * (12 if lot == 'corps' else 3000)).astype('int8' if lot == 'corps' else 'int16')))
    ajoute(f'{lot}.bras', np.round(bras[ids] * 255).astype('uint8'))
for lot, f in (('corps', f_c), ('collant', f_v)):
    plat = f.reshape(-1).astype(int)
    ajoute(f'{lot}.faces', np.diff(plat, prepend=0).astype('int16'))
artic = {n: {k: [round(float(x), 3) for x in v] for k, v in dict(
    epaule=joint(poses[n], 'upperarm01.L') , coude=joint(poses[n], 'lowerarm01.L'), poignet=joint(poses[n], 'wrist.L'),
    hanche=joint(poses[n], 'upperleg01.L'), genou=joint(poses[n], 'lowerleg01.L'), cheville=joint(poses[n], 'foot.L'), cou=joint(poses[n], 'neck01'), tete=joint(poses[n], 'head')).items()} for n in ('homme', 'femme')}
repos = {k: [round(float(x), 3) for x in joint(V, b)] for k, b in dict(epaule='upperarm01.L', coude='lowerarm01.L', poignet='wrist.L').items()}
tete = json.dumps(dict(plan=plan, echelles=echelles, mesures=mesures, articulations=artic, repos=repos), separators=(',', ':')).encode()
tete += b' ' * (-len(tete) % 4)
SORTIE.write_bytes(struct.pack('<I', len(tete)) + tete + b''.join(morceaux))
print('sommets corps', len(ids_c), 'faces', len(f_c), '| collant', len(ids_v), len(f_v), '|', SORTIE.stat().st_size // 1024, 'Ko')
print(artic['homme'], repos)
