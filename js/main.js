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
gameCamera.position.set(-400, 400, 800);
scene.add(gameCamera);

// Initialize the game
function initGame() {
    // Don't create a global starfield - we'll create local ones per system
    // Initialize the first starfield at starting location (Sol System)
    updateLocalStarfield(gameCamera.position);

    // Create deep space nebula background (seamless sphere)
    const nebulaSphere = createNebulaSphere(8000);
    scene.add(nebulaSphere);
    shaderObjects.nebula = nebulaSphere;
    console.log('Nebula sphere created:', nebulaSphere);

    // Create multiple solar systems (much further apart for warp travel)
    createSolarSystem(scene, 'Sol System', { x: 0, y: 0, z: 0 }, 6);
    createSolarSystem(scene, 'Proxima System', { x: 100000, y: 10000, z: -75000 }, 5);
    createSolarSystem(scene, 'Centauri System', { x: -125000, y: -7500, z: -100000 }, 4);
    createSolarSystem(scene, 'Sirius System', { x: 75000, y: 15000, z: 125000 }, 5);

    // Create warp tunnel plane and attach it to camera
    const warpPlane = createWarpPlane(5, 15);
    gameCamera.add(warpPlane);
    shaderObjects.warpPlane = warpPlane;

    // Add ambient light
    const ambientLight = new THREE.AmbientLight(0x404040, 0.5);
    scene.add(ambientLight);

    // Setup controls
    setupKeyboardControls();
    const canvas = document.getElementById('gameCanvas');
    setupMouseControls(canvas);

    // Setup UI
    setupUIListeners();

    // Initialize inventory and trading systems
    initializeInventorySystem();
    initializeTradingSystem();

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
    const warpStatus = getWarpStatus();

    // Handle warp state
    if (warpStatus.isWarping || warpStatus.isWarpingIn || warpStatus.isWarpingOut) {
        // Update warp state and camera position (rotation is now handled inside updateWarpState)
        updateWarpState(gameCamera);

        // Apply camera shake and sway
        if (warpStatus.shakeOffset) {
            // Apply shake to warp plane position (it's attached to camera, so this creates cockpit shake)
            if (shaderObjects.warpPlane) {
                shaderObjects.warpPlane.position.x = warpStatus.shakeOffset.x;
                shaderObjects.warpPlane.position.y = warpStatus.shakeOffset.y;
                shaderObjects.warpPlane.position.z = -5 + warpStatus.shakeOffset.z; // -5 is in front of camera
                shaderObjects.warpPlane.rotation.z = warpStatus.shakeOffset.roll;
            }

            // Apply shake to cockpit overlay image
            const cockpit = document.getElementById('cockpit');
            if (cockpit) {
                // Convert shake values to pixel offsets (multiply for more visible shake)
                const shakeX = warpStatus.shakeOffset.x * 50; // Scale up for visible screen shake
                const shakeY = warpStatus.shakeOffset.y * 50;
                const roll = warpStatus.shakeOffset.roll * 2; // Scale roll for degrees

                // Combine centering transform with shake
                cockpit.style.transform = `translate(calc(-50% + ${shakeX}px), calc(-50% + ${shakeY}px)) rotate(${roll}deg)`;
            }
        }

        // Show warp tunnel effect
        if (shaderObjects.warpPlane) {
            shaderObjects.warpPlane.visible = true;

            // Calculate alpha with smooth easing curve, capped at 60%
            let alpha = 0.0;
            const maxAlpha = 0.6;

            if (warpStatus.isWarpingIn) {
                // Ease in: use cubic easing for gradual ramp up
                const eased = warpStatus.warpProgress * warpStatus.warpProgress * warpStatus.warpProgress;
                alpha = eased * maxAlpha;
            } else if (warpStatus.isWarpingOut) {
                // Ease out: use cubic easing for gradual fade out
                const progress = 1.0 - warpStatus.warpProgress;
                const eased = progress * progress * progress;
                alpha = eased * maxAlpha;
            } else {
                // Full warp
                alpha = maxAlpha;
            }

            updateWarpShader(shaderObjects.warpPlane, performance.now() * 0.001, 1.0, alpha);
        }

        // Update starfield for warp effect (stretch stars)
        if (shaderObjects.starfield) {
            updateStarfieldWarp(shaderObjects.starfield, warpStatus.warpProgress);
        }

    } else if (warpStatus.isAligningForWarp) {
        // Hide warp tunnel when aligning (not yet in warp)
        if (shaderObjects.warpPlane) {
            shaderObjects.warpPlane.visible = false;
        }

        // Reset cockpit to normal position
        const cockpit = document.getElementById('cockpit');
        if (cockpit) {
            cockpit.style.transform = 'translate(-50%, -50%) rotate(0deg)';
        }

        // Update rotation to face destination
        updateRotationToDestination(gameCamera);

        // Get current rotation targets (updated by alignment)
        const rotationTargets = getRotationTargets();

        // Update movement (player can still fly around while aligning)
        updateMovement(gameCamera, rotationTargets.targetRotationX, rotationTargets.targetRotationY);

        // Check for planet targeting and nearby planets
        checkPlanetTargeting(gameCamera, getPanelStatus());
        checkNearbyPlanet(gameCamera.position);

        // Check for ship targeting and nearby merchants
        checkShipTargeting(gameCamera, getPanelStatus());
        checkNearbyMerchantShip(gameCamera.position);

    } else if (orbitStatus.isOrbiting || orbitStatus.isEnteringOrbit) {
        // Hide warp tunnel when not warping
        if (shaderObjects.warpPlane) {
            shaderObjects.warpPlane.visible = false;
        }

        // Reset cockpit to normal position
        const cockpit = document.getElementById('cockpit');
        if (cockpit) {
            cockpit.style.transform = 'translate(-50%, -50%) rotate(0deg)';
        }

        updateOrbit();
    } else {
        // Hide warp tunnel when not warping
        if (shaderObjects.warpPlane) {
            shaderObjects.warpPlane.visible = false;
        }

        // Reset cockpit to normal position
        const cockpit = document.getElementById('cockpit');
        if (cockpit) {
            cockpit.style.transform = 'translate(-50%, -50%) rotate(0deg)';
        }

        // Get current rotation targets
        const rotationTargets = getRotationTargets();

        // Update movement
        updateMovement(gameCamera, rotationTargets.targetRotationX, rotationTargets.targetRotationY);

        // Check for planet targeting and nearby planets
        checkPlanetTargeting(gameCamera, getPanelStatus());
        checkNearbyPlanet(gameCamera.position);

        // Check for ship targeting and nearby merchants
        checkShipTargeting(gameCamera, getPanelStatus());
        checkNearbyMerchantShip(gameCamera.position);
    }

    // Update local starfield based on camera position
    updateLocalStarfield(gameCamera.position);

    // Update deep space nebula
    if (shaderObjects.nebula) {
        updateNebulaShader(shaderObjects.nebula, gameCamera, performance.now() * 0.001);
    }

    // Update celestial objects (rotate planets, pulse suns)
    updateCelestialObjects(gameCamera);

    // Update trade ships
    updateTradeShips();

    // Update HUD
    updateHUD(movementData.velocity, gameCamera.position, scene.children.length, movementData.forwardThrust, warpStatus);

    // Update warp journey panel
    updateWarpJourneyPanel(warpStatus, gameCamera.position);

    // Render scene
    renderer.render(scene, gameCamera);
}

// Check for nearby merchant ships
let highlightedShip = null;
let nearbyMerchantShip = null;

function checkNearbyMerchantShip(cameraPosition) {
    nearbyMerchantShip = null;
    const interactionDistance = 50;

    for (const ship of tradeShips) {
        const dist = cameraPosition.distanceTo(ship.position);
        if (dist < interactionDistance && ship.userData.isMerchant) {
            nearbyMerchantShip = ship;
            break;
        }
    }
}

function checkShipTargeting(camera, isPanelOpen) {
    if (isPanelOpen || isTradingOpen) return;

    const raycaster = new THREE.Raycaster();
    const direction = new THREE.Vector3();
    camera.getWorldDirection(direction);
    raycaster.set(camera.position, direction);

    const maxDistance = 200;
    let closestShip = null;
    let closestDistance = maxDistance;

    for (const ship of tradeShips) {
        const distance = camera.position.distanceTo(ship.position);
        if (distance < maxDistance && distance < closestDistance) {
            // Check if ship is in view cone
            const toShip = new THREE.Vector3().subVectors(ship.position, camera.position).normalize();
            const angle = direction.angleTo(toShip);

            if (angle < 0.3 && ship.userData.isMerchant) { // ~17 degrees cone
                closestShip = ship;
                closestDistance = distance;
            }
        }
    }

    // Update crosshair and target display
    const crosshair = document.getElementById('crosshair');
    const targetDisplay = document.getElementById('target');

    if (closestShip) {
        highlightedShip = closestShip;
        crosshair.classList.add('targeting');
        targetDisplay.textContent = closestShip.userData.name + ' [MERCHANT]';
        targetDisplay.style.color = '#ffaa00';
    } else {
        highlightedShip = null;
        crosshair.classList.remove('targeting');
        if (targetDisplay.textContent.includes('[MERCHANT]')) {
            targetDisplay.textContent = 'NONE';
            targetDisplay.style.color = '#0ff';
        }
    }
}

// Get highlighted ship
function getHighlightedShip() {
    return highlightedShip;
}

// Game will start after ship selection
// initGame() is called by shipSelection.js after player selects a ship
animate();