"""
Remove the history entries that Chromium hides from its history page but still
keeps (and uses for address-bar autocomplete): redirect hops such as SSO sign-in
chains, plus pages loaded inside other pages.

Chromium only lists a visit in chrome://history (and to history extensions) when
it is the END of a redirect chain, a main-frame page, and not keyword-generated
(components/history/core/browser/visit_database.cc, TransitionIsVisible).
Everything else is what this script targets.

Default is a dry run. Close Dia first, then:
    python clean_history.py            # preview
    python clean_history.py --apply    # back up, then delete

Keep list: keep.txt next to this script, one rule per line:
    example.com          the domain and its subdomains
    https://a.com/path   any URL starting with this
    re:<regex>           any URL matching the regex
    # comment
"""
import argparse, datetime, json, os, re, shutil, sqlite3, subprocess, sys
from urllib.parse import urlsplit

DEFAULT_PROFILE = os.path.expandvars(
    r"%LOCALAPPDATA%\Packages\TheBrowserCompany.Dia_ttt1ap7aakyb4"
    r"\LocalCache\Local\Dia\User Data\Default")
HERE = os.path.dirname(os.path.abspath(__file__))

CHAIN_END = 0x20000000
CORE_MASK = 0xFF
AUTO_SUBFRAME, MANUAL_SUBFRAME, KEYWORD_GENERATED = 3, 4, 10


def visible(transition):
    core = transition & CORE_MASK
    return bool(transition & CHAIN_END) and core not in (
        AUTO_SUBFRAME, MANUAL_SUBFRAME, KEYWORD_GENERATED)


def reason(transition):
    core = transition & CORE_MASK
    if core in (AUTO_SUBFRAME, MANUAL_SUBFRAME):
        return "embedded page"
    if core == KEYWORD_GENERATED:
        return "keyword-generated"
    return "redirect hop"


def load_keep(path):
    rules = []
    if not os.path.exists(path):
        return rules
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            if line.startswith("re:"):
                rules.append(("re", re.compile(line[3:])))
            elif "://" in line:
                rules.append(("prefix", line))
            else:
                rules.append(("domain", line.lower().lstrip(".")))
    return rules


def kept(url, rules):
    host = (urlsplit(url).hostname or "").lower()
    for kind, val in rules:
        if kind == "re" and val.search(url):
            return True
        if kind == "prefix" and url.startswith(val):
            return True
        if kind == "domain" and (host == val or host.endswith("." + val)):
            return True
    return False


def bookmarked_urls(profile):
    out = set()
    p = os.path.join(profile, "Bookmarks")
    if not os.path.exists(p):
        return out
    def walk(n):
        if isinstance(n, dict):
            if n.get("type") == "url" and "url" in n:
                out.add(n["url"])
            for v in n.values():
                walk(v)
        elif isinstance(n, list):
            for v in n:
                walk(v)
    with open(p, encoding="utf-8") as f:
        walk(json.load(f).get("roots", {}))
    return out


def dia_running():
    try:
        r = subprocess.run(["tasklist", "/FI", "IMAGENAME eq Dia.exe", "/NH"],
                           capture_output=True, text=True)
        return "Dia.exe" in r.stdout
    except OSError:
        return False


def cols(c, table):
    return {r[1] for r in c.execute(f"pragma table_info('{table}')")}


def in_list(ids):
    return "(" + ",".join(str(int(i)) for i in ids) + ")" if ids else "(NULL)"


def main():
    ap = argparse.ArgumentParser(description=__doc__,
                                 formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--profile", default=DEFAULT_PROFILE,
                    help="browser profile folder (default: Dia's Default profile)")
    ap.add_argument("--keep", default=os.path.join(HERE, "keep.txt"))
    ap.add_argument("--include-typed", action="store_true",
                    help="also remove addresses you typed yourself (e.g. twitch.tv, "
                         "which redirects); off by default so typed autocomplete survives")
    ap.add_argument("--apply", action="store_true", help="actually delete (after a backup)")
    ap.add_argument("--no-running-check", action="store_true", help=argparse.SUPPRESS)
    a = ap.parse_args()

    hist = os.path.join(a.profile, "History")
    shortcuts = os.path.join(a.profile, "Shortcuts")
    if not os.path.exists(hist):
        sys.exit(f"No History file in {a.profile}")
    if not a.no_running_check and dia_running():
        sys.exit("Dia is running. Quit it fully (check the tray) and run again.")

    rules = load_keep(a.keep)
    bookmarks = bookmarked_urls(a.profile)

    c = sqlite3.connect(hist)
    c.row_factory = sqlite3.Row
    urls = {r["id"]: r for r in c.execute("select * from urls")}
    visits = c.execute("select id, url, transition from visits").fetchall()

    target_visits, protected = [], {}
    for v in visits:
        if visible(v["transition"]):
            continue
        u = urls.get(v["url"])
        if u is None:
            target_visits.append(v)          # orphan visit, always safe to drop
            continue
        if kept(u["url"], rules):
            protected[u["id"]] = "keep list"
        elif u["typed_count"] and not a.include_typed:
            protected[u["id"]] = "you typed it"
        else:
            target_visits.append(v)

    tv_ids = {v["id"] for v in target_visits}
    remaining = {}
    for v in visits:
        if v["id"] not in tv_ids:
            remaining[v["url"]] = remaining.get(v["url"], 0) + 1
    touched_urls = {v["url"] for v in target_visits}
    del_urls = {uid for uid in touched_urls
                if uid in urls and uid not in remaining
                and urls[uid]["url"] not in bookmarks}

    # ---- report
    print(f"Profile : {a.profile}")
    print(f"Keep    : {len(rules)} rule(s) from {a.keep}")
    print(f"Visits  : {len(visits)} total, {sum(1 for v in visits if not visible(v['transition']))} hidden")
    print(f"Delete  : {len(tv_ids)} hidden visit(s), {len(del_urls)} address(es)")
    if target_visits:
        print("\nWill remove:")
        seen = set()
        for v in target_visits:
            u = urls.get(v["url"])
            if not u or u["id"] in seen:
                continue
            seen.add(u["id"])
            n = sum(1 for x in target_visits if x["url"] == u["id"])
            tag = "" if u["id"] in del_urls else "  (address kept: has visible visits or is bookmarked)"
            print(f"  [{reason(v['transition']):13}] x{n}  {u['url'][:110]}{tag}")
    if protected:
        print("\nProtected (hidden, but left alone):")
        for uid, why in protected.items():
            print(f"  [{why:12}]  {urls[uid]['url'][:110]}")

    if not a.apply:
        print("\nDry run only. Re-run with --apply to delete.")
        return
    if not tv_ids:
        print("\nNothing to delete.")
        return

    # ---- backup
    stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    bdir = os.path.join(HERE, "backups", stamp)
    os.makedirs(bdir)
    c.close()
    for name in ("History", "History-journal", "Shortcuts", "Shortcuts-journal"):
        p = os.path.join(a.profile, name)
        if os.path.exists(p):
            shutil.copy2(p, bdir)
    print(f"\nBacked up to {bdir}")

    # ---- delete
    c = sqlite3.connect(hist)
    V, U = in_list(tv_ids), in_list(del_urls)
    with c:
        c.execute(f"delete from visits where id in {V}")
        vc = cols(c, "visits")
        for col in ("from_visit", "opener_visit"):
            if col in vc:
                c.execute(f"update visits set {col}=0 where {col} in {V}")
        for t, col in (("visit_source", "id"), ("clusters_and_visits", "visit_id"),
                       ("content_annotations", "visit_id"), ("context_annotations", "visit_id"),
                       ("cluster_visit_duplicates", "visit_id"),
                       ("cluster_visit_duplicates", "duplicate_visit_id")):
            if col in cols(c, t):
                c.execute(f"delete from {t} where {col} in {V}")
        if "cluster_id" in cols(c, "clusters"):
            c.execute("delete from clusters where cluster_id not in "
                      "(select distinct cluster_id from clusters_and_visits)")
            c.execute("delete from cluster_keywords where cluster_id not in "
                      "(select cluster_id from clusters)")

        if del_urls:
            if "link_url_id" in cols(c, "visited_links"):
                gone = [r[0] for r in c.execute(
                    f"select id from visited_links where link_url_id in {U}")]
                c.execute(f"delete from visited_links where link_url_id in {U}")
                if gone and "visited_link_id" in vc:
                    c.execute(f"update visits set visited_link_id=0 "
                              f"where visited_link_id in {in_list(gone)}")
            c.execute(f"delete from keyword_search_terms where url_id in {U}")
            segs = [r[0] for r in c.execute(f"select id from segments where url_id in {U}")]
            c.execute(f"delete from segment_usage where segment_id in {in_list(segs)}")
            c.execute(f"delete from segments where id in {in_list(segs)}")
            c.execute(f"delete from urls where id in {U}")

        # keep counts honest for addresses that stay
        for uid in touched_urls - del_urls:
            n, last = c.execute("select count(*), max(visit_time) from visits where url=?",
                                (uid,)).fetchone()
            c.execute("update urls set visit_count=min(visit_count, ?), "
                      "last_visit_time=coalesce(?, last_visit_time) where id=?", (n, last, uid))
    c.execute("vacuum")
    ok = c.execute("pragma integrity_check").fetchone()[0]
    c.close()
    print(f"History : integrity {ok}")

    gone_urls = {urls[u]["url"] for u in del_urls}
    if gone_urls and os.path.exists(shortcuts):
        s = sqlite3.connect(shortcuts)
        with s:
            n = 0
            for url in gone_urls:
                n += s.execute("delete from omni_box_shortcuts where url=?", (url,)).rowcount
        s.execute("vacuum")
        s.close()
        print(f"Shortcuts: removed {n} autocomplete shortcut(s)")
    print("Done. Start Dia again.")


if __name__ == "__main__":
    main()
