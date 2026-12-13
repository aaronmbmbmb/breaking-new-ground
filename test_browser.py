"""Optional UI smoke test. Set CHROME to a Chromium executable."""

from playwright.sync_api import sync_playwright
from pathlib import Path
import os, sys

with sync_playwright() as p:
    b = p.chromium.launch(
        executable_path=os.environ.get("CHROME"),
        args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
    )
    a = b.new_page(viewport={"width": 1000, "height": 720}, reduced_motion="reduce")
    errors = []
    a.on("pageerror", lambda e: errors.append(str(e)))
    a.goto(
        Path(sys.argv[1] if len(sys.argv) > 1 else "index.html").resolve().as_uri(),
        timeout=120000,
    )
    a.wait_for_function(
        'window.document.querySelector("footer").childElementCount>0', timeout=120000
    )
    a.evaluate("""()=>{
 for(const el of document.querySelectorAll('#controls input')){
 el.value=el.max;el.dispatchEvent(new Event('input'))
 if(P[0]>por()+.0001||P[1]+P[2]+P[3]!==100)throw Error('invalid controls')
 }
 for(let name of Object.keys(presets)){
 document.querySelector('#preset').value=name;document.querySelector('#preset').dispatchEvent(new Event('change'))
 if(!isFinite(physics(P).kw))throw Error('invalid power')
 }
 document.querySelector('#reset').click()
 }""")
    print("Input checks passed")
    for i in [1, 2, 3, 4, 5, 6, 7, 8, 0]:
        a.evaluate(f"chapters[{i}].scrollIntoView()")
        a.wait_for_function(f"view==={i}")
        if i == 5:
            assert a.evaluate("routes.every(r=>r&&r.time>0)")
            for j in range(3):
                a.evaluate(f'document.querySelectorAll("#paths button")[{j}].click()')
        if i == 6:
            with a.expect_download() as dl:
                a.evaluate('document.getElementById("csv").click()')
            assert dl.value.path().read_text().startswith("sim_s,")
        if i in [4, 7, 8]:
            a.evaluate(f'chapters[{i}].querySelector("button").click()')
            assert a.locator("dialog").is_visible()
            a.evaluate("dialog.close()")
        print("Chapter", i + 1)
    a.evaluate('document.getElementById("play").click()')
    a.wait_for_function("dist>0")
    a.evaluate('document.getElementById("play").click()')
    assert not errors, errors
    print("PASS")
