#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""Optimize concept-art webp assets into game/public/assets and copy data/models."""
import os, sys, json, shutil
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'assets', 'concept_art')
OUT = os.path.join(ROOT, 'game', 'public', 'assets')


def save_icon(src_path, dst_path, size, quality=76, crop=False):
    if not os.path.exists(src_path):
        print('MISSING', src_path)
        return False
    im = Image.open(src_path).convert('RGBA')
    if crop:
        # trim transparent borders then pad to square
        bbox = im.getbbox() or (0, 0, im.width, im.height)
        im = im.crop(bbox)
        side = max(im.width, im.height)
        canvas = Image.new('RGBA', (side, side), (0, 0, 0, 0))
        canvas.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
        im = canvas
    im.thumbnail((size, size), Image.LANCZOS)
    os.makedirs(os.path.dirname(dst_path), exist_ok=True)
    im.save(dst_path, 'WEBP', quality=quality, method=4)
    return True


def save_cover(src_path, dst_path, w, h, quality=74):
    if not os.path.exists(src_path):
        print('MISSING', src_path)
        return False
    im = Image.open(src_path).convert('RGB')
    # center-crop to target aspect
    target_ratio = w / h
    ratio = im.width / im.height
    if ratio > target_ratio:
        nw = int(im.height * target_ratio)
        x0 = (im.width - nw) // 2
        im = im.crop((x0, 0, x0 + nw, im.height))
    else:
        nh = int(im.width / target_ratio)
        y0 = (im.height - nh) // 2
        im = im.crop((0, y0, im.width, y0 + nh))
    im = im.resize((w, h), Image.LANCZOS)
    os.makedirs(os.path.dirname(dst_path), exist_ok=True)
    im.save(dst_path, 'WEBP', quality=quality, method=4)
    return True


def main():
    for sub in ['towers', 'enemies', 'heroes', 'bosses', 'scene']:
        os.makedirs(os.path.join(OUT, sub), exist_ok=True)

    # --- Towers ---
    tower_bases = ['kesig_archer', 'siege_trebuchet', 'ordu_pavilion', 'chagatai_rider',
                   'chagatai_antibeast', 'ilkhan_alchemy', 'ilkhan_abbasid',
                   'goldenhorde_barracks', 'goldenhorde_court']
    for base in tower_bases:
        for lv in (1, 2, 3):
            src = os.path.join(SRC, 'towers', f'{base}_lv{lv}.webp')
            if base == 'kesig_archer':
                src = os.path.join(SRC, 'towers', f'kesig_archer_lv{lv}_front.webp')
            save_icon(src, os.path.join(OUT, 'towers', f'{base}_lv{lv}.webp'), 176, 76, crop=True)
        # branch ids
        branches = {
            'kesig_archer': ['kesig_sharpshooter', 'kesig_mangudai'],
            'siege_trebuchet': ['trebuchet_counterweight', 'trebuchet_thunderbomb'],
            'ordu_pavilion': ['ordu_yam_station', 'ordu_pasture'],
            'chagatai_rider': ['chagatai_composite_cav', 'chagatai_javelin'],
            'chagatai_antibeast': ['chagatai_fireox', 'chagatai_mahout'],
            'ilkhan_alchemy': ['ilkhan_naphtha', 'ilkhan_poison_mist'],
            'ilkhan_abbasid': ['ilkhan_observatory', 'ilkhan_battering_ram'],
            'goldenhorde_barracks': ['gh_heavy_lancer', 'gh_rus_infantry'],
            'goldenhorde_court': ['gh_darughachi', 'gh_shaman_altar'],
        }[base]
        for bid in branches:
            for lv in (4, 5, 6):
                save_icon(os.path.join(SRC, 'towers', f'{bid}_lv{lv}.webp'),
                          os.path.join(OUT, 'towers', f'{bid}_lv{lv}.webp'), 176, 76, crop=True)
    # specials
    for name, files in {
        'beacon_tower': [('beacon_tower_lv1.webp', 'beacon_tower_lv1.webp'),
                         ('beacon_tower_lv2_lit.webp', 'beacon_tower_lv2.webp')],
        'rum_vassal_camp': [('rum_vassal_camp_lv1.webp', 'rum_vassal_camp_lv1.webp'),
                            ('rum_vassal_camp_lv2.webp', 'rum_vassal_camp_lv2.webp'),
                            ('rum_vassal_camp_lv3.webp', 'rum_vassal_camp_lv3.webp')],
    }.items():
        for s, d in files:
            save_icon(os.path.join(SRC, 'towers', s), os.path.join(OUT, 'towers', d), 176, 76, crop=True)

    # --- Enemies ---
    enemies = [f[:-len('_concept.webp')] for f in os.listdir(os.path.join(SRC, 'enemies'))
               if f.endswith('_concept.webp')]
    for eid in sorted(enemies):
        save_icon(os.path.join(SRC, 'enemies', f'{eid}_concept.webp'),
                  os.path.join(OUT, 'enemies', f'{eid}.webp'), 160, 75, crop=True)

    # --- Heroes ---
    hero_ids = [
        'hero_genghis', 'hero_subutai', 'hero_hulagu', 'hero_kublai', 'hero_batu',
        'hero_chagatai', 'hero_tolui', 'hero_guokan', 'hero_jebe', 'hero_jelme',
        'hero_muqali', 'hero_uriyangkhadai', 'hero_rum_sultan',
    ]
    for hid in hero_ids:
        save_icon(os.path.join(SRC, 'heroes', f'{hid}_piece.webp'),
                  os.path.join(OUT, 'heroes', f'{hid}_piece.webp'), 160, 76, crop=True)
        save_icon(os.path.join(SRC, 'heroes', f'{hid}_icon_128.webp'),
                  os.path.join(OUT, 'heroes', f'{hid}_icon.webp'), 112, 80)
        save_icon(os.path.join(SRC, 'heroes', f'{hid}_skill_64.webp'),
                  os.path.join(OUT, 'heroes', f'{hid}_skill.webp'), 64, 80)
        save_cover(os.path.join(SRC, 'heroes', f'{hid}_portrait.webp'),
                   os.path.join(OUT, 'heroes', f'{hid}_portrait.webp'), 240, 300, 74)

    # --- Bosses ---
    boss_files = [f for f in os.listdir(os.path.join(SRC, 'bosses'))]
    for f in boss_files:
        if f.startswith('boss_') and f.endswith('.webp'):
            stem = f[:-5]
            if stem.endswith('_icon_128'):
                save_icon(os.path.join(SRC, 'bosses', f), os.path.join(OUT, 'bosses', stem.replace('_icon_128', '_icon') + '.webp'), 112, 80)
            elif stem.endswith('_portrait'):
                save_cover(os.path.join(SRC, 'bosses', f), os.path.join(OUT, 'bosses', stem + '.webp'), 240, 300, 74)
            elif '_piece_' in stem:
                save_icon(os.path.join(SRC, 'bosses', f), os.path.join(OUT, 'bosses', stem + '.webp'), 192, 76, crop=True)

    # --- Scene ---
    save_cover(os.path.join(SRC, 'scene', 'ordu_main_camp_background.webp'),
               os.path.join(OUT, 'scene', 'camp.webp'), 960, 1706, 72)

    # --- Favicon ---
    save_icon(os.path.join(SRC, 'towers', 'kesig_archer_lv1_front.webp'), os.path.join(OUT, 'favicon.webp'), 64, 80, crop=True)

    # --- Data ---
    data_out = os.path.join(ROOT, 'game', 'public', 'data')
    if os.path.isdir(data_out):
        shutil.rmtree(data_out)
    os.makedirs(data_out, exist_ok=True)
    # 权威数值配置仅构建期打包进 JS；运行期目录只保留显示名映射表 + 演义化清洗后的最新波次表（供调试/对照，不含内部历史名）
    i18n_src = os.path.join(ROOT, 'data', 'i18n')
    if os.path.isdir(i18n_src):
        for f in os.listdir(i18n_src):
            if f.endswith('.json'):
                shutil.copyfile(os.path.join(i18n_src, f), os.path.join(data_out, f))
    try:
        with open(os.path.join(ROOT, 'data', 'i18n', 'display_names.zhCN.json'), encoding='utf-8') as f:
            dn = json.load(f)
        node_names = dn.get('entities', {}).get('nodes', {})
        with open(os.path.join(ROOT, 'data', 'waves_20_nodes.json'), encoding='utf-8') as f:
            waves = json.load(f)
        for n in waves.get('nodes', []):
            key = 'node_%02d' % int(n.get('nodeId', 0))
            if key in node_names:
                n['name'] = node_names[key]
        with open(os.path.join(data_out, 'waves_20_nodes.json'), 'w', encoding='utf-8') as f:
            json.dump(waves, f, ensure_ascii=False, separators=(',', ':'))
    except Exception as e:
        print('WARN: sanitized waves copy failed:', e)

    # --- Optional GLB models ---
    models_src = os.path.join(ROOT, 'assets', 'models')
    models_out = os.path.join(ROOT, 'game', 'public', 'models')
    os.makedirs(models_out, exist_ok=True)
    manifest = os.path.join(models_src, 'manifest.json')
    if os.path.exists(manifest):
        for item in os.listdir(models_src):
            s = os.path.join(models_src, item)
            d = os.path.join(models_out, item)
            if os.path.isdir(s):
                if os.path.exists(d):
                    shutil.rmtree(d)
                shutil.copytree(s, d)
            else:
                shutil.copyfile(s, d)
        print('MODELS: copied assets/models ->', models_out)
    else:
        print('MODELS: assets/models/manifest.json not found yet — fallback art will be used')

    total = 0
    for dirpath, _, files in os.walk(OUT):
        for f in files:
            total += os.path.getsize(os.path.join(dirpath, f))
    print('Optimized assets total: %.2f MB' % (total / 1024 / 1024))


if __name__ == '__main__':
    main()
