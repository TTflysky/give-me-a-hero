"""
三国点将录 · 召唤演出 —— Blender 程序化渲染
生成：暗色虚空 + 双层符文阵 + 法印 + 金蓝光柱 + 向心粒子 + 爆发冲击波
输出：PNG 序列（供 ffmpeg 合成 mp4）

用法：
  blender.exe -b -P scripts/render-summon.py -- --out <输出目录> [--preview]
"""
import bpy
import math
import random
import sys
import os

argv = sys.argv
args = argv[argv.index("--") + 1:] if "--" in argv else []
OUT_DIR = "/tmp/summon"
PREVIEW = False
FRAMES = None
STILL = None
NO_COMP = False
for i, a in enumerate(args):
    if a == "--out" and i + 1 < len(args):
        OUT_DIR = args[i + 1]
    if a == "--preview":
        PREVIEW = True
    if a == "--frames" and i + 1 < len(args):
        FRAMES = int(args[i + 1])
    if a == "--still" and i + 1 < len(args):
        STILL = int(args[i + 1])
    if a == "--nocomp":
        NO_COMP = True

random.seed(20261020)
os.makedirs(OUT_DIR, exist_ok=True)

# ---------------------------------------------------------------- 场景初始化
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

world = bpy.data.worlds.new("VOID")
scene.world = world
world.use_nodes = True
wbg = world.node_tree.nodes["Background"]
wbg.inputs[0].default_value = (0.012, 0.006, 0.005, 1.0)
wbg.inputs[1].default_value = 1.0

FPS = 60
DURATION = 4.0
TOTAL = int(FPS * DURATION)
scene.frame_start = 1
scene.frame_end = FRAMES if FRAMES else TOTAL
scene.render.fps = FPS

if PREVIEW:
    scene.render.resolution_x = 540
    scene.render.resolution_y = 960
    scene.eevee.taa_render_samples = 16
else:
    scene.render.resolution_x = 1080
    scene.render.resolution_y = 1920
    scene.eevee.taa_render_samples = 48

scene.render.engine = "BLENDER_EEVEE_NEXT"
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGB"
scene.render.filepath = os.path.join(OUT_DIR, "frame_")
scene.render.use_file_extension = True

# ---------------------------------------------------------------- 材质工具
def emission_mat(name, color, strength, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs[0].default_value = (*color, alpha)
    em.inputs[1].default_value = strength
    nt.links.new(em.outputs[0], out.inputs[0])
    return m

GOLD = (1.0, 0.72, 0.20)
PALE_GOLD = (1.0, 0.94, 0.72)
CYAN = (0.35, 0.92, 0.95)
EMBER = (1.0, 0.28, 0.10)

mat_gold = emission_mat("gold", GOLD, 6.0)
mat_palegold = emission_mat("palegold", PALE_GOLD, 9.0)
mat_cyan = emission_mat("cyan", CYAN, 6.0)
mat_ember = emission_mat("ember", EMBER, 5.0)

# ---------------------------------------------------------------- 相机
# 竖屏正面视角：相机在 +Z 看向 -Z，符文阵位于 XY 平面（正对镜头），光柱沿 +Y 向上
cam_data = bpy.data.cameras.new("Cam")
cam_data.lens = 55
cam_data.sensor_fit = "VERTICAL"
cam_data.sensor_height = 36
cam = bpy.data.objects.new("Cam", cam_data)
scene.collection.objects.link(cam)
cam.location = (0.0, 0.0, 9.0)
cam.rotation_euler = (0.0, 0.0, 0.0)
scene.camera = cam

# ---------------------------------------------------------------- 光
key = bpy.data.lights.new("key", type="AREA")
key.energy = 12
key.size = 3
key_obj = bpy.data.objects.new("key", key)
key_obj.location = (0, -3, 3)
scene.collection.objects.link(key_obj)

# ---------------------------------------------------------------- 符文环
def make_ring(name, radius, thickness, count, mat, seg_major=96):
    """一个环 + 沿环分布的刻度块"""
    bpy.ops.mesh.primitive_torus_add(
        major_radius=radius, minor_radius=thickness,
        major_segments=seg_major, minor_segments=8,
        location=(0, 0, 0),
    )
    ring = bpy.context.active_object
    ring.name = name
    ring.data.materials.append(mat)
    return ring

outer_ring = make_ring("outer_ring", 2.35, 0.012, 0, mat_gold)
inner_ring = make_ring("inner_ring", 1.62, 0.010, 0, mat_palegold)

# 刻度
def make_ticks(name, radius, count, length, width, mat, z=0.0):
    objs = []
    for i in range(count):
        ang = 2 * math.pi * i / count
        bpy.ops.mesh.primitive_cube_add(size=1, location=(
            math.cos(ang) * radius, math.sin(ang) * radius, z))
        t = bpy.context.active_object
        t.name = f"{name}_{i}"
        t.scale = (width, length, 0.006)
        t.rotation_euler = (0, 0, ang - math.pi / 2)
        t.data.materials.append(mat)
        objs.append(t)
    return objs

outer_ticks = make_ticks("otick", 2.35, 24, 0.20, 0.018, mat_palegold)
inner_ticks = make_ticks("itick", 1.62, 12, 0.12, 0.014, mat_gold)

# 中央法印（菱形 + 小圆）
bpy.ops.mesh.primitive_plane_add(size=0.42, location=(0, 0, 0.01))
seal = bpy.context.active_object
seal.name = "seal"
seal.rotation_euler = (0, 0, math.pi / 4)
seal.data.materials.append(mat_palegold)

bpy.ops.mesh.primitive_cylinder_add(radius=0.30, depth=0.004, vertices=64,
                                    location=(0, 0, 0.005))
seal_ring = bpy.context.active_object
seal_ring.name = "seal_ring"
seal_ring.data.materials.append(mat_cyan)

# ---------------------------------------------------------------- 光柱
def make_pillar(name, radius, height, mat, x=0.0):
    # 圆柱默认沿 Z 轴；绕 X 旋转 90° 后沿 +Y（画面竖直方向），从阵心向上射出
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=height, vertices=48,
                                        location=(x, height / 2, 0.0),
                                        rotation=(math.radians(90), 0.0, 0.0))
    p = bpy.context.active_object
    p.name = name
    p.data.materials.append(mat)
    return p

pillar_core = make_pillar("pillar_core", 0.035, 9.0, mat_palegold)
pillar_gold = make_pillar("pillar_gold", 0.16, 9.0, mat_gold)
pillar_blue = make_pillar("pillar_blue", 0.26, 9.0, mat_cyan, x=0.03)

# ---------------------------------------------------------------- 粒子
particles = []
for i in range(140):
    r = random.uniform(0.6, 3.2)
    ang = random.uniform(0, 2 * math.pi)
    bpy.ops.mesh.primitive_ico_sphere_add(
        radius=random.uniform(0.008, 0.025), subdivisions=1,
        location=(math.cos(ang) * r, math.sin(ang) * r, random.uniform(-0.5, 0.5)))
    p = bpy.context.active_object
    p.name = f"psd_{i}"
    p.data.materials.append(random.choice([mat_gold, mat_palegold, mat_cyan]))
    particles.append((p, r, ang, random.uniform(0.6, 1.4)))

# ---------------------------------------------------------------- 冲击波
bpy.ops.mesh.primitive_torus_add(major_radius=0.15, minor_radius=0.02,
                                 major_segments=96, minor_segments=8,
                                 location=(0, 0, 0))
wave = bpy.context.active_object
wave.name = "shockwave"
wave.data.materials.append(mat_palegold)
wave.scale = (0.001, 0.001, 0.001)

# ---------------------------------------------------------------- 动画
# 时间锚点（帧）
F_ARRIVE_END = 72      # 1.2s 符文阵浮现完成
F_CHARGE_END = 126     # 2.1s 蓄力完成
F_BURST = 138          # 2.3s 爆发
F_BURST_END = 150
F_END = TOTAL

def key_scale(obj, frame, s):
    obj.scale = (s, s, s)
    obj.keyframe_insert("scale", frame=frame)

def key_rotation(obj, frame, z):
    obj.rotation_euler = (0, 0, z)
    obj.keyframe_insert("rotation_euler", frame=frame)

def key_strength(mat, frame, value):
    em = mat.node_tree.nodes["Emission"]
    em.inputs[1].default_value = value
    em.inputs[1].keyframe_insert("default_value", frame=frame)

# 符文阵浮现
key_scale(outer_ring, 1, 0.001)
key_scale(outer_ring, 30, 0.001)
key_scale(outer_ring, F_ARRIVE_END, 1.0)
key_scale(inner_ring, 1, 0.001)
key_scale(inner_ring, 40, 0.001)
key_scale(inner_ring, F_ARRIVE_END + 12, 1.0)

for i, t in enumerate(outer_ticks):
    key_scale(t, 1, 0.001)
    key_scale(t, 36 + i % 6, 0.001)
    key_scale(t, F_ARRIVE_END + 10 + i % 8, 1.0)
for i, t in enumerate(inner_ticks):
    key_scale(t, 1, 0.001)
    key_scale(t, 44 + i % 6, 0.001)
    key_scale(t, F_ARRIVE_END + 20 + i % 8, 1.0)

# 法印
key_scale(seal, 1, 0.001)
key_scale(seal, 54, 0.001)
key_scale(seal, 92, 1.0)
key_scale(seal_ring, 1, 0.001)
key_scale(seal_ring, 60, 0.001)
key_scale(seal_ring, 100, 1.0)

# 旋转：越接近爆发越快
key_rotation(outer_ring, 1, 0)
key_rotation(outer_ring, F_ARRIVE_END, math.radians(-30))
key_rotation(outer_ring, F_BURST, math.radians(-420))
key_rotation(outer_ring, F_END, math.radians(-480))

key_rotation(inner_ring, 1, 0)
key_rotation(inner_ring, F_ARRIVE_END, math.radians(24))
key_rotation(inner_ring, F_BURST, math.radians(360))
key_rotation(inner_ring, F_END, math.radians(420))

# 刻度组跟着转（用父级不方便，直接各自转）
for t in outer_ticks:
    key_rotation(t, 1, t.rotation_euler.z)
    key_rotation(t, F_BURST, t.rotation_euler.z - math.radians(390))

# 光柱：先隐藏，蓄力时升起，爆发时炸开
for p in (pillar_core, pillar_gold, pillar_blue):
    key_scale(p, 1, 0.001)
    key_scale(p, 70, 0.001)
    key_scale(p, F_CHARGE_END, 1.0)
    key_scale(p, F_BURST, 1.35)
    key_scale(p, F_BURST_END, 1.1)
    key_scale(p, F_END, 0.001)

# 冲击波：爆发瞬间扩张
key_scale(wave, 1, 0.001)
key_scale(wave, F_BURST - 1, 0.001)
key_scale(wave, F_BURST + 2, 0.10)
key_scale(wave, F_BURST + 26, 1.0)
key_scale(wave, F_BURST + 46, 1.55)
key_scale(wave, F_BURST + 60, 0.001)

# 粒子：向心汇聚 → 爆发外飞
for p, r0, ang, speed in particles:
    p.keyframe_insert("location", frame=1)
    # 汇聚
    for f, k in ((F_ARRIVE_END, 0.55), (F_CHARGE_END, 0.12)):
        rr = r0 * k
        p.location = (math.cos(ang) * rr, math.sin(ang) * rr, p.location.z * (1 - k) * 0.6)
        p.keyframe_insert("location", frame=f)
    # 爆发外飞
    rr = r0 * (1.6 + 1.4 * random.random())
    p.location = (math.cos(ang) * rr, math.sin(ang) * rr, random.uniform(-1.5, 1.5))
    p.keyframe_insert("location", frame=F_BURST + 18)
    p.keyframe_insert("location", frame=F_END)

# 材质强度：蓄力渐亮 → 爆发闪 → 收束
key_strength(mat_gold, 1, 0.22)
key_strength(mat_gold, F_ARRIVE_END, 0.6)
key_strength(mat_gold, F_CHARGE_END, 1.2)
key_strength(mat_gold, F_BURST, 3.0)
key_strength(mat_gold, F_BURST + 20, 1.0)
key_strength(mat_gold, F_END, 0.35)

key_strength(mat_palegold, 1, 0.3)
key_strength(mat_palegold, F_ARRIVE_END, 0.8)
key_strength(mat_palegold, F_CHARGE_END, 1.5)
key_strength(mat_palegold, F_BURST, 4.0)
key_strength(mat_palegold, F_BURST + 22, 1.2)
key_strength(mat_palegold, F_END, 0.45)

key_strength(mat_cyan, 1, 0.22)
key_strength(mat_cyan, F_ARRIVE_END, 0.5)
key_strength(mat_cyan, F_CHARGE_END, 1.0)
key_strength(mat_cyan, F_BURST, 2.4)
key_strength(mat_cyan, F_BURST + 24, 0.7)
key_strength(mat_cyan, F_END, 0.3)

# 相机：沿 Z 轴缓慢推近（保持正面机位，爆发时再压一点）
cam.location = (0.0, 0.0, 9.0)
cam.keyframe_insert("location", frame=1)
cam.location = (0.0, 0.0, 8.5)
cam.keyframe_insert("location", frame=F_CHARGE_END)
cam.location = (0.0, 0.0, 8.1)
cam.keyframe_insert("location", frame=F_BURST)
cam.location = (0.0, 0.0, 7.9)
cam.keyframe_insert("location", frame=F_END)

# ---------------------------------------------------------------- 合成辉光（可 --nocomp 关闭用于排查）
if NO_COMP:
    scene.use_nodes = False
else:
    scene.use_nodes = True
    nt = scene.node_tree
    nt.nodes.clear()
    rl = nt.nodes.new("CompositorNodeRLayers")
    glare = nt.nodes.new("CompositorNodeGlare")
    glare.glare_type = "FOG_GLOW"
    glare.quality = "HIGH"
    glare.threshold = 1.1
    glare.size = 6
    comp = nt.nodes.new("CompositorNodeComposite")
    nt.links.new(rl.outputs["Image"], glare.inputs["Image"])
    nt.links.new(glare.outputs["Image"], comp.inputs["Image"])
    scene.render.use_compositing = True

# ---------------------------------------------------------------- 渲染
if STILL is not None:
    scene.frame_set(STILL)
    scene.render.filepath = os.path.join(OUT_DIR, "still_%04d.png" % STILL)
    bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
print("RENDER_DONE", OUT_DIR)
