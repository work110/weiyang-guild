from pathlib import Path
from PIL import Image, ImageOps
import sys

for file in (Path(sys.argv[1]) / 'photos').rglob('*'):
    if not file.is_file() or file.name.endswith(('.thumb.webp', '.display.webp')):
        continue
    if file.suffix.lower() not in ('.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif'):
        continue
    for kind, width, quality in [('thumb', 740, 80), ('display', 1920, 85)]:
        target = Path(str(file) + '.' + kind + '.webp')
        if target.exists() and target.stat().st_mtime >= file.stat().st_mtime:
            continue
        with Image.open(file) as source:
            image = ImageOps.exif_transpose(source).convert('RGB')
            image.thumbnail((width, width))
            image.save(target, 'WEBP', quality=quality, method=5)
