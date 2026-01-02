// movement.js
// Movement and physics

// Movement variables
const velocity = new THREE.Vector3();
const maxSpeed = 5;
const thrustPower = 0.08;
const strafeSpeed = 0.12;
const friction = 0.98;
let forwardThrust = 0;

// Rotation smoothing
const rotationSmoothing = 0.1;
let currentRotationX = 0;
let currentRotationY = 0;

// Warp drive variables
let isWarping = false;
let isWarpingIn = false;   // Entering warp (accelerating)
let isWarpingOut = false;  // Exiting warp (decelerating)
let warpProgress = 0.0;    // 0.0 to 1.0 for shader intensity
let warpSpeed = 0;         // Current warp speed multiplier
const maxWarpSpeed = 50;   // Maximum warp speed multiplier
const warpAcceleration = 0.02;  // How fast we accelerate into warp
const warpDeceleration = 0.05;  // How fast we decelerate out of warp
let normalThrust = 0;      // Store normal thrust before warp

// Destination-based warp
let warpDestination = null;     // Target system for auto-warp
let warpOrigin = null;          // Origin system when warp starts
const arrivalDistance = 2000;   // Distance at which we consider arrived (closer to system center)
const turnSpeed = 0.05;         // How fast we turn towards destination (lerp factor) - increased for faster alignment
let isAligningForWarp = false;  // True when aligning to destination before warp
const alignmentTolerance = 0.01; // Radians - how close we need to be aligned (about 4.5 degrees)

// Camera shake/sway during warp (tunable variables)
const warpShakeIntensity = 0.05;      // How much the camera shakes (0.0 - 1.0)
const warpShakeSpeed = 4.0;           // How fast the shake oscillates
const warpSwayIntensity = 0.02;       // How much the camera sways side-to-side
const warpSwaySpeed = 1.5;            // How fast the sway oscillates
const warpRollIntensity = 0.02;       // Slight roll/banking effect
let warpShakeOffset = { x: 0, y: 0, z: 0, roll: 0 }; // Current shake offset

// Update camera movement
function updateMovement(camera, targetRotationX, targetRotationY) {
    const keys = getKeys();
    const orbitStatus = getOrbitStatus();

    if (!orbitStatus.isOrbiting && !orbitStatus.isEnteringOrbit && !getPanelStatus()) {
        // Handle thrust (W/S keys)
        if (keys['w']) {
            forwardThrust += thrustPower;
        }
        if (keys['s']) {
            forwardThrust -= thrustPower;
        }

        forwardThrust = Math.max(-maxSpeed, Math.min(maxSpeed, forwardThrust));
        forwardThrust *= friction;

        const forward = new THREE.Vector3(0, 0, -1);
        forward.applyQuaternion(camera.quaternion);
        velocity.copy(forward).multiplyScalar(forwardThrust);

        const right = new THREE.Vector3(1, 0, 0);
        right.applyQuaternion(camera.quaternion);
        
        if (keys['a']) {
            velocity.add(right.multiplyScalar(-strafeSpeed));
        }
        if (keys['d']) {
            velocity.add(right.multiplyScalar(strafeSpeed));
        }

        const up = new THREE.Vector3(0, 1, 0);
        if (keys[' ']) {
            velocity.add(up.multiplyScalar(strafeSpeed));
        }
        if (keys['shift']) {
            velocity.add(up.multiplyScalar(-strafeSpeed));
        }

        camera.position.add(velocity);

        // Apply rotation smoothing
        currentRotationY += (targetRotationY - currentRotationY) * rotationSmoothing;
        currentRotationX += (targetRotationX - currentRotationX) * rotationSmoothing;
        
        camera.rotation.y = currentRotationY;
        camera.rotation.x = currentRotationX;
        camera.rotation.order = 'YXZ';
    }
}

// Get movement data for external access
function getMovementData() {
    return {
        velocity,
        forwardThrust
    };
}

// Reset movement
function resetMovement() {
    velocity.set(0, 0, 0);
    forwardThrust = 0;
}

// Sync current rotation to camera's actual rotation (for smooth transition from orbit)
function syncCurrentRotation(camera) {
    currentRotationX = camera.rotation.x;
    currentRotationY = camera.rotation.y;
}

// ===== WARP DRIVE FUNCTIONS =====

// Toggle warp drive
function toggleWarp() {
    const orbitStatus = getOrbitStatus();

    // Can't warp while orbiting or in transition
    if (orbitStatus.isOrbiting || orbitStatus.isEnteringOrbit || orbitStatus.isExitingOrbit) {
        return;
    }

    if (isWarping) {
        // Exit warp
        disengageWarp();
    } else if (!isWarpingIn && !isWarpingOut) {
        // Enter warp
        engageWarp();
    }
}

// Engage warp drive
function engageWarp() {
    if (isWarping || isWarpingIn) return;

    isWarpingIn = true;
    isWarpingOut = false;
    normalThrust = forwardThrust;
    console.log('WARP ENGAGED - starting acceleration');
}

// Disengage warp drive
function disengageWarp() {
    if (isWarpingOut) return;

    isWarping = false;
    isWarpingIn = false;
    isWarpingOut = true;
}

// Cancel warp and clear destination
function cancelWarp() {
    console.log('Warp cancelled by player');
    warpDestination = null;
    warpOrigin = null;
    isAligningForWarp = false;
    disengageWarp();
}

// Update warp state (called in animation loop)
function updateWarpState(camera) {
    // Calculate camera shake and sway based on warp progress
    const time = performance.now() * 0.001; // Time in seconds
    let shakeAmount = 0;

    if (isWarpingIn) {
        // Shake increases as we enter warp
        shakeAmount = warpProgress;
    } else if (isWarping) {
        // Full shake during warp
        shakeAmount = 1.0;
    } else if (isWarpingOut) {
        // Shake decreases as we exit warp
        shakeAmount = warpProgress;
    }

    // Calculate shake offsets using sine waves with different frequencies
    warpShakeOffset.x = Math.sin(time * warpShakeSpeed) * warpShakeIntensity * shakeAmount;
    warpShakeOffset.y = Math.sin(time * warpShakeSpeed * 1.3) * warpShakeIntensity * shakeAmount * 0.7;
    warpShakeOffset.z = Math.sin(time * warpShakeSpeed * 0.8) * warpShakeIntensity * shakeAmount * 0.5;

    // Add slower sway motion
    warpShakeOffset.x += Math.sin(time * warpSwaySpeed) * warpSwayIntensity * shakeAmount;
    warpShakeOffset.y += Math.cos(time * warpSwaySpeed * 0.7) * warpSwayIntensity * shakeAmount * 0.5;

    // Add subtle roll
    warpShakeOffset.roll = Math.sin(time * warpSwaySpeed * 0.5) * warpRollIntensity * shakeAmount;

    // Update rotation to face destination if we have one
    if (warpDestination) {
        updateRotationToDestination(camera);

        // Apply rotation to camera IMMEDIATELY so velocity calculation uses correct direction
        const rotationTargets = getRotationTargets();
        const rotationLerp = 0.08;
        camera.rotation.y += (rotationTargets.targetRotationY - camera.rotation.y) * rotationLerp;
        camera.rotation.x += (rotationTargets.targetRotationX - camera.rotation.x) * rotationLerp;
        camera.rotation.order = 'YXZ';
    }

    if (isWarpingIn) {
        // Accelerating into warp
        warpProgress += warpAcceleration;
        warpSpeed = warpProgress * maxWarpSpeed;

        if (warpProgress >= 1.0) {
            warpProgress = 1.0;
            warpSpeed = maxWarpSpeed;
            isWarpingIn = false;
            isWarping = true;
        }

        // Apply warp speed - now uses updated camera rotation
        const forward = new THREE.Vector3(0, 0, -1);
        forward.applyQuaternion(camera.quaternion);
        velocity.copy(forward).multiplyScalar(warpSpeed);

    } else if (isWarping) {
        // Maintain warp speed
        warpProgress = 1.0;
        warpSpeed = maxWarpSpeed;

        const forward = new THREE.Vector3(0, 0, -1);
        forward.applyQuaternion(camera.quaternion);
        velocity.copy(forward).multiplyScalar(warpSpeed);

    } else if (isWarpingOut) {
        // Decelerating out of warp
        warpProgress -= warpDeceleration;

        if (warpProgress <= 0.0) {
            warpProgress = 0.0;
            warpSpeed = 0;
            isWarpingOut = false;
            forwardThrust = normalThrust * 0.1; // Resume with reduced thrust
        } else {
            warpSpeed = warpProgress * maxWarpSpeed;

            const forward = new THREE.Vector3(0, 0, -1);
            forward.applyQuaternion(camera.quaternion);
            velocity.copy(forward).multiplyScalar(warpSpeed);
        }
    }

    // Update camera position during warp
    if (isWarpingIn || isWarping || isWarpingOut) {
        camera.position.add(velocity);
    }
}

// Get warp status for external access
function getWarpStatus() {
    return {
        isWarping,
        isWarpingIn,
        isWarpingOut,
        warpProgress,
        warpSpeed,
        destination: warpDestination,
        origin: warpOrigin,
        isAligningForWarp,
        shakeOffset: warpShakeOffset
    };
}

// Set warp destination and engage auto-warp
function setWarpDestination(system, cameraPosition) {
    const orbitStatus = getOrbitStatus();

    // Can't warp while orbiting
    if (orbitStatus.isOrbiting || orbitStatus.isEnteringOrbit || orbitStatus.isExitingOrbit) {
        return;
    }

    warpDestination = system;

    // Find closest system as origin
    let closestSystem = null;
    let minDist = Infinity;
    for (const sys of solarSystems) {
        const systemPos = new THREE.Vector3(sys.center.x, sys.center.y, sys.center.z);
        const dist = cameraPosition.distanceTo(systemPos);
        if (dist < minDist) {
            minDist = dist;
            closestSystem = sys;
        }
    }
    warpOrigin = closestSystem;

    isAligningForWarp = true;
    console.log(`Destination set: ${system.name}`);
    console.log('Aligning heading for warp jump...');
}

// Update rotation to face destination
function updateRotationToDestination(camera) {
    if (!warpDestination) return;

    const destinationPos = new THREE.Vector3(
        warpDestination.center.x,
        warpDestination.center.y,
        warpDestination.center.z
    );

    // Calculate direction to destination
    const direction = new THREE.Vector3();
    direction.subVectors(destinationPos, camera.position).normalize();

    // Calculate target rotation angles
    // Yaw (Y-axis rotation): use atan2 with X and Z components
    const targetYaw = Math.atan2(-direction.x, -direction.z);

    // Pitch (X-axis rotation): use atan2 with Y and horizontal distance
    const horizontalDist = Math.sqrt(direction.x * direction.x + direction.z * direction.z);
    const targetPitch = Math.atan2(direction.y, horizontalDist);

    // Get current rotation target values
    const currentTargetY = getTargetRotationY();
    const currentTargetX = getTargetRotationX();

    // Calculate the difference and normalize yaw to [-PI, PI]
    let yawDiff = targetYaw - currentTargetY;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;

    const pitchDiff = targetPitch - currentTargetX;

    // Lerp towards target rotation and SET the values
    const newTargetY = currentTargetY + yawDiff * turnSpeed;
    const newTargetX = currentTargetX + pitchDiff * turnSpeed;

    setRotationTargets(newTargetX, newTargetY);

    // Check if we're aligned (if not already warping)
    // Compare against ACTUAL camera rotation, not target rotation
    if (isAligningForWarp) {
        // Calculate difference between target heading and actual camera rotation
        let actualYawDiff = targetYaw - camera.rotation.y;
        while (actualYawDiff > Math.PI) actualYawDiff -= Math.PI * 2;
        while (actualYawDiff < -Math.PI) actualYawDiff += Math.PI * 2;

        const actualPitchDiff = targetPitch - camera.rotation.x;

        const isAligned = Math.abs(actualYawDiff) < alignmentTolerance && Math.abs(actualPitchDiff) < alignmentTolerance;

        if (isAligned) {
            console.log('Alignment complete - engaging warp drive!');
            isAligningForWarp = false;
            engageWarp();
        }
    }

    // Check if we've arrived at destination (during warp)
    if (isWarping || isWarpingIn || isWarpingOut) {
        const distanceToDestination = camera.position.distanceTo(destinationPos);
        if (distanceToDestination < arrivalDistance) {
            console.log(`Arrived at ${warpDestination.name}`);
            warpDestination = null;
            warpOrigin = null;
            isAligningForWarp = false;
            disengageWarp();
        }
    }
}