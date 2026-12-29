#!/usr/bin/env python3
"""Alinha a base dos pés nas poses de chão (células 0, 1, 2, 4 e 5) das folhas 3x2 (1152x768) para y = 362px."""
import glob
import os
from PIL import Image

CELL_W = 384
CELL_H = 384
TARGET_FOOT_Y = 362
GROUND_CELLS = (0, 1, 2, 4, 5)
ALPHA_THRESHOLD = 24


def align_sheet(path):
    im = Image.open(path).convert('RGBA')
    w, h = im.size
    if w != CELL_W * 3 or h != CELL_H * 2:
        print(f'SKIP {path}: tamanho inesperado {w}x{h}')
        return False

    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    changed = False

    for idx in range(6):
        col, row = idx % 3, idx // 3
        x0, y0 = col * CELL_W, row * CELL_H
        cell = im.crop((x0, y0, x0 + CELL_W, y0 + CELL_H))

        if idx in GROUND_CELLS:
            mask = cell.split()[3].point(lambda a: 255 if a > ALPHA_THRESHOLD else 0)
            bbox = mask.getbbox()
            if bbox:
                top_y, bot_y = bbox[1], bbox[3]
                dy = TARGET_FOOT_Y - bot_y
                # Garante que a cabeça nunca seja cortada no topo da célula
                if top_y + dy < 4:
                    dy = 4 - top_y
                if dy != 0:
                    shifted = Image.new('RGBA', (CELL_W, CELL_H), (0, 0, 0, 0))
                    shifted.paste(cell, (0, dy))
                    cell = shifted
                    changed = True

        out.paste(cell, (x0, y0))

    if changed:
        out.save(path, 'WEBP', quality=86, method=4)
    return changed


def main():
    files = sorted(glob.glob('assets/fighters/*.webp'))
    aligned = 0
    for fn in files:
        if align_sheet(fn):
            aligned += 1
    print(f'Alinhamento concluído: {aligned}/{len(files)} folhas ajustadas para y={TARGET_FOOT_Y}px.')


if __name__ == '__main__':
    main()
