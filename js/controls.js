// controls.js
// Controls - keyboard and mouse input handling

const keys = {};

// Mouse rotation targets (global so they can be updated and read)
let targetRotationX = 0;
let targetRotationY = 0;

// Setup keyboard event listeners
function setupKeyboardControls() {
    document.addEventListener('keydown', (e) => {
        keys[e.key.toLowerCase()] = true;
        
        // Press O to enter orbit
        const orbitStatus = getOrbitStatus();
        if (e.key.toLowerCase() === 'o' && 
            orbitStatus.nearbyPlanet && 
            !orbitStatus.isOrbiting && 
            !orbitStatus.isEnteringOrbit && 
            !getPanelStatus()) {
            enterOrbit(orbitStatus.nearbyPlanet);
        }
    });

    document.addEventListener('keyup', (e) => {
        keys[e.key.toLowerCase()] = false;
    });
}

// Setup mouse controls
function setupMouseControls(canvas) {
    let mouseX = 0;
    let mouseY = 0;
    const mouseSensitivity = 0.003;

    // Mouse click handler
    document.addEventListener('click', (e) => {
        if (getPanelStatus()) return;
        
        const orbitStatus = getOrbitStatus();
        
        // If in orbit, exit orbit
        if (orbitStatus.isOrbiting) {
            exitOrbit(velocity);
            return;
        }
        
        if (document.pointerLockElement && 
            orbitStatus.highlightedPlanet && 
            !orbitStatus.isEnteringOrbit) {
            showPlanetPanel(orbitStatus.highlightedPlanet, gameCamera.position);
        } else if (!document.pointerLockElement && !orbitStatus.isOrbiting) {
            canvas.requestPointerLock();
        }
    });

    document.addEventListener('pointerlockchange', () => {
        if (document.pointerLockElement === canvas) {
            console.log('Pointer locked');
        } else {
            console.log('Pointer unlocked');
        }
    });

    document.addEventListener('mousemove', (e) => {
        const orbitStatus = getOrbitStatus();
        if (document.pointerLockElement === canvas && 
            !getPanelStatus() && 
            !orbitStatus.isOrbiting && 
            !orbitStatus.isEnteringOrbit) {
            mouseX = e.movementX || 0;
            mouseY = e.movementY || 0;
            
            targetRotationY -= mouseX * mouseSensitivity;
            targetRotationX -= mouseY * mouseSensitivity;
            
            targetRotationX = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, targetRotationX));
        }
    });
}

// Get current key states
function getKeys() {
    return keys;
}

// Get current rotation targets
function getRotationTargets() {
    return { targetRotationX, targetRotationY };
}

// Sync rotation targets to current camera rotation (for smooth transition from orbit)
function syncRotationTargets(camera) {
    targetRotationX = camera.rotation.x;
    targetRotationY = camera.rotation.y;
}