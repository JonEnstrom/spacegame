// main.js
// Main game initialization and animation loop

// Scene setup
const scene = new THREE.Scene();
const gameCamera = new THREE.PerspectiveCamera(
    75, 
    window.innerWidth / window.innerHeight, 
    0.1, 
    20000
);
const renderer = new THREE.WebGLRenderer({ 
    canvas: document.getElementById('gameCanvas'),
    antialias: true 
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);

// Camera position
gameCamera.position.set(0, 100, 200);

// Initialize the game
function initGame() {
    // Create starfield
    const starfield = createStarfield();
    scene.add(starfield);

    // Create multiple solar systems
    createSolarSystem(scene, 'Sol System', { x: 0, y: 0, z: 0 }, 6);
    createSolarSystem(scene, 'Proxima System', { x: 2000, y: 300, z: -1500 }, 5);
    createSolarSystem(scene, 'Centauri System', { x: -2500, y: -200, z: -2000 }, 4);
    createSolarSystem(scene, 'Sirius System', { x: 1500, y: 500, z: 2500 }, 5);

    // Add ambient light
    const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
    scene.add(ambientLight);

    // Setup controls
    setupKeyboardControls();
    const canvas = document.getElementById('gameCanvas');
    setupMouseControls(canvas);

    // Setup UI
    setupUIListeners();

    // Handle window resize
    window.addEventListener('resize', () => {
        gameCamera.aspect = window.innerWidth / window.innerHeight;
        gameCamera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    console.log('Game initialized!');
}

// Animation loop
function animate() {
    requestAnimationFrame(animate);

    const orbitStatus = getOrbitStatus();
    const movementData = getMovementData();

    if (orbitStatus.isOrbiting || orbitStatus.isEnteringOrbit) {
        updateOrbit();
    } else {
        // Get current rotation targets
        const rotationTargets = getRotationTargets();
        
        // Update movement
        updateMovement(gameCamera, rotationTargets.targetRotationX, rotationTargets.targetRotationY);
        
        // Check for planet targeting and nearby planets
        checkPlanetTargeting(gameCamera, getPanelStatus());
        checkNearbyPlanet(gameCamera.position);
    }

    // Update celestial objects (rotate planets, pulse suns)
    updateCelestialObjects();

    // Update trade ships
    updateTradeShips();

    // Update HUD
    updateHUD(movementData.velocity, gameCamera.position, scene.children.length, movementData.forwardThrust);

    // Render scene
    renderer.render(scene, gameCamera);
}

// Start the game
initGame();
animate();