import bpy
import json
import os
from mathutils import Vector

CHARACTER_JSON = os.path.join(
    bpy.path.abspath("//"),
    "examples",
    "character.json",
)


def hex_color(value):
    value = value.lstrip("#")
    if len(value) != 6:
        return (0.5, 0.5, 0.5, 1)
    return tuple(int(value[i:i + 2], 16) / 255.0 for i in (0, 2, 4)) + (1.0,)


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)


def add_material(name, color):
    material = bpy.data.materials.get(name)
    if material is None:
        material = bpy.data.materials.new(name)
    material.diffuse_color = color
    material.use_nodes = True
    material.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = color
    material.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.65
    return material


def add_uv_sphere(name, location, radius, material):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=radius, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(material)
    return obj


def add_cube(name, location, scale, material):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.dimensions = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(material)
    return obj


def load_character(path):
    with open(path, "r", encoding="utf-8") as file:
        data = json.load(file)
    if data.get("kind") != "character":
        raise ValueError("kind must be 'character'")
    return data["character"]


def generate_character(character):
    appearance = character["appearance"]
    skin = add_material("Skin", hex_color(appearance["skin"]))
    hair = add_material("Hair", hex_color(appearance["hair"]))
    outfit = add_material("Outfit", hex_color(appearance["outfit"]))

    height = float(character["body"]["height"])
    scale = max(0.8, min(height / 1.75, 1.25))

    add_cube("Torso", (0, 0, 1.45 * scale), (0.75 * scale, 0.38 * scale, 1.15 * scale), outfit)
    add_uv_sphere("Head", (0, 0, 2.35 * scale), 0.42 * scale, skin)
    add_uv_sphere("Hair", (0, 0, 2.55 * scale), 0.43 * scale, hair)

    add_cube("Leg.L", (-0.22 * scale, 0, 0.55 * scale), (0.28 * scale, 0.28 * scale, 1.1 * scale), outfit)
    add_cube("Leg.R", (0.22 * scale, 0, 0.55 * scale), (0.28 * scale, 0.28 * scale, 1.1 * scale), outfit)
    add_cube("Arm.L", (-0.58 * scale, 0, 1.45 * scale), (0.22 * scale, 0.22 * scale, 1.05 * scale), skin)
    add_cube("Arm.R", (0.58 * scale, 0, 1.45 * scale), (0.22 * scale, 0.22 * scale, 1.05 * scale), skin)

    expression = character.get("expression", "neutral")
    pose = character.get("pose", "idle")

    root = bpy.data.objects.new(character["name"], None)
    bpy.context.collection.objects.link(root)
    root["character_id"] = character["id"]
    root["expression"] = expression
    root["pose"] = pose

    parts = [obj for obj in bpy.context.scene.objects if obj is not root]
    for obj in parts:
        obj.parent = root

    if pose == "wave":
        arm_r = bpy.data.objects.get("Arm.R")
        if arm_r:
            arm_r.rotation_euler[1] = 0.8


def main():
    clear_scene()
    json_path = os.environ.get("CHARACTER_JSON_PATH", CHARACTER_JSON)
    if not os.path.isfile(json_path):
        raise FileNotFoundError("Character JSON not found: " + json_path)

    character = load_character(json_path)
    generate_character(character)


if __name__ == "__main__":
    main()
