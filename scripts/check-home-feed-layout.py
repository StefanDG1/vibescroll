"""Read-only browser-harness regression for the synthetic Browse Home feed."""
import argparse
import json
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlparse

parser = argparse.ArgumentParser()
parser.add_argument("--url", default="http://127.0.0.1:3001/demo")
parser.add_argument("--output", required=True)
args = parser.parse_args()
url = urlparse(args.url)
if url.path != "/demo" or url.query or url.hostname not in ("127.0.0.1", "localhost", "scroll.companynerve.com"):
    raise SystemExit("Only the read-only Home demo is allowed.")


def run(code):
    result = subprocess.run(["browser-harness"], input=code, text=True,
                            encoding="utf-8", capture_output=True, timeout=35)
    if result.returncode:
        raise RuntimeError(result.stderr[-1800:] or result.stdout[-1800:])
    values = [line[5:] for line in result.stdout.splitlines() if line.startswith("FEED:")]
    return json.loads(values[-1]) if values else None


target = run(f"import json\nt=new_tab({args.url!r})\nprint('FEED:'+json.dumps(t))")
cases = []
primary_failure = None
try:
    run(f"switch_tab({target!r},activate=True)\ncdp('Emulation.setFocusEmulationEnabled',enabled=True)")
    run("""
assert wait_for_load(timeout=12)
assert js("document.querySelectorAll('[data-feed-post]').length")>=2
""")
    prefix = f"if current_tab().get('targetId')!={target!r}:switch_tab({target!r},activate=False)\n"
    for width in (1440, 390):
        for theme in ("light", "dark"):
            run(prefix + f"""
cdp('Emulation.setDeviceMetricsOverride',width={width},height=844,deviceScaleFactor=1,mobile=False)
js("document.documentElement.dataset.appTheme='{theme}';document.documentElement.classList.toggle('dark','{theme}'==='dark');document.documentElement.style.colorScheme='{theme}';window.scrollTo({{top:0,behavior:'instant'}})")
""")
            case = run(prefix + """
import json
m=js('''(()=>{
  const feed=document.querySelector('[data-home-mode="browse"]');
  const post=document.querySelector('[data-feed-post]');
  const carousel=post?.querySelector('[data-post-carousel]');
  const nextBtn=post?.querySelector('button[aria-label="Next card"]');
  const topBefore=nextBtn ? Math.round(nextBtn.getBoundingClientRect().top) : null;
  if (nextBtn && nextBtn.getAttribute('aria-disabled') !== 'true') nextBtn.click();
  const topAfter=nextBtn ? Math.round(nextBtn.getBoundingClientRect().top) : null;
  const prevBtn=post?.querySelector('button[aria-label="Previous card"]');
  if (prevBtn && prevBtn.getAttribute('aria-disabled') !== 'true') prevBtn.click();
  const acct=document.querySelector('.mobile-nav > .account-trigger');
  return {
    width: innerWidth,
    height: innerHeight,
    pageWidth: document.documentElement.scrollWidth,
    layout: post?.getAttribute('data-feed-layout'),
    hasCarousel: !!carousel,
    likesBarPresent: !!post?.querySelector('[data-slot="post-engagement"]'),
    nextBtnDeltaY: topBefore !== null && topAfter !== null ? Math.abs(topAfter - topBefore) : 0,
    snap: feed ? getComputedStyle(feed).scrollSnapType : '',
    destinations: document.querySelectorAll('.mobile-nav > button').length,
    mobileAccountBg: acct ? getComputedStyle(acct).backgroundColor : null,
  };
})()''')
assert m['pageWidth']<=m['width']+1,m
assert m['layout']=='browse' and m['hasCarousel'],m
assert not m['likesBarPresent'],m
assert m['nextBtnDeltaY']<=1,m
assert m['snap'].startswith('y'),m
assert m['destinations']==5,m
if m['width']<721 and m['mobileAccountBg'] is not None:
    assert m['mobileAccountBg']=='rgba(0, 0, 0, 0)',m
print('FEED:'+json.dumps(m))
""")
            assert case["width"] == width, case
            case["theme"] = theme
            cases.append(case)
except BaseException as failure:
    primary_failure = failure
    raise
finally:
    try:
        run(f"""
if current_tab().get('targetId')!={target!r}:switch_tab({target!r},activate=False)
cdp('Emulation.clearDeviceMetricsOverride')
cdp('Emulation.setFocusEmulationEnabled',enabled=False)
close_tab({target!r})
""")
    except Exception as cleanup_failure:
        if primary_failure is None:
            raise
        print(f"Owned-tab cleanup also failed: {cleanup_failure}", file=sys.stderr)
Path(args.output).parent.mkdir(parents=True, exist_ok=True)
Path(args.output).write_text(json.dumps({"passed": True, "cases": cases}, indent=2), encoding="utf-8")
print(json.dumps({"passed": True, "cases": len(cases)}))
