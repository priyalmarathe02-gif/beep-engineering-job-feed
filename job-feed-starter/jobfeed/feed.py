"""Tiny job feed for freshers. Read data/jobs.json, clean it, and filter it."""
import json
import re

CITY_ALIASES = {
    "bangalore": "Bengaluru",
    "gurgaon": "Gurugram",
    "delhi": "New Delhi",
    "navi mumbai": "Mumbai",
}


def load(path="data/jobs.json"):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def normalize_city(city):
    c = str(city).strip()
    if not c:
        return c
    return CITY_ALIASES.get(c.casefold(), c.title())


def min_years(experience):
    """Smallest number of years a post accepts. 'Fresher'/'Internship' = 0."""
    e = str(experience).lower()
    if "fresher" in e or "intern" in e:
        return 0
    nums = re.findall(r"\d+", e)
    return min(map(int, nums)) if nums else None


def is_fresher(job):
    """A post is for freshers if it accepts 0 or 1 years."""
    y = min_years(job.get("experience", ""))
    return y is not None and y <= 1


def dedupe(jobs):
    """Remove the same post listed twice (same company + title + city)."""
    seen, out = set(), []
    for j in jobs:
        key = (
            str(j.get("company", "")).strip().casefold(),
            str(j.get("title", "")).strip().casefold(),
            normalize_city(j.get("city", "")).casefold(),
        )
        if key not in seen:
            seen.add(key)
            out.append(j)
    return out


def fresher_feed(jobs):
    return [dict(j, city=normalize_city(j["city"])) for j in dedupe(jobs) if is_fresher(j)]


def search(jobs, city=None, role_contains=None, fresher_only=True):
    """Filter jobs by city and role, returning newest posts first."""
    results = fresher_feed(jobs) if fresher_only else [
        dict(j, city=normalize_city(j.get("city", ""))) for j in dedupe(jobs)
    ]
    if city and city.strip():
        wanted_city = normalize_city(city).casefold()
        results = [j for j in results if normalize_city(j.get("city", "")).casefold() == wanted_city]
    if role_contains and role_contains.strip():
        needle = role_contains.strip().casefold()
        results = [j for j in results if needle in str(j.get("title", "")).casefold()]
    return sorted(results, key=lambda j: str(j.get("posted_on", "")), reverse=True)
