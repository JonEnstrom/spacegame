// controls.js
// Controls - keyboard and mouse input handling

const keys = {};

// Mouse rotation targets (global so they can be updated and read)
let targetRotationX = 0;
let targetRotationY = 0;

// Track key press timing for warp toggle
let lastWPressTime = 0;
const warpToggleDelay = 300; // ms - double tap timing

// Setup keyboard event listeners
function setupKeyboardControls() {
    document.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase();

        // Press M to toggle map
        if (key === 'm') {
            const orbitStatus = getOrbitStatus();
            const warpStatus = getWarpStatus();
            // Can't open map while warping or aligning
            if (!orbitStatus.isOrbiting && !orbitStatus.isEnteringOrbit &&
                !warpStatus.isWarping && !warpStatus.isWarpingIn && !warpStatus.isWarpingOut &&
                !warpStatus.isAligningForWarp) {
                toggleMapPanel();
            }
            return;
        }

        // Press I to toggle inventory
        if (key === 'i') {
            const orbitStatus = getOrbitStatus();
            const warpStatus = getWarpStatus();
            // Can't open inventory while warping or aligning
            if (!orbitStatus.isOrbiting && !orbitStatus.isEnteringOrbit &&
                !warpStatus.isWarping && !warpStatus.isWarpingIn && !warpStatus.isWarpingOut &&
                !warpStatus.isAligningForWarp) {
                toggleInventory();
            }
            return;
        }

        // Press ESC to exit warp early or cancel alignment
        if (key === 'escape') {
            const warpStatus = getWarpStatus();
            if (warpStatus.isWarping || warpStatus.isWarpingIn || warpStatus.isAligningForWarp) {
                cancelWarp();
                e.preventDefault();
                return;
            }
        }

        keys[key] = true;

        // Press O to enter orbit
        const orbitStatus = getOrbitStatus();
        if (key === 'o' &&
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
        } else if (document.pointerLockElement && getHighlightedShip()) {
            // Show merchant interaction menu
            showMerchantMenu(getHighlightedShip());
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
        const warpStatus = getWarpStatus();

        // Disable mouse control during warp and alignment
        if (document.pointerLockElement === canvas &&
            !getPanelStatus() &&
            !orbitStatus.isOrbiting &&
            !orbitStatus.isEnteringOrbit &&
            !warpStatus.isWarping &&
            !warpStatus.isWarpingIn &&
            !warpStatus.isWarpingOut &&
            !warpStatus.isAligningForWarp) {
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

// Set rotation targets directly
function setRotationTargets(x, y) {
    targetRotationX = x;
    targetRotationY = y;
}

// Get individual rotation target values (for reading)
function getTargetRotationX() {
    return targetRotationX;
}

function getTargetRotationY() {
    return targetRotationY;
}

// Sync rotation targets to current camera rotation (for smooth transition from orbit)
function syncRotationTargets(camera) {
    targetRotationX = camera.rotation.x;
    targetRotationY = camera.rotation.y;
}