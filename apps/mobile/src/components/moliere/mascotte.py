"""Le petit Molière : mascotte dessinée comme une illustration d'un seul bloc.

Pas de contours : des aplats qui se fondent (mêmes couleurs, formes organiques),
le volume vient des ombres et des reflets, comme les personnages de Duolingo.
"""
import math

INK = "#1F1A26"
HAIR = "#2B2633"
HAIR_SH = "#1B1720"
HAIR_HI = "#4A4357"
SKIN = "#FAD7B8"
SKIN_SH = "#F0BC97"
SKIN_DEEP = "#E3A47E"
BLUSH = "#FF8F8C"
COAT = "#2846FF"
COAT_SH = "#1A33D6"
COAT_HI = "#5470FF"
WHITE = "#FFFFFF"
WHITE_SH = "#DCE1F2"
SHOE = "#231E2B"
SHOE_HI = "#4A4357"


def scallop(points, bulge, center, inward=False):
    """Suite de boucles : chaque segment entre deux points est bombé (vers l'extérieur ou l'intérieur)."""
    cx, cy = center
    d = ""
    for (x1, y1), (x2, y2) in zip(points, points[1:]):
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        nx, ny = mx - cx, my - cy
        n = math.hypot(nx, ny) or 1
        k = -bulge if inward else bulge
        d += f" Q{mx + nx / n * k:.1f} {my + ny / n * k:.1f} {x2:.1f} {y2:.1f}"
    return d


HEAD = "M100 74 C136 74 159 98 159 129 C159 162 134 184 100 184 C66 184 41 162 41 129 C41 98 64 74 100 74 Z"
HAIRLINE = [(156, 124), (151, 106), (138, 95), (119, 92), (100, 95), (81, 92), (62, 95), (49, 106), (44, 124)]


def defs(uid):
    return (f'<defs>'
            f'<clipPath id="{uid}-head"><path d="{HEAD}"/></clipPath>'
            f'<radialGradient id="{uid}-blush" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="{BLUSH}" stop-opacity="0.8"/><stop offset="1" stop-color="{BLUSH}" stop-opacity="0"/></radialGradient>'
            f'</defs>')


def eyes(mood, blink=False):
    s = ""
    for cx in (80, 120):
        side = 1 if cx > 100 else -1
        if blink and mood not in ("proud", "cheer", "sleepy"):
            s += f'<path d="M{cx - 10} 134 C{cx - 5} 139 {cx + 5} 139 {cx + 10} 134 C{cx + 5} 136.6 {cx - 5} 136.6 {cx - 10} 134 Z" fill="{INK}"/>'
        elif mood in ("proud", "cheer"):
            s += f'<path d="M{cx - 10} 136 C{cx - 6} 126 {cx + 6} 126 {cx + 10} 136 C{cx + 6} 131 {cx - 6} 131 {cx - 10} 136 Z" fill="{INK}"/>'
        elif mood == "sleepy":
            s += f'<path d="M{cx - 10} 133 C{cx - 5} 140 {cx + 5} 140 {cx + 10} 133 C{cx + 5} 137 {cx - 5} 137 {cx - 10} 133 Z" fill="{INK}"/>'
        else:
            big = mood == "surprised"
            rx, ry = (11.5, 14) if big else (10.5, 12.5)
            s += (f'<ellipse cx="{cx}" cy="133" rx="{rx}" ry="{ry}" fill="{INK}"/>'
                  f'<ellipse cx="{cx}" cy="{133 + ry * 0.48:.1f}" rx="{rx * 0.6:.1f}" ry="{ry * 0.32:.1f}" fill="#54436A"/>'
                  f'<ellipse cx="{cx + 3.8}" cy="{133 - ry * 0.4:.1f}" rx="{4.4 if big else 4}" ry="{4.8 if big else 4.4}" fill="{WHITE}"/>'
                  f'<circle cx="{cx - 4}" cy="{133 + ry * 0.36:.1f}" r="1.8" fill="{WHITE}"/>'
                  f'<path d="M{cx + side * (rx - 2)} {133 - ry * 0.5:.1f} C{cx + side * (rx + 2)} {133 - ry * 0.62:.1f} {cx + side * (rx + 4)} {133 - ry * 0.8:.1f} {cx + side * (rx + 4.5)} {133 - ry * 0.98:.1f} '
                  f'C{cx + side * (rx + 1)} {133 - ry * 0.85:.1f} {cx + side * (rx - 1)} {133 - ry * 0.72:.1f} {cx + side * (rx - 3)} {133 - ry * 0.68:.1f} Z" fill="{INK}"/>')
    brow = lambda x, y, rot: f'<rect x="{x - 7}" y="{y - 2.2}" width="14" height="4.4" rx="2.2" fill="{HAIR}" transform="rotate({rot} {x} {y})"/>'
    if mood == "kind":
        s += brow(79, 113, 12) + brow(121, 113, -12)
    elif mood == "surprised":
        s += brow(79, 108, -6) + brow(121, 108, 6)
    elif mood in ("happy", "proud", "cheer"):
        s += brow(79, 112, -4) + brow(121, 112, 4)
    return s


def mouth(mood):
    if mood == "happy":
        return f'<path d="M91 157 C94 165 106 165 109 157 C106 160 94 160 91 157 Z" fill="{INK}"/>'
    if mood in ("proud", "cheer"):
        return (f'<path d="M88 155 C90 170 110 170 112 155 C104 157.5 96 157.5 88 155 Z" fill="{INK}"/>'
                f'<path d="M94 163.5 C97 167 103 167 106 163.5 C103 161.5 97 161.5 94 163.5 Z" fill="#FF6D79"/>')
    if mood == "kind":
        return f'<path d="M93.5 158.5 C96 162.5 104 162.5 106.5 158.5 C104 160.4 96 160.4 93.5 158.5 Z" fill="{INK}"/>'
    if mood == "surprised":
        return f'<ellipse cx="100" cy="160" rx="6.2" ry="7.6" fill="{INK}"/><ellipse cx="100" cy="163.6" rx="3.8" ry="2.8" fill="#FF6D79"/>'
    return f'<ellipse cx="100" cy="159" rx="3.8" ry="2.8" fill="{INK}"/>'


def quill():
    """Plume d'oie (repère local : la base est en 0,0, la plume monte vers la droite)."""
    return (f'<path d="M0 0 C3 -16 14 -36 34 -52 C33 -34 20 -14 6 2 Z" fill="{WHITE}"/>'
            f'<path d="M3 -2 C10 -18 20 -34 33 -50 C31 -33 19 -14 6 2 Z" fill="{WHITE_SH}"/>'
            f'<path d="M1 1 C10 -16 21 -33 33 -51" fill="none" stroke="#B8BED6" stroke-width="1.4" stroke-linecap="round"/>'
            f'<path d="M1 0 C0 4 -2 8 -4 11 C-3 7 -1 3 0 -1 Z" fill="{COAT}" stroke="{COAT}" stroke-width="2.4" stroke-linejoin="round"/>')


def arm(angle, px, py, extra=""):
    """Bras d'un seul tenant : manche évasée, manchette de dentelle, main potelée avec pouce."""
    cuff = "M-9.5 25 Q-6.3 29 -3.2 26 Q0 30 3.2 26 Q6.3 29 9.5 25 L9.8 29.5 Q6.3 33.5 3.2 30.5 Q0 34.5 -3.2 30.5 Q-6.3 33.5 -9.8 29.5 Z"
    return (f'<g transform="translate({px} {py}) rotate({angle})">'
            f'<path d="M-10 -2 C-12.5 8 -12 19 -10 27 L10 27 C12 19 12.5 8 10 -2 C6 -5 -6 -5 -10 -2 Z" fill="{COAT}"/>'
            f'<path d="M4 -3 C9 4 10 16 9 27 L4 27 C5 16 5 6 1 -3 Z" fill="{COAT_SH}"/>'
            f'<path d="M-7.5 31 C-10.5 38 -7 46 0.5 46.5 C8 47 11.5 40 9 32.5 C6 29 -5 28.5 -7.5 31 Z" fill="{SKIN}"/>'
            f'<path d="M7.5 33 C11.5 33 13 37 10.5 39.5 C9 40.6 7.2 39.6 7.4 37.6 Z" fill="{SKIN}"/>'
            f'<path d="M2 43 C5 44 8 42 9 38.5 C10 42 7 46 2 46.4 Z" fill="{SKIN_SH}"/>'
            f'<path d="{cuff}" fill="{WHITE}"/>'
            f'{extra}</g>')


def moliere(mood="happy", size=200, uid="m", blink=False):
    tilt = {"kind": -7, "proud": 3, "sleepy": 8, "surprised": 0, "happy": -3, "cheer": 0}[mood]
    lift = {"proud": -4, "cheer": -8, "sleepy": 4}.get(mood, 0)
    out = [defs(uid), '<ellipse cx="100" cy="246" rx="44" ry="6" fill="#0B0B1A" opacity="0.13"/>']

    body = []
    back_pts = [(44, 196), (34, 176), (29, 152), (29, 126), (36, 100), (50, 78), (72, 61), (100, 55), (128, 61), (150, 78), (164, 100),
                (171, 126), (171, 152), (166, 176), (156, 196)]
    body.append(f'<path d="M100 202 L{back_pts[0][0]} {back_pts[0][1]}{scallop(back_pts, 9.5, (100, 130))} Z" fill="{HAIR}"/>')
    for x, y, f in [(40, 150, 1), (47, 177, 1), (160, 150, -1), (153, 177, -1), (34, 124, 1), (166, 124, -1)]:
        body.append(f'<path d="M{x - 9 * f} {y + 4} C{x - 6 * f} {y - 5} {x + 5 * f} {y - 6} {x + 9 * f} {y + 1} C{x + 4 * f} {y - 2} {x - 4 * f} {y} {x - 9 * f} {y + 4} Z" fill="{HAIR_HI}"/>')

    for x in (88, 112):
        body.append(f'<path d="M{x - 6.5} 222 L{x + 6.5} 222 L{x + 6} 238 Q{x} 240 {x - 6} 238 Z" fill="{WHITE}"/>'
                    f'<path d="M{x + 1.5} 222 L{x + 6.5} 222 L{x + 6} 238 Q{x + 3} 239.5 {x + 1} 239 Z" fill="{WHITE_SH}"/>')
        body.append(f'<path d="M{x - 13} 241 C{x - 13} 233 {x - 6} 231.5 {x} 232 C{x + 8} 232.5 {x + 13.5} 235 {x + 13.5} 240.5 C{x + 13.5} 245 {x + 9} 246 {x} 246 C{x - 9} 246 {x - 13} 245 {x - 13} 241 Z" fill="{SHOE}"/>'
                    f'<path d="M{x - 8} 236.5 C{x - 5} 234 {x - 1} 233.6 {x + 2} 234.2 C{x - 1} 235.4 {x - 5} 236.4 {x - 8} 238 Z" fill="{SHOE_HI}"/>'
                    f'<path d="M{x - 6} 233 C{x - 4} 231 {x - 1} 232 {x} 234 C{x + 1} 232 {x + 4} 231 {x + 6} 233 C{x + 5} 236 {x + 1} 236.5 {x} 235.4 C{x - 1} 236.5 {x - 5} 236 {x - 6} 233 Z" fill="{COAT}"/>')

    coat = "M72 182 C66 196 62 212 63 224 C64 233 74 236 100 236 C126 236 136 233 137 224 C138 212 134 196 128 182 C118 178 82 178 72 182 Z"
    body.append(f'<path d="{coat}" fill="{COAT}"/>')
    body.append(f'<path d="M112 180 C122 182 129 186 131 196 C135 210 137 220 136 226 C134 233 126 235.5 112 236 C120 224 121 200 112 180 Z" fill="{COAT_SH}"/>')
    body.append(f'<path d="M74 192 C70 202 68 212 68.5 220 C67 212 68 200 72 190 Z" fill="{COAT_HI}"/>')
    body.append(f'<path d="M100 188 C101 202 101 220 100 236" fill="none" stroke="{COAT_SH}" stroke-width="2.2" stroke-linecap="round"/>')
    for y in (203, 216):
        body.append(f'<circle cx="107" cy="{y}" r="3.4" fill="{WHITE}"/><circle cx="108" cy="{y + 0.8}" r="1.6" fill="{WHITE_SH}"/>')
    body.append(f'<path d="M76 184 C88 192 112 192 124 184 C116 190 84 190 76 184 Z" fill="{COAT_SH}"/>')

    arm_l = {"cheer": 160, "surprised": 38}.get(mood, 14)
    arm_r = {"proud": -64, "happy": -18, "surprised": -38, "kind": -16, "sleepy": 6, "cheer": -160}[mood]
    holds = mood not in ("cheer", "surprised")
    arms = [arm(arm_l, 73, 190),
            arm(arm_r, 127, 190, f'<g transform="translate(1 40) rotate(-6)">{quill()}</g>' if holds else "")]
    if mood != "cheer":
        body.extend(arms)

    body.append(f'<path d="M83 180 C92 185 108 185 117 180 C119.5 186 119.5 193 115.5 197 C109.5 200.5 103.5 198.5 100 194.5 C96.5 198.5 90.5 200.5 84.5 197 C80.5 193 80.5 186 83 180 Z" fill="{WHITE}"/>')
    body.append(f'<path d="M100 186 C100.8 189 101 192 100 194.5 C103.5 198.5 109.5 200.5 115.5 197 C110 198 104 196 100 186 Z" fill="{WHITE_SH}"/>')
    body.append(f'<path d="M84 190 C86 195 90 197 94 196.5 C90 198.5 86.5 198 84.5 197 C82.5 195 82.5 192 84 190 Z" fill="{WHITE_SH}"/>')
    out.append(f'<g transform="translate(0 {lift})">{"".join(body)}</g>')

    head = [f'<path d="{HEAD}" fill="{SKIN}"/>']
    shade_line = [(x, y + 6) for x, y in HAIRLINE]
    head.append(f'<g clip-path="url(#{uid}-head)">'
                f'<path d="M160 60 L160 {shade_line[0][1]} L{shade_line[0][0]} {shade_line[0][1]}{scallop(shade_line, 7.5, (100, 166), inward=True)} L40 {shade_line[-1][1]} L40 60 Z" fill="{SKIN_SH}"/>'
                f'<path d="M44 150 C56 176 80 186 100 186 C120 186 144 176 156 150 C150 172 128 190 100 190 C72 190 50 172 44 150 Z" fill="{SKIN_SH}"/>'
                f'</g>')
    head.append(f'<path d="M38 132 C30 50 170 50 162 132 L{HAIRLINE[0][0]} {HAIRLINE[0][1]}{scallop(HAIRLINE, 7.5, (100, 166), inward=True)} Z" fill="{HAIR}"/>')
    for side in (-1, 1):
        x0 = 100 + side * 52
        d = (f"M{x0 - side * 6} 100 C{x0 + side * 12} 104 {x0 + side * 16} 126 {x0 + side * 12} 142 "
             f"C{x0 + side * 16} 152 {x0 + side * 12} 168 {x0 - side * 2} 172 "
             f"C{x0 + side * 2} 166 {x0 - side * 2} 160 {x0 - side * 6} 158 "
             f"C{x0 - side * 2} 152 {x0 - side * 4} 144 {x0 - side * 9} 140 "
             f"C{x0 - side * 6} 130 {x0 - side * 6} 112 {x0 - side * 6} 100 Z")
        head.append(f'<path d="{d}" fill="{HAIR}"/>')
        head.append(f'<path d="M{x0 - side * 4} 150 C{x0 + side * 4} 147 {x0 + side * 10} 150 {x0 + side * 11} 156 C{x0 + side * 6} 152 {x0} 151 {x0 - side * 4} 153 Z" fill="{HAIR_SH}"/>')
    for x, y in [(68, 73), (88, 64), (112, 64), (132, 73), (52, 92), (148, 92)]:
        head.append(f'<path d="M{x - 8} {y + 3} C{x - 5} {y - 5} {x + 5} {y - 6} {x + 8} {y + 1} C{x + 3} {y - 2} {x - 3} {y} {x - 8} {y + 3} Z" fill="{HAIR_HI}"/>')
    head.append(f'<ellipse cx="65" cy="153" rx="14" ry="9.5" fill="url(#{uid}-blush)"/><ellipse cx="135" cy="153" rx="14" ry="9.5" fill="url(#{uid}-blush)"/>')
    head.append(eyes(mood, blink))
    head.append(f'<ellipse cx="100" cy="147.5" rx="4.2" ry="3" fill="{SKIN_DEEP}" opacity="0.7"/>')
    head.append(mouth(mood))
    out.append(f'<g transform="translate(0 {lift}) rotate({tilt} 100 180)">{"".join(head)}</g>')
    if mood == "cheer":
        out.append(f'<g transform="translate(0 {lift})">{"".join(arms)}</g>')

    star = "c1.2 5.2 2.8 6.8 8 8 c-5.2 1.2 -6.8 2.8 -8 8 c-1.2 -5.2 -2.8 -6.8 -8 -8 c5.2 -1.2 6.8 -2.8 8 -8 z"
    if mood in ("proud", "cheer"):
        out.append(f'<path d="M28 54 {star}" fill="{COAT}"/><path d="M172 44 {star}" fill="{COAT}" transform="translate(172 52) scale(0.7) translate(-172 -52)"/>')
    if mood == "sleepy":
        out.append(f'<text x="150" y="56" font-family="Robinco, sans-serif" font-size="24" fill="{COAT}">z</text>'
                   f'<text x="167" y="38" font-family="Robinco, sans-serif" font-size="17" fill="{COAT}">z</text>')
    if mood == "surprised":
        out.append(f'<path d="M22 88 l11 6 M20 108 l13 0 M178 88 l-11 6 M180 108 l-13 0" stroke="{COAT}" stroke-width="3.6" stroke-linecap="round"/>')
    return (f'<svg aria-hidden="true" width="{size}" height="{round(size * 1.25)}" viewBox="0 0 200 250" style="display: block; overflow: visible">'
            f'{"".join(out)}</svg>')
