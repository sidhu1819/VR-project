import {
  Scene, PerspectiveCamera, WebGLRenderer, Mesh, MeshStandardMaterial,
  DirectionalLight, AmbientLight, Group, Color, FogExp2, PlaneGeometry,
  HemisphereLight, CylinderGeometry, SphereGeometry, BoxGeometry, 
  AnimationMixer, Clock, Vector3, DoubleSide, Raycaster, Matrix4
} from 'three';
import { VRButton } from 'three/examples/jsm/webxr/VRButton.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// --- CONFIGURATION ---
const FOX_URL = 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/main/2.0/Fox/glTF-Binary/Fox.glb';
const MOVEMENT_SPEED = 0.2; // Faster walking speed

// 1. SETUP SCENE
const scene = new Scene();
scene.background = new Color(0x202040); // Twilight Blue
scene.fog = new FogExp2(0x202040, 0.015); 
const clock = new Clock();

// 2. CAMERA RIG
const dolly = new Group();
dolly.position.set(0, 0, 12); // Start 12 meters back to see everything
scene.add(dolly);

const camera = new PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 1.6, 0);
dolly.add(camera);

const renderer = new WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true;
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));

// 3. LIGHTING
const hemiLight = new HemisphereLight(0xffffff, 0x222222, 0.6);
scene.add(hemiLight);

const dirLight = new DirectionalLight(0xffaa33, 1.5);
dirLight.position.set(10, 20, 10);
dirLight.castShadow = true;
scene.add(dirLight);

// 4. ENVIRONMENT (Ground)
const forestGroup = new Group();
scene.add(forestGroup);

const ground = new Mesh(new PlaneGeometry(100, 100), new MeshStandardMaterial({ color: 0x114411 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
forestGroup.add(ground);

// Procedural Trees (CORRECTED)
const trunkGeo = new CylinderGeometry(0.2, 0.4, 2);
const trunkMat = new MeshStandardMaterial({ color: 0x5C4033 });
const leavesGeo = new CylinderGeometry(0, 1.5, 4);
const leavesMat = new MeshStandardMaterial({ color: 0x003300 });

for (let i = 0; i < 50; i++) {
    const tree = new Group();
    
    // 1. Create Trunk
    const trunk = new Mesh(trunkGeo, trunkMat);
    trunk.position.y = 1; // Move UP so it sits on ground
    tree.add(trunk);

    // 2. Create Leaves
    const leaves = new Mesh(leavesGeo, leavesMat);
    leaves.position.y = 3; // Move UP to sit on trunk
    tree.add(leaves);

    // 3. Position Tree
    const x = (Math.random() - 0.5) * 80;
    const z = (Math.random() - 0.5) * 80;
    
    // Keep clearing for Mall
    if (Math.abs(x) > 15 || Math.abs(z) > 15) { 
        tree.position.set(x, 0, z);
        const s = 0.8 + Math.random() * 0.5;
        tree.scale.set(s, s, s);
        forestGroup.add(tree);
    }
}


// =========================================
// 5. ZONE A: THE DANCE FLOOR (Center)
// =========================================
const danceGroup = new Group();
danceGroup.position.set(0, 0, 0); // CENTER
scene.add(danceGroup);

// Floor
const danceFloor = new Mesh(new BoxGeometry(8, 0.2, 8), new MeshStandardMaterial({ color: 0x222222 }));
danceFloor.position.y = 0.1;
danceGroup.add(danceFloor);

// THE ROBOT (Made Bigger & Brighter)
const dancerGroup = new Group();
const matBody = new MeshStandardMaterial({ color: 0xFF0055, emissive: 0x440022 }); // Glowing Pink
const matHead = new MeshStandardMaterial({ color: 0xFFD700, emissive: 0x443300 }); // Glowing Gold
const matLimb = new MeshStandardMaterial({ color: 0xeeeeee }); // White Limbs

dancerGroup.add(new Mesh(new SphereGeometry(0.4), matHead)).position.y = 2.2; // Head
dancerGroup.add(new Mesh(new CylinderGeometry(0.35, 0.25, 0.9), matBody)).position.y = 1.5; // Body

function createLimb(x: number, y: number) {
    const joint = new Group();
    joint.position.set(x, y, 0);
    const limb = new Mesh(new CylinderGeometry(0.1, 0.08, 0.7), matLimb);
    limb.position.y = -0.35;
    joint.add(limb);
    dancerGroup.add(joint);
    return joint;
}
const leftArm = createLimb(-0.45, 1.9);
const rightArm = createLimb(0.45, 1.9);
const leftLeg = createLimb(-0.25, 1.0);
const rightLeg = createLimb(0.25, 1.0);

// Scale him up so he is clearly visible
dancerGroup.scale.set(1.5, 1.5, 1.5); 
dancerGroup.position.y = 0.2; 
danceGroup.add(dancerGroup);

// Stop Button
let isDancing = true;
const buttonMesh = new Mesh(new CylinderGeometry(0.3, 0.3, 0.1), new MeshStandardMaterial({ color: 0x00ff00 }));
buttonMesh.position.set(2.5, 0.5, 2.5); 
danceGroup.add(buttonMesh);


// =========================================
// 6. ZONE B: THE SUPERMARKET (Far Left)
// =========================================
const shopGroup = new Group();
shopGroup.position.set(-12, 0, 0); // Moved 12 meters LEFT (Separated)
shopGroup.rotation.y = Math.PI / 4; // Angled towards user
scene.add(shopGroup);

// Shop Floor
const shopFloor = new Mesh(new PlaneGeometry(10, 10), new MeshStandardMaterial({ color: 0xeeeeee }));
shopFloor.rotation.x = -Math.PI / 2;
shopFloor.position.y = 0.05;
shopGroup.add(shopFloor);

// Shop Light
const shopSpot = new DirectionalLight(0xffffff, 1);
shopSpot.position.set(0, 5, 0);
shopGroup.add(shopSpot);

// Shelves Generator
function createAisle(xOffset: number) {
    const rack = new Mesh(new BoxGeometry(1, 2.5, 6), new MeshStandardMaterial({ color: 0x444444 }));
    rack.position.set(xOffset, 1.25, 0);
    shopGroup.add(rack);

    // Products (Bigger boxes)
    for (let i = -2; i <= 2; i++) { 
        for (let j = 0; j < 3; j++) { 
            const color = Math.random() * 0xffffff;
            const product = new Mesh(new BoxGeometry(0.4, 0.5, 0.4), new MeshStandardMaterial({ color: color }));
            product.position.set(xOffset + 0.6, 0.5 + (j * 0.7), i * 1.2); 
            product.userData = { isProduct: true };
            shopGroup.add(product);
        }
    }
}
createAisle(-2);
createAisle(2);

// Checkout Counter
const counter = new Mesh(new BoxGeometry(3, 1.2, 1), new MeshStandardMaterial({ color: 0x222222 }));
counter.position.set(0, 0.6, 4);
shopGroup.add(counter);


// =========================================
// 7. ZONE C: THE ANIMATED FOXES (Outside)
// =========================================
const mixers: AnimationMixer[] = [];
const loader = new GLTFLoader();

loader.load(FOX_URL, (gltf) => {
    const baseFox = gltf.scene;
    baseFox.scale.set(0.025, 0.025, 0.025); // Slightly bigger foxes
    
    for(let i=0; i<3; i++) {
        const fox = baseFox.clone();
        // Circle far outside
        const angle = (i / 3) * Math.PI * 2;
        fox.position.set(Math.cos(angle) * 18, 0, Math.sin(angle) * 18);
        fox.rotation.y = angle + Math.PI / 2; 
        scene.add(fox);
        
        const mixer = new AnimationMixer(fox);
        if(gltf.animations.length > 1) {
            mixer.clipAction(gltf.animations[1]).play(); // Walk
        }
        mixers.push(mixer);
    }
});


// =========================================
// 8. INTERACTION (Raycaster)
// =========================================
const raycaster = new Raycaster();
const tempMatrix = new Matrix4();
const controller = renderer.xr.getController(0);

// Laser Pointer
const laser = new Mesh(new BoxGeometry(0.02, 0.02, 10), new MeshStandardMaterial({ color: 0xff0000 }));
laser.position.z = -5;
controller.add(laser);
scene.add(controller);

controller.addEventListener('select', () => {
    tempMatrix.identity().extractRotation(controller.matrixWorld);
    raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);
    raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);

    // 1. Check Dance Button
    const buttonHits = raycaster.intersectObject(buttonMesh);
    if (buttonHits.length > 0) {
        isDancing = !isDancing;
        (buttonMesh.material as MeshStandardMaterial).color.setHex(isDancing ? 0x00ff00 : 0xff0000);
        return;
    }

    // 2. Check Shop Products
    const productHits = raycaster.intersectObjects(shopGroup.children, true);
    if (productHits.length > 0) {
        const hit = productHits[0].object;
        if (hit.userData.isProduct) {
            hit.visible = false; 
            // Teleport to checkout
            hit.position.set(-12, 1.4, 4); 
            hit.visible = true;
        }
    }
});


// =========================================
// 9. LOCOMOTION (WASD Fix)
// =========================================
const keyState = { w: false, a: false, s: false, d: false };
window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'w') keyState.w = true;
    if (e.key.toLowerCase() === 'a') keyState.a = true;
    if (e.key.toLowerCase() === 's') keyState.s = true;
    if (e.key.toLowerCase() === 'd') keyState.d = true;
});
window.addEventListener('keyup', (e) => {
    if (e.key.toLowerCase() === 'w') keyState.w = false;
    if (e.key.toLowerCase() === 'a') keyState.a = false;
    if (e.key.toLowerCase() === 's') keyState.s = false;
    if (e.key.toLowerCase() === 'd') keyState.d = false;
});


// =========================================
// 10. MAIN LOOP
// =========================================
renderer.setAnimationLoop(() => {
    const delta = clock.getDelta();
    const now = clock.getElapsedTime();

    // Update Foxes
    mixers.forEach(mixer => mixer.update(delta));

    // Update Robot
    if (isDancing) {
        leftArm.rotation.z = Math.sin(now * 3) * 0.6 + 0.6;
        rightArm.rotation.z = Math.cos(now * 3) * 0.6 - 0.6;
        leftLeg.rotation.x = Math.sin(now * 6) * 0.5;
        rightLeg.rotation.x = Math.cos(now * 6) * 0.5;
        dancerGroup.rotation.y = Math.sin(now) * 0.5;
    }

    // MOVE CAMERA
    const direction = new Vector3();
    camera.getWorldDirection(direction);
    direction.y = 0; direction.normalize();
    const sideways = new Vector3(-direction.z, 0, direction.x);

    // Keyboard
    if (keyState.w) dolly.position.add(direction.clone().multiplyScalar(MOVEMENT_SPEED));
    if (keyState.s) dolly.position.add(direction.clone().multiplyScalar(-MOVEMENT_SPEED));
    if (keyState.a) dolly.position.add(sideways.clone().multiplyScalar(MOVEMENT_SPEED));
    if (keyState.d) dolly.position.add(sideways.clone().multiplyScalar(-MOVEMENT_SPEED));

    // Joystick (VR)
    const session = renderer.xr.getSession();
    if (session) {
        for (const source of session.inputSources) {
            if (source.gamepad && source.gamepad.axes.length >= 4) {
                const x = source.gamepad.axes[2]; 
                const y = source.gamepad.axes[3]; 
                if (Math.abs(x) > 0.1 || Math.abs(y) > 0.1) {
                    dolly.position.add(sideways.clone().multiplyScalar(x * MOVEMENT_SPEED));
                    dolly.position.add(direction.clone().multiplyScalar(-y * MOVEMENT_SPEED));
                }
            }
        }
    }

    renderer.render(scene, camera);
});

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});