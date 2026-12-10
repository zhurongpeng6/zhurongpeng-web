# 将 public/works/gargantua.html 的 ES 模块依赖内联为单文件（file:// 可直接打开）。
# 原件不动；可重复运行（已转换则跳过）。
# 结构：core 块 -> module 块（引用 core 导出）-> 把两块导出合并为 const THREE；
#       OrbitControls 块（引用 THREE）-> 主程序块（引用 THREE / OrbitControls）。
# 每块用 { } 隔离顶层命名，块尾用 globalThis 临时命名空间导出，主程序结束后清理。
import pathlib, re, sys

root = pathlib.Path(r"D:\桌面\ChatGPT Project\网页")
page_path = root / "public/works/gargantua.html"
page = page_path.read_text(encoding="utf-8")
if '<script type="importmap">' not in page:
    print("already inlined, skip"); sys.exit(0)

core = (root / "public/vendor/three.core.min.js").read_text(encoding="utf-8")
mod = (root / "public/vendor/three.module.min.js").read_text(encoding="utf-8")
orbit = (root / "public/vendor/OrbitControls.local.js").read_text(encoding="utf-8")

def parse_exports(src):
    """返回 (去掉 import/export 后的源码, [(导出名, 本地名), ...])"""
    pairs = []
    # import {A as b, C} from "..." -> 记录别名映射后删除
    imports = {}
    def imp_sub(m):
        for item in m.group(1).split(","):
            item = item.strip()
            if not item: continue
            parts = re.split(r"\s+as\s+", item)
            imports[parts[-1]] = parts[0]  # 本地名 -> 原名
        return ""
    src = re.sub(r"import\s*\{([^}]*)\}\s*from\s*['\"][^'\"]*['\"]\s*;?", imp_sub, src)
    src = re.sub(r"import\s+\*\s+as\s+(\w+)\s+from\s*['\"][^'\"]*['\"]\s*;?", "", src)
    # export {a as B, C} from "..." -> 纯转发：名字已在来源模块导出，跳过
    def exp_from_sub(m):
        return ""
    src = re.sub(r"export\s*\{([^}]*)\}\s*from\s*['\"][^'\"]*['\"]\s*;?", exp_from_sub, src)
    # export {a as B, C}
    def exp_sub(m):
        for item in m.group(1).split(","):
            item = item.strip()
            if not item: continue
            parts = re.split(r"\s+as\s+", item)
            local = parts[0]; exported = parts[-1]
            pairs.append((exported, local))
        return ""
    src = re.sub(r"export\s*\{([^}]*)\}\s*;?", exp_sub, src)
    assert "</script" not in src
    return src, pairs, imports

core_s, core_pairs, _ = parse_exports(core)
mod_s, mod_pairs, mod_imports = parse_exports(mod)
orbit_s = re.sub(r"import\s+\*\s+as\s+THREE\s+from\s*['\"][^'\"]*['\"]\s*;?", "", orbit)
orbit_s = orbit_s.replace("export class OrbitControls", "class OrbitControls")
assert "</script" not in orbit_s

# module 的 import 别名 -> 从 core 命名空间取：在 module 块头部生成 const 别名
alias_lines = ",".join(f"{local}=__LG_CORE.{orig}" for local, orig in mod_imports.items())

def ns_assign(ns, pairs):
    return "Object.assign(globalThis." + ns + "={},{" + ",".join(f"{e}:{l}" for e, l in pairs) + "});"

m = re.search(r'<script type="module">(.*?)</script>', page, re.S)
assert m, "module script not found"
body = re.sub(r"^\s*import .*?;\s*$", "", m.group(1), flags=re.M)
assert "from 'three'" not in body and "</script" not in body

combined = f"""
/* ===== inline three.core.min.js (MIT, (c) 2010-2025 Three.js Authors) ===== */
{{
{core_s}
{ns_assign("__LG_CORE", core_pairs)}
}}
/* ===== inline three.module.min.js (MIT) ===== */
{{
const {{{alias_lines}}}=globalThis.__LG_CORE;
{mod_s}
{ns_assign("__LG_MOD", mod_pairs)}
}}
const THREE=Object.assign({{}},globalThis.__LG_CORE,globalThis.__LG_MOD);
/* ===== inline OrbitControls.local.js（本地轨道控制封装） ===== */
{{
{orbit_s}
globalThis.__LG_ORBIT=OrbitControls;
}}
const OrbitControls=globalThis.__LG_ORBIT;
delete globalThis.__LG_CORE;delete globalThis.__LG_MOD;delete globalThis.__LG_ORBIT;
/* ===== GARGANTUA main ===== */
{{
{body}
}}
"""

page = re.sub(r'<script type="importmap">.*?</script>\s*', "", page, flags=re.S)
page = page.replace(m.group(0), "<script>\n" + combined + "\n</script>")
page_path.write_text(page, encoding="utf-8")
print("inlined ok, size:", page_path.stat().st_size)
