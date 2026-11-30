"""Read-only export of the desktop skill library into Skill Orbit assets.

Run again after changing the desktop library to refresh catalog and downloads.
This script writes only project/public/catalog.json, project/public/downloads,
and its report beside this file; it never modifies the desktop source library.
"""
from pathlib import Path
from datetime import datetime, timezone, timedelta
import hashlib
import json
import re
import shutil
import zipfile
import os

PROJECT = Path(__file__).resolve().parents[1]
WORK = PROJECT / '.sync-state'
WORK.mkdir(exist_ok=True)
LIBRARY = Path(os.environ.get('AMOST_SKILL_LIBRARY', str(Path.home() / 'Desktop/video skill')))
BODY = LIBRARY / '本体文件夹'
ARCHIVE = LIBRARY / '压缩包文件夹'
PUBLIC = PROJECT / 'asset'
DOWNLOADS = PUBLIC / 'downloads'
LIMIT = 20 * 1024 * 1024

CATEGORY_DESCRIPTIONS = {
    '01': '从创意、分镜到完整视频的综合制作技能。',
    '02': 'Logo 揭示、提示词打字与文字表现动效。',
    '03': '三维粒子、地球航线、地图及空间视差动画。',
    '04': '上色、鱼眼畸变、线帘和图像视觉效果。',
    '05': '聊天、黑胶唱片、动态图表与场景组件。',
    '06': '字幕、旁白、剪映草稿与视频渲染导出。',
    '07': '技能发现、开发预览、文档及动画设计规范。',
    '08': '色彩九宫格、点线面设计与物体创意重组。',
    '09': 'React Bits 分字、打字机、渐变与滚动文字效果。',
    '10': 'React Bits 光标、点击、悬停与滚动交互动效。',
    '11': 'React Bits 卡片、导航、轮播、画廊和布局组件。',
    '12': 'React Bits 按钮、开关、输入与状态微交互。',
    '13': 'React Bits 极光、粒子、光束及着色器背景。',
}

FRIENDLY = {
    'brand-launch-video-star': '品牌发布视频',
    'remotion-best-practices': 'Remotion 技能总入口',
    'remotion-create': 'Remotion 视频制作',
    'openmotion': 'OpenMotion',
    'seedance-2-5-video-director': 'Seedance 2.5 导演',
    'pixel2motion': 'Logo 转动画',
    'claude-typer': 'Claude 提示词打字机',
    'light-spotlight-render': '聚光灯扫字',
    'ruler-progress-render': '尺子进度动画',
    '3d-chladni-render': '三维克拉尼粒子',
    'perspective-illusion': '透视错觉动画',
    'threejs-earth-render': '三维地球航线',
    'remotion-maps': 'Remotion 地图动画',
    'remotion-3d-ticker': '三维照片滚动墙',
    'colorize': '黑白上色揭示',
    'fisheye-motion': '鱼眼屏摄动效',
    'printed-curtain-render': '交互图片线帘',
    'procedural-fish-render': '程序鱼动画',
    'remotion-vinyl-player': '黑胶唱片播放器',
    'wechat-2d-render': '微信聊天动画',
    'remotion-candlestick': '金融 K 线动画',
    'jianying-editor-skill': '剪映草稿编辑',
    'remotion-captions': 'Remotion 字幕',
    'remotion-render': 'Remotion 渲染导出',
    'remotion-multimedia': 'Remotion 多媒体处理',
    'narrator': 'HeyGen 旁白配音',
    'disney-animation-rule-skill': '迪士尼动画十二原则',
    'find-skills': '查找技能',
    'color': 'Color · 色彩九宫格',
    'image67': 'Image67 · 印象构成',
    'picasso': 'Picasso · 点线面',
    'rebuilt': 'Rebuilt · 创意重组',
    'magnetic-button': '磁吸跟随按钮',
}

ROW = re.compile(r'^\| \[([^\]]+)\]\(<[^>]+>\) \| `\$([^`]+)` \| (.+) \|$', re.M)


def digest(path):
    with path.open('rb') as handle:
        return hashlib.file_digest(handle, 'sha256').hexdigest()


def parse_manual(path):
    text = path.read_text(encoding='utf-8')
    rows = {name: {'callName': call, 'description': desc} for name, call, desc in ROW.findall(text)}
    count = int(re.search(r'当前共 \*\*(\d+) 个技能\*\*', text).group(1))
    assert len(rows) == count, (path, len(rows), count)
    return text, rows


def emit_archive(source, skill_id):
    source_hash = digest(source)
    paths = []
    if source.stat().st_size <= LIMIT:
        destination = DOWNLOADS / (skill_id + '.zip')
        if not destination.exists() or digest(destination) != source_hash:
            shutil.copy2(source, destination)
        assert digest(destination) == source_hash
        paths.append(destination)
    else:
        with source.open('rb') as input_file:
            index = 0
            while chunk := input_file.read(LIMIT):
                index += 1
                destination = DOWNLOADS / f'{skill_id}.zip.part{index}'
                chunk_hash = hashlib.sha256(chunk).hexdigest()
                if not destination.exists() or digest(destination) != chunk_hash:
                    destination.write_bytes(chunk)
                assert digest(destination) == chunk_hash
                paths.append(destination)
        combined = hashlib.sha256()
        for part in paths:
            with part.open('rb') as handle:
                while chunk := handle.read(1024 * 1024):
                    combined.update(chunk)
        assert combined.hexdigest() == source_hash
    return ['/downloads/' + p.name for p in paths], source_hash


def main():
    PUBLIC.mkdir(parents=True, exist_ok=True)
    DOWNLOADS.mkdir(exist_ok=True)
    body_text, body_rows = parse_manual(BODY / '说明书.md')
    archive_text, archive_rows = parse_manual(ARCHIVE / '说明书.md')
    assert body_rows == archive_rows, 'Both desktop manuals must agree.'
    assert body_rows, "The skill library must not be empty."
    categories = []
    skills = []
    report_files = []
    zipped_ids = {p.stem for p in ARCHIVE.glob('*/*.zip')}
    assert zipped_ids == set(body_rows)
    react_names = {}
    for category in sorted(p for p in BODY.iterdir() if p.is_dir()):
        category_id = category.name.split(' ', 1)[0]
        category_name = category.name.split(' ', 1)[1]
        folders = sorted(p for p in category.iterdir() if p.is_dir() and (p / 'SKILL.md').is_file())
        categories.append({'id': category_id, 'name': category_name, 'count': len(folders), 'description': CATEGORY_DESCRIPTIONS.get(category_id, category_name+'相关技能。')})
        for folder in folders:
            skill_id = folder.name
            data = body_rows[skill_id]
            source_text = (folder / 'SKILL.md').read_text(encoding='utf-8')
            frontmatter = source_text.split('---', 2)[1]
            call_match = re.search(r'^name:\s*([^\r\n]+)', frontmatter, re.M)
            assert call_match, folder
            call_name = call_match.group(1).strip().strip('\"\'')
            assert call_name == data['callName'], (folder, call_name, data['callName'])
            archive = ARCHIVE / category.name / (skill_id + '.zip')
            assert archive.is_file(), archive
            with zipfile.ZipFile(archive) as zip_handle:
                assert zip_handle.testzip() is None, archive
            parts, sha256 = emit_archive(archive, skill_id)
            manifest_path = folder / 'references/component.json'
            manifest = json.loads(manifest_path.read_text(encoding='utf-8')) if manifest_path.is_file() else {}
            source = manifest.get('docsUrl', '')
            if not source:
                links = re.findall(r'https://github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+', source_text)
                source = links[0] if links else ''
            tags = [category_name.replace('（React Bits）', ''), 'React Bits' if skill_id.startswith('react-bits-') else ('Remotion' if skill_id.startswith('remotion-') else '个人技能')]
            keywords = re.findall(r'CSS|Tailwind|Three\.js|WebGL|GSAP|配音|字幕|视频|三维|地图|光标|粒子|导航|轮播|卡片|画廊|按钮|开关|输入|背景|文字|点线面|色彩', data['description'])
            tags = list(dict.fromkeys(tags + keywords))[:7]
            record = {'id': skill_id, 'name': manifest.get('component') or FRIENDLY.get(skill_id, skill_id), 'callName': call_name, 'categoryId': category_id, 'category': category_name, 'description': data['description'], 'body': source_text, 'files': sum(1 for p in folder.rglob('*') if p.is_file()), 'bytes': archive.stat().st_size, 'parts': parts, 'source': source, 'tags': tags, 'sha256': sha256}
            skills.append(record)
            report_files.append({'id': skill_id, 'parts': parts, 'bytes': record['bytes'], 'sha256': sha256})
    assert len(skills) == len({s['id'] for s in skills}) == len(body_rows)
    assert sum(c['count'] for c in categories) == len(body_rows)
    for skill in skills:
        assert sum((PUBLIC / p.lstrip('/')).stat().st_size for p in skill['parts']) == skill['bytes']
    manual_updated = re.search(r'^更新时间：(.+)$', body_text, re.M).group(1).strip()
    updated = datetime.strptime(manual_updated[:16], '%Y-%m-%d %H:%M').replace(tzinfo=timezone(timedelta(hours=8))).isoformat()
    catalog = {'updatedAt': updated, 'sourceManualUpdatedAt': manual_updated, 'total': len(skills), 'categories': categories, 'skills': skills}
    catalog_path = PUBLIC / 'catalog.json'
    catalog_path.write_text(json.dumps(catalog, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    total_bytes = sum(s['bytes'] for s in skills)
    report = {'exportedAt': datetime.now(timezone(timedelta(hours=8))).isoformat(), 'catalog': str(catalog_path), 'catalogBytes': catalog_path.stat().st_size, 'skillCount': len(skills), 'categoryCount': len(categories), 'downloadBytes': total_bytes, 'downloadFileCount': sum(len(s['parts']) for s in skills), 'files': report_files}
    (WORK / 'skill-catalog-export-report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({k: v for k, v in report.items() if k != 'files'}, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
