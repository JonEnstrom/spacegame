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