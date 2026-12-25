"""יוצר קובצי MP3 לכל המילים, משפטי הדוגמה והמשפטים היומיים.

    python3 scripts/generate_audio.py --days 1-7
    python3 scripts/generate_audio.py --days all --voice en-US-AriaNeural --rate=-5%

קבצים קיימים לא נוצרים שוב, אלא אם מוסיפים --force.
הטקסט נשלח לשירות ההקראה המקוון של Microsoft Edge, ולכן צריך חיבור לרשת.
"""

import argparse
import asyncio
import hashlib
import json
import os
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
AUDIO = ROOT / "public" / "audio"


def parse_days(value: str) -> set[int]:
    if value == "all":
        return set(range(1, 31))
    days: set[int] = set()
    try:
        for part in value.split(","):
            first, _, last = part.partition("-")
            days.update(range(int(first), int(last or first) + 1))
    except ValueError:
        raise argparse.ArgumentTypeError("use all, 3, 1-7 or 1,4,9")
    if not days or not days <= set(range(1, 31)):
        raise argparse.ArgumentTypeError("days must be between 1 and 30")
    return days


def jobs(course: dict, days: set[int]):
    """אותם מזהים כמו ב-src/lib/course.ts"""
    for i, item in enumerate(course["starters"], 1):
        yield f"starter-{i}", item["en"]
    for day in course["days"]:
        if day["day"] not in days:
            continue
        prefix = f"d{day['day']:02}"
        yield f"{prefix}-s", day["sentence"]["en"]
        for i, word in enumerate(day["words"], 1):
            yield f"{prefix}-w{i:02}", word.get("say", word["en"])
            yield f"{prefix}-w{i:02}-ex", word["example"]


async def create(audio_id: str, text: str, args, limit: asyncio.Semaphore) -> bool:
    target = AUDIO / f"{audio_id}.mp3"
    if target.exists() and not args.force:
        return True
    temp = target.with_suffix(".part")
    async with limit:
        for attempt in range(4):
            try:
                await edge_tts.Communicate(text, args.voice, rate=args.rate).save(str(temp))
                if temp.stat().st_size == 0:
                    raise RuntimeError("empty file")
                os.replace(temp, target)
                return True
            except Exception as error:
                last = error
                await asyncio.sleep(2**attempt)
    temp.unlink(missing_ok=True)
    print(f"failed {audio_id}: {last}", file=sys.stderr)
    return False


def write_index() -> int:
    """האפליקציה קוראת את הרשימה הזאת כדי לדעת אילו קבצים קיימים."""
    files = sorted(AUDIO.glob("*.mp3"))
    digest = hashlib.sha1()
    for file in files:
        digest.update(file.name.encode())
        digest.update(file.read_bytes())
    index = {
        "version": digest.hexdigest()[:10] if files else "",
        "ids": [file.stem for file in files],
    }
    (AUDIO / "index.json").write_text(json.dumps(index) + "\n")
    return len(files)


async def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--days", type=parse_days, default="all")
    parser.add_argument("--voice", default="en-US-AriaNeural")
    parser.add_argument("--rate", default="-5%")
    parser.add_argument("--force", action="store_true", help="recreate existing files")
    args = parser.parse_args()

    AUDIO.mkdir(parents=True, exist_ok=True)
    course = json.loads((ROOT / "src/data/course.json").read_text(encoding="utf-8"))
    limit = asyncio.Semaphore(6)
    results = await asyncio.gather(*(create(i, t, args, limit) for i, t in jobs(course, args.days)))
    print(f"{sum(results)}/{len(results)} ready, {write_index()} files in public/audio")
    return 0 if all(results) else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
