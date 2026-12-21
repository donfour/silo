"""Generate a repeating light response for one arcade bay using Cycles."""
import bpy, json, math, os
from mathutils import Vector
from pathlib import Path
root = Path(__file__).resolve().parents[2]
config = json.loads((root / 'src/config/city.json').read_text())
w, h, r = (config[k] for k in ('walkwayWidth','floorHeight','centralVoidRadius'))
span = 2*math.pi*(r+w/2)*2/config['radialSegments']
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=40
scene.cycles.max_bounces=4
scene.world=bpy.data.worlds.new('Shaft')
scene.world.color=(.045,.055,.065)
def box(x,y,z,a,b,c):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,z))
    ob=bpy.context.object
    ob.dimensions=a,b,c
    return ob
box(0,w+.2,h/2,4*span,.4,h)
box(0,w/2,h-.23,4*span,w,.46)
for i in (-1,0,1):
    box(i*span+span*.5,.45,h/2,.68,.86,h)
    box(i*span+span*.5,w*.5,h-.55,.3,w,.42)
    bpy.ops.object.light_add(type='AREA', location=(i*span,w*.51,h-1.05))
    lamp=bpy.context.object.data
    lamp.energy=34
    lamp.shape='RECTANGLE'
    lamp.size=1.25
    lamp.size_y=.28
    box(i*span,0,.1,span,.13,.2)
# Geometry Nodes creates the repeated overhead conduit bank.
ob=box(0,w-.8,h-.78,3.5*span,.13,.14)
bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
tree=bpy.data.node_groups.new('Supply lines','GeometryNodeTree')
for io in ['INPUT','OUTPUT']:
    tree.interface.new_socket(name='Geometry',in_out=io,socket_type='NodeSocketGeometry')
nodes=tree.nodes
src=nodes.new('NodeGroupInput')
dst=nodes.new('NodeGroupOutput')
line=nodes.new('GeometryNodeMeshLine')
line.inputs['Count'].default_value=4
line.inputs['Offset'].default_value=(0,-.23,0)
inst=nodes.new('GeometryNodeInstanceOnPoints')
real=nodes.new('GeometryNodeRealizeInstances')
for a,b in [(line.outputs[0],inst.inputs['Points']),(src.outputs[0],inst.inputs['Instance']),(inst.outputs[0],real.inputs[0]),(real.outputs[0],dst.inputs[0])]:
    tree.links.new(a,b)
ob.modifiers.new('Bundle','NODES').node_group=tree
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.mesh.primitive_plane_add(size=1,location=(0,w/2,0))
receiver=bpy.context.object
receiver.dimensions=(span,w,0)
mat=bpy.data.materials.new('Arcade')
mat.use_nodes=True
receiver.data.materials.append(mat)
image=bpy.data.images.new('pool',width=256,height=256,alpha=False,float_buffer=True)
node=mat.node_tree.nodes.new('ShaderNodeTexImage')
node.image=image
mat.node_tree.nodes.active=node
bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},margin=1)
(root/'.local/assets/lightmaps').mkdir(parents=True, exist_ok=True)
image.filepath_raw=str(root/'.local/assets/lightmaps/arcade.png')
image.file_format='PNG'
image.save()
