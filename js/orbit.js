// orbit.js
// Orbit mechanics and planet interaction

// Orbit variables
let isOrbiting = false;
let orbitTarget = null;
let orbitAngle = 0;
let orbitRadius = 0;
let orbitHeight = 0;
const orbitSpeed = 0.0001; // Much slower orbit speed (was 0.005)
let nearbyPlanet = null;
let isEnteringOrbit = false;
let isExitingOrbit = false;
let orbitProgress = 0;
let exitProgress = 0;

// Store rotation and position for smooth transitions
let startRotation = new THREE.Euler();
let targetRotation = new THREE.Euler();
let orbitStartPosition = new THREE.Vector3();
let exitTargetPosition = new THREE.Vector3();
let exitVelocityDirection = new THREE.Vector3();

// Raycaster for planet detection
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2(0, 0); // Center of screen for crosshair

// Planet highlighting
let highlightedPlanet = null;

// Check if close to any planet
function checkNearbyPlanet(cameraPosition) {
    if (isOrbiting || isEnteringOrbit || isExitingOrbit) return;

    nearbyPlanet = null;
    let minDist = Infinity;

    for (const planet of planets) {
        // Make the orbit prompt distance proportional to the planet's radius
        const orbitPromptDistance = planet.userData.radius * 1.5;
        const dist = cameraPosition.distanceTo(planet.position);
        const threshold = planet.userData.radius + orbitPromptDistance;
        
        if (dist < threshold && dist < minDist) {
            minDist = dist;
            nearbyPlanet = planet;
        }
    }

    const promptEl = document.getElementById('orbitPrompt');
    if (nearbyPlanet) {
        promptEl.style.display = 'block';
    } else {
        promptEl.style.display = 'none';
    }
}

// Enter orbit around a planet
function enterOrbit(planet) {
    isEnteringOrbit = true;
    orbitTarget = planet;
    orbitProgress = 0;
    
    // Store starting rotation for smooth transition
    startRotation.copy(gameCamera.rotation);
    
    // Store starting position
    orbitStartPosition.copy(gameCamera.position);
    
    // MODIFIED: Calculate orbit radius to be proportional to the planet's size
    orbitRadius = planet.userData.radius * 1.1;
    orbitHeight = 0;
    
    // Find the angle from planet to camera
    const dx = gameCamera.position.x - planet.position.x;
    const dz = gameCamera.position.z - planet.position.z;
    orbitAngle = Math.atan2(dz, dx);
    
    // Calculate target rotation (tangent to orbit)
    const tangentAngle = orbitAngle - Math.PI;
    targetRotation.set(0, -tangentAngle, 0);
    
    document.getElementById('orbitStatus').style.display = 'block';
    document.getElementById('orbitPrompt').style.display = 'none';
    document.getElementById('status').textContent = 'ENTERING ORBIT';
    
    // Exit pointer lock
    if (document.pointerLockElement) {
        document.exitPointerLock();
    }
}

// Update orbit position
function updateOrbit() {
    if (!orbitTarget) return;

    if (isEnteringOrbit) {
        // Smoothly move into orbit position
        orbitProgress += 0.0015; // Slightly slower transition
        const easeProgress = easeInOutCubic(Math.min(orbitProgress, 1));
        
        const targetX = orbitTarget.position.x + Math.cos(orbitAngle) * orbitRadius;
        const targetY = orbitTarget.position.y + orbitHeight;
        const targetZ = orbitTarget.position.z + Math.sin(orbitAngle) * orbitRadius;
        
        // Smooth position interpolation
        gameCamera.position.lerpVectors(
            orbitStartPosition,
            new THREE.Vector3(targetX, targetY, targetZ),
            easeProgress
        );
        
        // Smooth rotation interpolation
        gameCamera.rotation.x = THREE.MathUtils.lerp(startRotation.x, targetRotation.x, easeProgress);
        gameCamera.rotation.y = THREE.MathUtils.lerp(startRotation.y, targetRotation.y, easeProgress);
        gameCamera.rotation.z = THREE.MathUtils.lerp(startRotation.z, targetRotation.z, easeProgress);
        
        if (orbitProgress >= 1) {
            isEnteringOrbit = false;
            isOrbiting = true;
            document.getElementById('orbitStatus').style.display = 'none';
            document.getElementById('status').textContent = 'IN ORBIT';
        }
    } else if (isOrbiting) {
        // Maintain orbit
        orbitAngle += orbitSpeed;
        
        const x = orbitTarget.position.x + Math.cos(orbitAngle) * orbitRadius;
        const y = orbitTarget.position.y + orbitHeight;
        const z = orbitTarget.position.z + Math.sin(orbitAngle) * orbitRadius;
        
        gameCamera.position.set(x, y, z);
        
        // Set rotation to look forward (tangent to orbit direction)
        const tangentAngle = orbitAngle + Math.PI;
        gameCamera.rotation.y = -tangentAngle;
        gameCamera.rotation.x = 0;
        gameCamera.rotation.z = 0;
    }
}

// Exit orbit with immediate control return
function exitOrbit(velocity) {
    if (!isOrbiting && !isEnteringOrbit) return;
    
    // Sync rotation targets and current rotation to camera orientation to prevent jump
    syncRotationTargets(gameCamera);
    syncCurrentRotation(gameCamera);
    
    // Immediately exit orbit mode
    isOrbiting = false;
    isEnteringOrbit = false;
    isExitingOrbit = false;
    orbitTarget = null;
    
    // Reset velocity and thrust so player starts from standstill
    velocity.set(0, 0, 0);
    forwardThrust = 0;
    
    // Update status
    document.getElementById('orbitStatus').style.display = 'none';
    document.getElementById('status').textContent = 'FREE FLIGHT';
    
    // Immediately request pointer lock for control
    const canvas = document.getElementById('gameCanvas');
    canvas.requestPointerLock();
}

// Easing function for smooth transitions
function easeInOutCubic(t) {
    return t < 0.5
        ? 4 * t * t * t
        : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// Highlight planet
function highlightPlanet(planet) {
    if (highlightedPlanet === planet) return;
    
    if (highlightedPlanet) {
        // Reset previous planet's atmosphere intensity
        if (highlightedPlanet.material.uniforms && highlightedPlanet.material.uniforms.atmosphereIntensity) {
            highlightedPlanet.material.uniforms.atmosphereIntensity.value = 0.8;
        }
    }
    
    highlightedPlanet = planet;
    if (planet) {
        // Increase atmosphere glow for highlight effect
        if (planet.material.uniforms && planet.material.uniforms.atmosphereIntensity) {
            planet.material.uniforms.atmosphereIntensity.value = 1.5;
        }
        document.getElementById('crosshair').classList.add('targeting');
        document.getElementById('target').textContent = planet.userData.name.toUpperCase();
    } else {
        document.getElementById('crosshair').classList.remove('targeting');
        document.getElementById('target').textContent = 'NONE';
    }
}

// Check for planet targeting
function checkPlanetTargeting(camera, isPanelOpen) {
    if (isPanelOpen || isOrbiting || isEnteringOrbit || isExitingOrbit) return;
    
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(planets);
    
    if (intersects.length > 0) {
        const planet = intersects[0].object;
        highlightPlanet(planet);
    } else {
        highlightPlanet(null);
    }
}

// Get orbit status for external access
function getOrbitStatus() {
    return {
        isOrbiting,
        isEnteringOrbit,
        isExitingOrbit,
        nearbyPlanet,
        highlightedPlanet
    };
}