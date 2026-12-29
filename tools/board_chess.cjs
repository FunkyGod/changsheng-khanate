// Run from the repository root. Uses project Three.js and a disposable browser context.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('../game/node_modules/playwright-core');
const {models}=require('../assets/models/manifest.json');
const ids=['B-01','B-02','B-03','B-04','B-05','B-06','B-07',
           'F-01','F-04','F-07','F-10','F-11','F-12','F-14','F-16','F-18',
           'T-01','T-02','T-03','T-04','T-05','T-06','T-07','T-08','T-09',
           'H-01','H-02','H-03','H-04','H-05','H-06','H-07','H-08','H-09','H-10','H-11','H-12','H-13',
           'E-02','E-05','E-08','E-10','E-11','E-14','E-17','E-19','E-21','E-22','E-24','E-26'];
const picked=ids.map(id=>models.filter(m=>m.cardId===id).at(-1));
async function run(){
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:2048,height:1336}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    // All assets are served in-process. No network or changes to the game.
    await page.route('**/*',route=>{
      const name=new URL(route.request().url()).pathname.slice(1);
      if(!name)return route.fulfill({contentType:'text/html',body:'<style>body{margin:0}</style><script type="importmap">{"imports":{"three":"/three/build/three.module.js"}}</script>'});
      if(name.startsWith('three/')&&name.endsWith('.js'))return route.fulfill({path:path.resolve('game/node_modules',name),contentType:'application/javascript'});
      if(picked.some(m=>m.file===name))return route.fulfill({path:path.resolve('assets/models',name),contentType:'model/gltf-binary'});
      return route.fulfill({status:204});
    });
    await page.goto('http://chess.local/');
    const stats=await page.evaluate(async rows=>{
      const T=await import('three');
      const {GLTFLoader}=await import('/three/examples/jsm/loaders/GLTFLoader.js');
      const scene=new T.Scene(),camera=new T.OrthographicCamera(-8,8,5.21875,-5.21875,.1,100);
      camera.position.set(8,12.5,15.5);camera.lookAt(8,0,4.3);
      const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
      r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.12;
      r.setSize(2048,1336);document.body.appendChild(r.domElement);
      scene.add(new T.HemisphereLight(0xfff3d6,0x6a4a2c,1.15),new T.AmbientLight(0xffffff,.45));
      const main=new T.DirectionalLight(0xfff1d0,2.35),rim=new T.DirectionalLight(0x9fd8ff,1.15),fill=new T.PointLight(0xffb060,.9,18,2);
      main.position.set(4,12,8);rim.position.set(-7,5,-6);fill.position.set(8,4,7);scene.add(main,rim,fill);
      scene.background=new T.Color(0x182732);
      const loader=new GLTFLoader();
      const models=await Promise.all(rows.map(m=>loader.loadAsync('/'+m.file).then(g=>g.scene)));
      function stand(x,z,y,h,radius,color){
        const base=new T.Mesh(new T.CylinderGeometry(radius,radius+.018,h,32),new T.MeshStandardMaterial({color,roughness:.85}));
        base.position.set(x,y+h/2,z);scene.add(base);
      }
      const counts=[7,9,9,13,12],floors=[.017,2.89,5.38,7.65,9.81];let id=0;
      counts.forEach((count,row)=>{
        for(let i=0;i<count;i++){
          const x=8+(i-(count-1)/2)*(15/count),z=floors[row],o=models[id],m=rows[id++];
          const size=new T.Box3().setFromObject(o,true).getSize(new T.Vector3());
          const dim=Math.max(size.x,size.y,size.z);
          const s=row===3?.78/size.y:(row===0?1.84:row===4?([8,20,24,26].includes(+m.cardId.slice(-2))?1.18:.82):1.24)/dim;
          const rad=[.925,.726,.726,.521,.534][row];
          stand(x,z,-.115,.091,rad,0xc2974a);stand(x,z,-.024,.024,rad*.976,row%2?0x3d4f58:0x314555);
          stand(x,z,0,.003,rad*.805,0x263742);
          o.scale.setScalar(s);o.position.set(x,.005,z);o.rotation.y=row===3?-.4:row===0||row===4?-.55:-.38;scene.add(o);
        }
      });
      r.render(scene,camera);
      return {count:id,triangles:r.info.render.triangles};
    },picked);
    if(errors.length||stats.count!==picked.length)throw Error(JSON.stringify(errors));
    await page.screenshot({path:'assets/models_preview/board.png'});
    console.log(stats);
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
