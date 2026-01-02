// ships.js
// Trade ship creation and management

// Array to store all trade ships
const tradeShips = [];

// Create a trade ship model
function createTradeShip() {
    const shipGroup = new THREE.Group();

    // Main hull (elongated box)
    const hullGeometry = new THREE.BoxGeometry(3, 2, 8);
    const hullMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x888888,
        metalness: 0.7,
        roughness: 0.3
    });
    const hull = new THREE.Mesh(hullGeometry, hullMaterial);
    shipGroup.add(hull);

    // Cockpit (smaller box at front)
    const cockpitGeometry = new THREE.BoxGeometry(2, 1.5, 2);
    const cockpitMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x4488ff,
        metalness: 0.6,
        roughness: 0.4,
        emissive: 0x2244aa,
        emissiveIntensity: 0.3
    });
    const cockpit = new THREE.Mesh(cockpitGeometry, cockpitMaterial);
    cockpit.position.set(0, 0.5, -4);
    shipGroup.add(cockpit);

    // Engines (two cylinders at back)
    const engineGeometry = new THREE.CylinderGeometry(0.5, 0.7, 2, 8);
    const engineMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x333333,
        metalness: 0.8,
        roughness: 0.2
    });
    
    const engine1 = new THREE.Mesh(engineGeometry, engineMaterial);
    engine1.rotation.x = Math.PI / 2;
    engine1.position.set(-1.2, -0.5, 4);
    shipGroup.add(engine1);

    const engine2 = new THREE.Mesh(engineGeometry, engineMaterial);
    engine2.rotation.x = Math.PI / 2;
    engine2.position.set(1.2, -0.5, 4);
    shipGroup.add(engine2);

    // Thruster exhaust with shader
    const thrusterGeometry = createThrusterCone(4.0, 0.7, 0.4);
    const thrusterMaterial1 = createThrusterMaterial(0x00bbff, 2.0);
    const thrusterMaterial2 = createThrusterMaterial(0x00bbff, 2.0);

    const thruster1 = new THREE.Mesh(thrusterGeometry, thrusterMaterial1);
    thruster1.position.set(-1.2, -0.5, 5);
    shipGroup.add(thruster1);

    const thruster2 = new THREE.Mesh(thrusterGeometry, thrusterMaterial2);
    thruster2.position.set(1.2, -0.5, 5);
    shipGroup.add(thruster2);

    // Store thrusters for shader updates
    shipGroup.userData.thrusters = [thruster1, thruster2];

    // Wings
    const wingGeometry = new THREE.BoxGeometry(8, 0.3, 3);
    const wingMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x666666,
        metalness: 0.6,
        roughness: 0.4
    });
    const wings = new THREE.Mesh(wingGeometry, wingMaterial);
    wings.position.set(0, 0, 1);
    shipGroup.add(wings);

    return shipGroup;
}

// Update orbiting trade ships
function updateTradeShips() {
    const time = Date.now() * 0.001;

    tradeShips.forEach(ship => {
        const data = ship.userData;
        if (data.orbitPlanet) {
            data.orbitAngle += data.orbitSpeed;

            const x = data.orbitPlanet.position.x + Math.cos(data.orbitAngle) * data.orbitRadius;
            const y = data.orbitPlanet.position.y + data.orbitHeight;
            const z = data.orbitPlanet.position.z + Math.sin(data.orbitAngle) * data.orbitRadius;

            ship.position.set(x, y, z);

            // Make ship face direction of travel
            ship.lookAt(
                data.orbitPlanet.position.x + Math.cos(data.orbitAngle - 0.1) * data.orbitRadius,
                y,
                data.orbitPlanet.position.z + Math.sin(data.orbitAngle - 0.1) * data.orbitRadius
            );
        }

        // Update thruster shaders
        if (data.thrusters) {
            data.thrusters.forEach(thruster => {
                if (thruster.material.uniforms) {
                    thruster.material.uniforms.time.value = time;
                }
            });
        }
    });
}