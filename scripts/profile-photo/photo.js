import { DracoCompression, Engine, Scene, SceneLoader, Vector3, Color3, Color4, FreeCamera, HemisphericLight, DirectionalLight, ShadowGenerator, TransformNode, StandardMaterial, Texture } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
DracoCompression.Configuration = { decoder: { wasmUrl: '/draco/draco_wasm_wrapper_gltf.js', wasmBinaryUrl: '/draco/draco_decoder_gltf.wasm', fallbackUrl: '/draco/draco_decoder_gltf.js' } };
document.querySelector("#status").textContent = "Создание WebGL-сцены…";
const canvas = document.querySelector('#arena');
const engine = new Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
engine.setSize(1600, 1250);
const scene = new Scene(engine);
scene.clearColor = new Color4(.075, .09, .11, 1);
scene.imageProcessingConfiguration.contrast = 1.15;
scene.imageProcessingConfiguration.exposure = 1.1;
const camera = new FreeCamera('photo-camera', new Vector3(-12, 19, -18), scene);
camera.setTarget(new Vector3(0, .7, 0));
camera.mode = 1;
camera.orthoTop = 7.2;
camera.orthoBottom = -7.2;
camera.orthoLeft = -11.52;
camera.orthoRight = 11.52;
camera.minZ = .1;
camera.maxZ = 150;
const ambient = new HemisphericLight('ambient', new Vector3(0, 1, 0), scene);
ambient.intensity = 1.05;
ambient.groundColor = new Color3(.2, .22, .25);
const sun = new DirectionalLight('sun', new Vector3(.5, -1, .45), scene);
sun.position = new Vector3(-12, 24, -14);
sun.intensity = 1.2;
const shadows = new ShadowGenerator(2048, sun);
shadows.usePercentageCloserFiltering = true;
shadows.bias = .0015;
shadows.normalBias = .02;
shadows.darkness = .35;
const containers = new Map();
const assets = { arena: '/Arena1.glb', minion: '/models/characters/skeletons/Skeleton_Minion.glb', warrior: '/models/characters/skeletons/Skeleton_Warrior.glb', golem: '/models/characters/skeletons/Skeleton_Golem.glb', necro: '/models/characters/skeletons/Skeleton_Mage.glb', dagger: '/models/weapons/Skeleton_Dagger.gltf', mace: '/models/weapons/Skeleton_Mace.gltf', shield: '/models/weapons/Skeleton_Shield_Large_A.gltf', staff: '/models/weapons/Skeleton_Staff.gltf' };
const textures = { A: new Texture('/textures/skeleton_texture_A.png', scene, false, false), C: new Texture('/textures/skeleton_texture_C.png', scene, false, false) };
function material(texture, name) { const m = new StandardMaterial(name, scene); m.diffuseTexture = texture; m.specularColor = Color3.Black(); m.emissiveTexture = texture; m.emissiveColor = new Color3(.22, .22, .22); m.backFaceCulling = false; m.twoSidedLighting = true; return m; }
const bodyA = material(textures.A, 'skeleton-a'), bodyC = material(textures.C, 'skeleton-c');
const weaponMaterial = material(textures.A, 'weapon-material');
weaponMaterial.disableLighting = true;
weaponMaterial.emissiveTexture = textures.A;
weaponMaterial.emissiveColor = Color3.White();
const attachments = { swarm: [], heavy: [] };
const groups = { swarm: new TransformNode('swarm', scene), heavy: new TransformNode('heavy', scene) };
const photoPoses = [];
const lastPhotoClip = new Map();
let poseSeed = 38291;
function poseRandom() { poseSeed ^= poseSeed << 13; poseSeed ^= poseSeed >>> 17; poseSeed ^= poseSeed << 5; return (poseSeed >>> 0) / 4294967296; }
function textureMeshes(meshes, mat) { for (const mesh of meshes) {
    if (mesh.getTotalVertices?.() && !mesh.name.toLowerCase().includes('eyes'))
        mesh.material = mat;
    mesh.receiveShadows = true;
} }
function unit(model, x, z, scale, group, options = {}) {
    const instance = containers.get(model).instantiateModelsToScene(n => `${group}-${x}-${z}-${n}`, false, { doNotInstantiate: true });
    const wrapper = new TransformNode(`${model}-pose`, scene);
    wrapper.parent = groups[group];
    wrapper.position.set(x, .7, z);
    wrapper.rotation.y = Math.PI - .25 + (x > 0 ? -.3 : .2);
    for (const root of instance.rootNodes)
        root.parent = wrapper;
    wrapper.scaling.setAll(scale);
    textureMeshes(instance.rootNodes.flatMap(r => r.getChildMeshes()), group === 'heavy' || model === 'necro' ? bodyC : bodyA);
    for (const ag of instance.animationGroups)
        ag.stop();
    const clipNames = model === 'necro'
        ? ['Spellcast_Raise', 'Spellcast_Summon', 'Spellcasting']
        : model === 'golem'
        ? ['1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal', 'Walking_A']
        : options.armored
        ? ['Blocking', 'Block_Attack', 'Walking_A']
        : ['Running_A', 'Running_B', '1H_Melee_Attack_Stab', '1H_Melee_Attack_Slice_Horizontal'];
    const candidates = clipNames.map(name => instance.animationGroups.find(group => group.name.endsWith(name))).filter(Boolean);
    const previous = lastPhotoClip.get(model);
    const varied = candidates.filter(group => !previous || !group.name.endsWith(previous));
    const pool = varied.length ? varied : candidates;
    const pose = pool[Math.floor(poseRandom() * pool.length)];
    if (!pose) throw new Error(`No photo pose for ${model}`);
    lastPhotoClip.set(model, clipNames.find(name => pose.name.endsWith(name)));
    const frame = pose.from + (pose.to - pose.from) * (.22 + poseRandom() * .5);
    pose.start(true);
    photoPoses.push({ pose, frame, wrapper });
    const unitWeapons = [];
    const skeleton = instance.skeletons[0], root = instance.rootNodes[0];
    function attach(key, boneName) { const bone = skeleton?.bones.find(b => b.name === boneName); if (!bone)
        return; const weapon = containers.get(key).instantiateModelsToScene(undefined, false, { doNotInstantiate: true }); for (const r of weapon.rootNodes) {
        r.attachToBone(bone, root);
        attachments[group].push(r);
        unitWeapons.push(r);
        textureMeshes([r, ...r.getChildMeshes()], weaponMaterial);
    } for (const ag of weapon.animationGroups)
        ag.stop(); }
    attach(model === 'golem' || options.armored ? 'mace' : model === 'necro' ? 'staff' : 'dagger', 'handslot.r');
    if (options.armored)
        attach('shield', 'handslot.l');
    scene.render();
    wrapper.computeWorldMatrix(true);
    for (const m of wrapper.getChildMeshes()) {
        m.computeWorldMatrix(true);
        shadows.addShadowCaster(m);
    }
    const bounds = wrapper.getHierarchyBoundingVectors(true);
    wrapper.position.y += .7 - bounds.min.y;
    Object.assign(photoPoses.at(-1), { group, weapons: unitWeapons });
}
const status = document.querySelector('#status');
try {
    await Promise.all(Object.entries(assets).map(async ([name, url]) => { const i = url.lastIndexOf('/'); containers.set(name, await SceneLoader.LoadAssetContainerAsync(url.slice(0, i + 1), url.slice(i + 1), scene)); status.textContent = 'Загружено ' + containers.size + '/' + Object.keys(assets).length + ': ' + name; }));
    const environment = containers.get('arena').instantiateModelsToScene(undefined, false, { doNotInstantiate: true });
    const env = new TransformNode('arena-placement', scene);
    for (const root of environment.rootNodes)
        root.parent = env;
    env.position.set(0, .61, 0);
    env.rotation.y = Math.PI;
    env.scaling.set(8.5, 2.5, 7.2);
    for (const m of env.getChildMeshes()) {
        m.receiveShadows = true;
        const mat = m.material;
        if (mat) {
            mat.backFaceCulling = false;
        }
    }
    const small = [[-2, -1.2], [-.7, -.9], [-2.7, 0], [-1.4, .3], [-.1, .5], [-2.2, 1.7], [-.9, 1.9], [.35, 2.2]];
    small.forEach(([x, z], i) => unit(i % 3 === 0 ? 'minion' : 'warrior', x, z, i % 3 === 0 ? .8 : 1, 'swarm'));
    unit('necro', -1.15, 4, 1, 'swarm');
    unit('golem', 1.1, 2.4, 1.8, 'heavy');
    unit('golem', -2.4, 2.2, 1.8, 'heavy');
    unit('warrior', .9, -.8, 1.1, 'heavy', { armored: true });
    unit('warrior', -1.2, -2, 1.1, 'heavy', { armored: true });
    // Compute one frame from both groups, then reuse it unchanged for all photos.
    // Only visibility changes; angle, scale, crop and world positions stay fixed.
    function frameComposition(mode) {
        const keys = mode === 'mixed' ? ['swarm', 'heavy'] : [mode];
        const view = camera.getViewMatrix(true);
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const key of keys) {
            const meshes = [...groups[key].getChildMeshes(), ...attachments[key].flatMap(root => [root, ...root.getChildMeshes()])];
            for (const mesh of new Set(meshes)) {
                if (!mesh.getTotalVertices?.()) continue;
                mesh.computeWorldMatrix(true);
                mesh.refreshBoundingInfo(true);
                const vertices = mesh.getPositionData(true, true);
                const worldView = mesh.getWorldMatrix().multiply(view);
                for (let i = 0; vertices && i < vertices.length; i += 3) {
                    const point = Vector3.TransformCoordinates(Vector3.FromArray(vertices, i), worldView);
                    minX = Math.min(minX, point.x); maxX = Math.max(maxX, point.x);
                    minY = Math.min(minY, point.y); maxY = Math.max(maxY, point.y);
                }
            }
        }
        const aspect = 1600 / 1250;
        const halfHeight = Math.max((maxY - minY) / 2, (maxX - minX) / (2 * aspect)) * 1.04;
        const halfWidth = halfHeight * aspect;
        const centerX = (minX + maxX) / 2, centerY = (minY + maxY) / 2;
        camera.orthoLeft = centerX - halfWidth; camera.orthoRight = centerX + halfWidth;
        camera.orthoTop = centerY + halfHeight; camera.orthoBottom = centerY - halfHeight;
    }
    function show(mode) { groups.swarm.setEnabled(mode !== 'heavy'); groups.heavy.setEnabled(mode !== 'swarm'); for (const root of attachments.swarm)
        root.setEnabled(mode !== 'heavy'); for (const root of attachments.heavy)
        root.setEnabled(mode !== 'swarm'); document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode))); scene.render(); }
    document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => show(b.dataset.mode)));
    await scene.whenReadyAsync();
    // Evaluate the animation tracks before freezing; pausing immediately after
    // start can leave the rig in its bind pose.
    scene.render();
    for (const {pose, frame} of photoPoses) pose.goToFrame(frame);
    scene.render();
    for (const {pose, wrapper} of photoPoses) {
        pose.pause();
        let feet = Infinity;
        for (const mesh of wrapper.getChildMeshes()) {
            if (!mesh.getTotalVertices?.()) continue;
            mesh.computeWorldMatrix(true);
            mesh.refreshBoundingInfo(true);
            feet = Math.min(feet, mesh.getBoundingInfo().boundingBox.minimumWorld.y);
        }
        if (Number.isFinite(feet)) wrapper.position.y += .7 - feet;
    }
    scene.render();
    // Arrange the frozen silhouettes, including weapons, in camera space.
    // Non-overlapping projected bounds prevent both mesh intersections and
    // a large enemy obscuring a smaller one from this fixed photo angle.
    const view = camera.getViewMatrix(true);
    function projectedBounds(entry) {
        let left = Infinity, right = -Infinity, bottom = Infinity, top = -Infinity;
        const meshes = [...entry.wrapper.getChildMeshes(), ...entry.weapons.flatMap(root => [root, ...root.getChildMeshes()])];
        for (const mesh of new Set(meshes)) {
            if (!mesh.getTotalVertices?.()) continue;
            mesh.computeWorldMatrix(true);
            mesh.refreshBoundingInfo(true);
            const vertices = mesh.getPositionData(true, true);
            const worldView = mesh.getWorldMatrix().multiply(view);
            for (let i = 0; vertices && i < vertices.length; i += 3) {
                const p = Vector3.TransformCoordinates(Vector3.FromArray(vertices, i), worldView);
                left = Math.min(left, p.x); right = Math.max(right, p.x);
                bottom = Math.min(bottom, p.y); top = Math.max(top, p.y);
            }
        }
        return { left, right, bottom, top, width: right-left, height: top-bottom };
    }
    const entries = photoPoses.map(entry => ({ ...entry, bounds: projectedBounds(entry) }));
    const gap = .16;
    function layout(group, columns) {
        const units = entries.filter(entry => entry.group === group);
        const rows = Math.ceil(units.length / columns);
        const widths = Array.from({length: columns}, (_, c) => Math.max(...units.filter((_, i) => i % columns === c).map(e => e.bounds.width)));
        const heights = Array.from({length: rows}, (_, r) => Math.max(...units.slice(r*columns, (r+1)*columns).map(e => e.bounds.height)));
        const width = widths.reduce((a,b) => a+b, 0) + gap*(columns-1);
        const height = heights.reduce((a,b) => a+b, 0) + gap*(rows-1);
        units.forEach((entry, i) => {
            const c = i % columns, r = Math.floor(i/columns);
            entry.targetX = widths.slice(0,c).reduce((a,b) => a+b,0) + gap*c + widths[c]/2;
            entry.targetY = height/2 - heights.slice(0,r).reduce((a,b) => a+b,0) - gap*r - heights[r]/2;
        });
        return {units, width};
    }
    const swarmLayout = layout('swarm', 3), heavyLayout = layout('heavy', 2);
    const groupGap = .4, totalWidth = swarmLayout.width + heavyLayout.width + groupGap;
    const origin = Vector3.TransformCoordinates(Vector3.Zero(), view);
    const vx = Vector3.TransformCoordinates(new Vector3(1,0,0), view).subtract(origin);
    const vz = Vector3.TransformCoordinates(new Vector3(0,0,1), view).subtract(origin);
    const determinant = vx.x*vz.y - vz.x*vx.y;
    for (const entry of entries) {
        const offset = entry.group === 'swarm' ? -totalWidth/2 : -totalWidth/2 + swarmLayout.width + groupGap;
        const dx = entry.targetX + offset - (entry.bounds.left + entry.bounds.right)/2;
        const dy = entry.targetY - (entry.bounds.bottom + entry.bounds.top)/2;
        entry.wrapper.position.x += (dx*vz.y - vz.x*dy)/determinant;
        entry.wrapper.position.z += (vx.x*dy - dx*vx.y)/determinant;
    }
    scene.render();
    frameComposition('mixed');
    show('swarm');
    engine.runRenderLoop(() => scene.render());
    const exportButton = document.querySelector('#export');
    exportButton.disabled = false;
    status.textContent = `Готово. Разные позы зафиксированы у ${photoPoses.length} противников.`;
    exportButton.addEventListener('click', async () => { exportButton.disabled = true; try {
        for (const mode of ['swarm', 'heavy', 'mixed']) {
            show(mode);
            await new Promise(r => requestAnimationFrame(() => { scene.render(); r(); }));
            const blob = await new Promise(r => canvas.toBlob(b => r(b), 'image/png'));
            const res = await fetch('/__capture?name=' + mode, { method: 'POST', body: blob });
            if (!res.ok)
                throw new Error('Export failed');
        }
        status.textContent = 'Три снимка сохранены: swarm-close.png, heavy-close.png, mixed-close.png';
    }
    catch (e) {
        status.textContent = String(e);
    }
    finally {
        exportButton.disabled = false;
    } });
}
catch (error) {
    status.textContent = String(error);
    console.error(error);
}
window.addEventListener('pagehide', () => { scene.dispose(); engine.dispose(); }, { once: true });
