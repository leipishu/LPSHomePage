#!/usr/bin/env python3
"""
生成相册的缩略图与预览图。

原图在图床上，一张 1920px 的 PNG 三兆多，网格里铺一百多张根本等不来。
这里把每张图在本地压成两档 WebP，跟站点一起发布：

    public/img/thumb/<相册>/<文件名>.webp   720px 宽，网格用，约 25KB
    public/img/view/<相册>/<文件名>.webp    1440px 宽，看图器用，约 90KB

原图只留给「下载原图」按钮，展示链路完全不碰图床。

产物要提交进仓库（Vercel 构建时不联网），所以只在相册有增减时手动跑：

    pnpm gen:thumbs            # 只补缺的
    pnpm gen:thumbs --force    # 全部重来

源图缓存在 .cache/photos/，重跑不重复下载；加 --clean 跑完就删。
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
import shutil
import sys
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

try:
    from PIL import Image
except ImportError:  # pragma: no cover
    sys.exit('缺少 Pillow：pip install pillow')

ROOT = Path(__file__).resolve().parent.parent
GALLERY = ROOT / 'src' / 'content' / 'gallery'
MANIFEST = ROOT / 'src' / 'content' / 'thumbs.json'
SRC_CACHE = ROOT / '.cache' / 'photos'
OUT_THUMB = ROOT / 'public' / 'img' / 'thumb'
OUT_VIEW = ROOT / 'public' / 'img' / 'view'

UA = (
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
    '(KHTML, like Gecko) Chrome/140.0 Safari/537.36'
)

# Windows 文件名里不能出现的字符，加上空格和井号（# 会被当成 URL 片段）
BAD_CHARS = '/\\:*?"<>|#%& '


def safe_stem(name: str) -> str:
    stem = os.path.splitext(name)[0]
    for ch in BAD_CHARS:
        stem = stem.replace(ch, '-')
    stem = stem.strip('-.')
    return stem or 'photo'


def local_path(url: str) -> Path:
    """远程图落在 .cache/photos/，用 URL 哈希做键，重跑直接命中"""
    digest = hashlib.sha1(url.encode('utf-8')).hexdigest()[:16]
    ext = os.path.splitext(urllib.parse.urlparse(url).path)[1] or '.img'
    return SRC_CACHE / f'{digest}{ext}'


def encode_url(url: str) -> str:
    """中文文件名要百分号编码，否则 urllib 在拼请求行时会炸"""
    parts = urllib.parse.urlsplit(url)
    return urllib.parse.urlunsplit(
        (parts.scheme, parts.netloc, urllib.parse.quote(parts.path, safe='/%'), parts.query, '')
    )


def download(url: str, force: bool = False) -> bytes | None:
    path = local_path(url)
    if path.exists() and not force:
        return path.read_bytes()

    target = encode_url(url)
    for attempt in range(3):
        try:
            req = urllib.request.Request(
                target, headers={'User-Agent': UA, 'Accept': 'image/*,*/*;q=0.8'}
            )
            with urllib.request.urlopen(req, timeout=120) as res:
                data = res.read()
            SRC_CACHE.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
            return data
        except Exception as exc:  # noqa: BLE001
            if attempt == 2:
                print(f'  ! 下载失败 {url} — {exc}')
                return None
            time.sleep(1.5 * (attempt + 1))
    return None


def encode(data: bytes, width: int, quality: int, dest: Path) -> tuple[int, int, int]:
    """等比缩到指定宽度并存成 WebP，返回（原图宽, 原图高, 输出字节数）"""
    im = Image.open(io.BytesIO(data))
    ow, oh = im.size
    keep_alpha = im.mode in ('RGBA', 'LA', 'P') and 'transparency' in im.info
    im = im.convert('RGBA' if keep_alpha else 'RGB')

    if ow > width:
        height = max(1, round(oh * width / ow))
        im = im.resize((width, height), Image.LANCZOS, reducing_gap=3.0)

    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, 'WEBP', quality=quality, method=6)
    return ow, oh, dest.stat().st_size


def collect() -> list[tuple[str, str, str, Path | None]]:
    """→ [(相册, 文件名, 原始地址, 本地文件)]，本地文件相册的地址留空"""
    jobs: list[tuple[str, str, str, Path | None]] = []
    for meta_path in sorted(GALLERY.glob('*.json')):
        album = meta_path.stem
        meta = json.loads(meta_path.read_text(encoding='utf-8'))
        for photo in meta.get('photos', []):
            url = photo.get('url') or ''
            file = photo.get('file') or ''
            if url:
                name = os.path.basename(urllib.parse.urlparse(url).path)
                jobs.append((album, name, url, None))
            elif file:
                path = ROOT / 'src' / 'assets' / 'gallery' / album / file
                if path.exists():
                    jobs.append((album, file, '', path))
    return jobs


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument('--force', action='store_true', help='忽略已有产物，全部重做')
    parser.add_argument('--clean', action='store_true', help='跑完删掉源图缓存')
    parser.add_argument('--jobs', type=int, default=12)
    parser.add_argument('--thumb', type=int, default=720)
    parser.add_argument('--view', type=int, default=1440)
    parser.add_argument('--quality', type=int, default=74)
    args = parser.parse_args()

    jobs = collect()
    if not jobs:
        print('没有找到相册图片')
        return 0

    print(f'{len(jobs)} 张图 → thumb {args.thumb}px / view {args.view}px')

    manifest: dict[str, dict[str, object]] = {}
    if MANIFEST.exists():
        try:
            manifest = json.loads(MANIFEST.read_text(encoding='utf-8'))
        except json.JSONDecodeError:
            manifest = {}

    lock = __import__('threading').Lock()
    stats = {'n': 0, 'skip': 0, 'fail': 0, 'raw': 0, 'out': 0}

    def work(job: tuple[str, str, str, Path | None]) -> None:
        album, name, url, path = job
        stem = safe_stem(name)
        thumb = OUT_THUMB / album / f'{stem}.webp'
        view = OUT_VIEW / album / f'{stem}.webp'

        key = url or f'local:{album}/{name}'
        rel_thumb = '/' + thumb.relative_to(ROOT / 'public').as_posix()
        rel_view = '/' + view.relative_to(ROOT / 'public').as_posix()

        if not args.force and thumb.exists() and view.exists():
            with lock:
                entry = manifest.get(key) or {}
                # 尺寸信息可能缺（早先的产物），补一次
                if not entry.get('w'):
                    try:
                        with Image.open(view) as im:
                            entry['w'], entry['h'] = im.size
                    except Exception:  # noqa: BLE001
                        entry.setdefault('w', 0)
                entry.update(thumb=rel_thumb, view=rel_view)
                manifest[key] = entry
                stats['skip'] += 1
            return

        if path is not None:
            data = path.read_bytes()
        else:
            data = download(url, force=args.force)
        if data is None:
            with lock:
                stats['fail'] += 1
            return

        try:
            ow, oh, tsize = encode(data, args.thumb, args.quality, thumb)
            _, _, vsize = encode(data, args.view, max(args.quality, 76), view)
        except Exception as exc:  # noqa: BLE001
            print(f'  ! 编码失败 {name} — {exc}')
            with lock:
                stats['fail'] += 1
            return

        with lock:
            manifest[key] = {
                'thumb': rel_thumb,
                'view': rel_view,
                'w': ow,
                'h': oh,
            }
            stats['n'] += 1
            stats['raw'] += len(data)
            stats['out'] += tsize + vsize
            if stats['n'] % 10 == 0:
                print(f'  已处理 {stats["n"]} 张…')

    t0 = time.time()
    with ThreadPoolExecutor(max_workers=args.jobs) as pool:
        list(pool.map(work, jobs))

    MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    MANIFEST.write_text(
        json.dumps(dict(sorted(manifest.items())), ensure_ascii=False, indent=2) + '\n',
        encoding='utf-8',
    )

    if args.clean:
        shutil.rmtree(SRC_CACHE, ignore_errors=True)

    def mb(n: int) -> str:
        return f'{n / 1048576:.1f}MB'

    print(
        f'完成：新生成 {stats["n"]} 张、跳过 {stats["skip"]} 张、失败 {stats["fail"]} 张，'
        f'用时 {time.time() - t0:.0f}s'
    )
    if stats['raw']:
        print(
            f'  原图 {mb(stats["raw"])} → 两档合计 {mb(stats["out"])}'
            f'（约 1/{max(1, round(stats["raw"] / max(stats["out"], 1)))}）'
        )
    print(f'  清单：{MANIFEST.relative_to(ROOT)}')
    return 0 if stats['fail'] == 0 else 1


if __name__ == '__main__':
    raise SystemExit(main())
