from pathlib import Path
import re

p = Path("index.html").read_text()
p = p.replace(
    "<link rel=stylesheet href=style.css>",
    "<style>" + Path("style.css").read_text() + "</style>",
)
p = re.sub(
    r"<script src=([\w.]+)></script>",
    lambda m: "<script>"
    + Path(m[1]).read_text().replace("</script>", r"<\/script>")
    + "</script>",
    p,
)
Path("../BreakingNewGround.html").write_text(p)
p = Path("../BreakingNewGround.html")
p.write_text(
    p.read_text().replace(
        "<body>", "<body><!--" + Path("LICENSE-three.txt").read_text() + "-->"
    )
)
