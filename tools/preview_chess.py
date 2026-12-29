"""Render imported glTF meshes with an orthographic game camera."""
import bpy,math,json,sys
from mathutils import Vector as V, Matrix
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'assets'
data=json.loads((root/'models/manifest.json').read_text())['models']
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=10
scene.cycles.use_denoising=False
scene.cycles.max_bounces=2
scene.render.film_transparent=True
scene.view_settings.view_transform='Standard'
scene.render.image_settings.file_format='PNG'
scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Sky')
scene.world.color=(.51,.52,.55)
direction=V((3,-6,3.95)).normalized()
bpy.ops.object.camera_add(location=direction*30)
cam=bpy.context.object
cam.rotation_euler=(-direction).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO'
scene.camera=cam
for angle,energy in [((.42,-.66,.82),2.23),((-.59,.3,.41),1.26)]:
    bpy.ops.object.light_add(type='SUN')
    light=bpy.context.object
    light.rotation_euler=(-V(angle)).to_track_quat('-Z','Y').to_euler()
    light.data.energy=energy
    light.data.angle=.16
def render(rows,name,cols,size=370):
    triptych=name.startswith('views')
    scene.render.resolution_x=size*cols
    scene.render.resolution_y=size*math.ceil(len(rows)/cols)
    bpy.context.view_layer.update()
    basis=cam.rotation_euler.to_matrix()
    cam.data.ortho_scale=max(cols,math.ceil(len(rows)/cols))
    for i,m in enumerate(rows):
        bpy.ops.import_scene.gltf(filepath=str(root/'models'/m['file']),disable_bone_shape=True)
        obs=list(bpy.context.selected_objects)
        if triptych:
            ray=V([(1,0,.075),(0,-1,.075),(1,-1,1)][i%3]).normalized()
            turn=(basis@(-ray).to_track_quat('-Z','Y').to_matrix().transposed()).to_4x4()
            for ob in obs:
                if ob.parent is None:ob.matrix_world=turn@ob.matrix_world
            bpy.context.view_layer.update()
        points=[basis.transposed()@(ob.matrix_world@v.co) for ob in obs if ob.type=='MESH' for v in ob.data.vertices]
        lo=V([min(p[j] for p in points) for j in range(3)])
        hi=V([max(p[j] for p in points) for j in range(3)])
        scale=.846/max((hi-lo)[:2])
        if triptych:
            scale=.785/max(m['bbox'])
        loc=V((i%cols-(cols-1)/2,(math.ceil(len(rows)/cols)-1)/2-i//cols+.043,0))
        for ob in obs:
            if ob.parent is None:
                ob.scale*=scale
                ob.location=ob.location*scale+basis@(loc-(lo+hi)*.5*scale)
    target=root/'.model-staging'/name
    scene.render.filepath=str(target)+'.png'
    bpy.ops.render.render(write_still=True)
    target.with_suffix('.json').write_text(json.dumps(dict(cols=cols,items=rows,size=size)))
    for ob in list(scene.objects):
        if ob.type not in ('CAMERA','LIGHT'):bpy.data.objects.remove(ob,do_unlink=True)
if sys.argv[-1] in ('mvp','all'):
    mvp={line.split('|')[1].strip() for line in (root/'concept_art/MANIFEST.md').read_text(encoding='utf8').splitlines() if '| 是 |' in line}
    render([m for m in data if m['cardId'] in mvp],'mvp',7)
if sys.argv[-1]=='all' or sys.argv[-1]=='views':
    for kind in ('hero','boss','tower','enemy'):
        rows=[m for m in data if m['kind']==kind and (kind!='tower' or m['level']==max(q['level'] for q in data if q['assetId']==m['assetId']))]
        for i in range(0,len(rows),5):
            render([m for m in rows[i:i+5] for v in range(3)],'views_'+kind+str(i//5+1),3,480)
if sys.argv[-1] not in ('mvp','views'):
    for kind,cols in [('tower',6),('hero',5),('enemy',6),('boss',6)]:
        part=[m for m in data if m['kind']==kind]
        for i in range(0,len(part),36):
            render(part[i:i+36],kind+str(i//36+1),cols)
    render([m for m in data if m['kind']=='scene'],'camp',1)

