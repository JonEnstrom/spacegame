// celestial.js
// Celestial object creation and management

// Arrays to store celestial objects
const planets = [];
const solarSystems = [];

// Track current starfield and its system
let currentStarfieldSystem = null;
const starfieldRange = 6000; // Distance at which starfield is visible
let lastLoggedState = null; // Prevent console spam

// Create starfield at a specific position (using enhanced shader from shaders.js)
function createStarfieldAt(position) {
    const starfield = createEnhancedStarfield();
    starfield.position.set(position.x, position.y, position.z);
    shaderObjects.starfield = starfield;
    return starfield;
}

// Update local starfield based on camera position
function updateLocalStarfield(cameraPosition) {
    // Find closest solar system
    let closestSystem = null;
    let minDist = Infinity;

    for (const system of solarSystems) {
        const systemPos = new THREE.Vector3(
            system.center.x,
            system.center.y,
            system.center.z
        );
        const dist = cameraPosition.distanceTo(systemPos);

        if (dist < minDist) {
            minDist = dist;
            closestSystem = system;
        }
    }

    // Check if we should have a starfield
    const shouldHaveStarfield = minDist < starfieldRange;

    if (shouldHaveStarfield) {
        // We're in range of a system
        if (!currentStarfieldSystem || currentStarfieldSystem !== closestSystem) {
            // Remove old starfield if it exists
            if (shaderObjects.starfield) {
                scene.remove(shaderObjects.starfield);
                shaderObjects.starfield = null;
            }

            // Create new starfield centered at this system
            const starfield = createStarfieldAt(closestSystem.center);
            scene.add(starfield);
            currentStarfieldSystem = closestSystem;

            const logMsg = `Entering starfield of ${closestSystem.name}`;
            if (lastLoggedState !== logMsg) {
                console.log(logMsg);
                lastLoggedState = logMsg;
            }
        }
    } else {
        // We're out of range - remove starfield if it exists
        if (shaderObjects.starfield) {
            scene.remove(shaderObjects.starfield);
            shaderObjects.starfield = null;
            currentStarfieldSystem = null;

            const logMsg = 'Leaving local starfield - entering deep space';
            if (lastLoggedState !== logMsg) {
                console.log(logMsg);
                lastLoggedState = logMsg;
            }
        }
    }
}

// Create a planet
function createPlanet(scene, name, radius, color, position, systemName, hasRings = false, hasShips = false) {
    const geometry = new THREE.SphereGeometry(radius, 64, 64);
    
    // Use custom shader material for beautiful planet rendering
    const material = createPlanetMaterial(color);
    
    const planet = new THREE.Mesh(geometry, material);
    planet.position.set(position.x, position.y, position.z);
    
    planet.rotation.x = Math.random() * Math.PI;
    planet.rotation.z = Math.random() * Math.PI;
    
    // Store planet data
    planet.userData = {
        name: name,
        type: 'planet',
        systemName: systemName,
        resources: generateResources(),
        ships: hasShips ? generateShipsData() : [],
        originalColor: color,
        originalEmissive: 0x000000,
        radius: radius
    };
    
    scene.add(planet);
    
    // Add atmospheric glow layer
    const atmosphereGlow = createAtmosphereGlow(radius, color);
    planet.add(atmosphereGlow);

    // Add rings with enhanced shader if specified
    if (hasRings) {
        const ringGeometry = new THREE.RingGeometry(radius * 1.5, radius * 2.5, 64);
        
        // Use the new shader-based ring material for realistic gas rings
        const ringMaterial = createRingMaterial(0xccaa88, 0.6, 1.0);
        
        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        ring.rotation.x = Math.PI / 2;
        planet.add(ring);
        
        // Track ring for shader updates
        shaderObjects.rings.push(ring);
    }

    // Create orbiting ships if specified
    if (hasShips) {
        const numOrbitingShips = Math.floor(Math.random() * 3) + 1;
        for (let i = 0; i < numOrbitingShips; i++) {
            const ship = createTradeShip();

            // MODIFIED: Make ship orbit distance proportional to the planet's radius
            const orbitDist = radius * 1.1 + (i * 15);
            const angle = (Math.PI * 2 / numOrbitingShips) * i;

            // Preserve existing userData (like thrusters) and add orbit data
            ship.userData = {
                ...ship.userData,
                orbitPlanet: planet,
                orbitRadius: orbitDist,
                orbitAngle: angle,
                orbitSpeed: 0.0003 + Math.random() * 0.0002,
                orbitHeight: (Math.random() - 0.5) * 10,
                isMerchant: true,
                name: generateMerchantName(),
                inventory: generateMerchantInventory()
            };

            scene.add(ship);
            tradeShips.push(ship);
        }
    }

    // Track planet for shader updates
    shaderObjects.planets.push(planet);
    planets.push(planet);
    return planet;
}

// Create a sun
function createSun(scene, radius, position) {
    const geometry = new THREE.SphereGeometry(radius, 32, 32);
    
    // Use custom shader material for ultra-realistic animated sun
    const material = createSunMaterial(0xffff00, 2.5);
    
    const sun = new THREE.Mesh(geometry, material);
    sun.position.set(position.x, position.y, position.z);
    // Add more intense point light at sun's position
    const light = new THREE.PointLight(0xffffaa, 3, 2500);
    light.position.copy(sun.position);
    scene.add(light);
    
    scene.add(sun);
    
    // Track sun for shader updates
    shaderObjects.suns.push(sun);
    
    return sun;
}

// Create a solar system
function createSolarSystem(scene, name, centerPosition, numPlanets) {
    const system = {
        name: name,
        center: centerPosition,
        sun: null,
        planets: []
    };

    // Create sun
    system.sun = createSun(scene, 500, centerPosition);

    // Create planets around the sun
    const colors = [0x4488ff, 0xff8844, 0x88ff44, 0xffaa44, 0xff4488, 0x8844ff, 0x44ffff];
    const names = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta'];
    
    for (let i = 0; i < numPlanets; i++) {
        const angle = (Math.PI * 2 / numPlanets) * i;
        
        // MODIFIED: Increased the base distance and the spacing between planets
        const distance = 800 + (i * 450);
        
        const x = centerPosition.x + Math.cos(angle) * distance;
        const z = centerPosition.z + Math.sin(angle) * distance;
        const y = centerPosition.y + (Math.random() - 0.5) * 100;
        
        const baseRadius = 35; // A base size for a planet
        const scale = 2 + Math.random() * 3; // A random scale factor between 2 and 5
        const radius = baseRadius * scale;

        const color = colors[i % colors.length];
        const planetName = `${name} ${names[i % names.length]}`;
        const hasRings = Math.random() > 0.7;
        const hasShips = Math.random() > 0.4; // 40% chance of having ships
        
        const planet = createPlanet(
            scene,
            planetName,
            radius,
            color,
            { x, y, z },
            name,
            hasRings,
            hasShips
        );
        
        system.planets.push(planet);
    }

    solarSystems.push(system);
    return system;
}

// Determine which solar system the camera is in
function getCurrentSystem(cameraPosition) {
    let closestSystem = solarSystems[0];
    let minDist = cameraPosition.distanceTo(new THREE.Vector3(
        closestSystem.center.x,
        closestSystem.center.y,
        closestSystem.center.z
    ));

    for (let i = 1; i < solarSystems.length; i++) {
        const dist = cameraPosition.distanceTo(new THREE.Vector3(
            solarSystems[i].center.x,
            solarSystems[i].center.y,
            solarSystems[i].center.z
        ));
        if (dist < minDist) {
            minDist = dist;
            closestSystem = solarSystems[i];
        }
    }

    // If too far from any system, indicate deep space
    if (minDist > starfieldRange) {
        return 'DEEP SPACE';
    }

    return closestSystem.name;
}

// Check if player is in deep space (no local starfield)
function isInDeepSpace() {
    return currentStarfieldSystem === null;
}

// Generate random merchant name
function generateMerchantName() {
    const prefixes = ['Captain', 'Trader', 'Merchant', 'Commander', 'Pilot'];
    const names = ['Zara', 'Krix', 'Vex', 'Orion', 'Nova', 'Rex', 'Luna', 'Atlas', 'Shen', 'Kai'];
    const suffixes = ['the Wanderer', 'of the Void', 'the Bold', 'Starborne', 'the Wise'];

    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const name = names[Math.floor(Math.random() * names.length)];
    const suffix = Math.random() > 0.5 ? ' ' + suffixes[Math.floor(Math.random() * suffixes.length)] : '';

    return `${prefix} ${name}${suffix}`;
}

// Generate random merchant inventory
function generateMerchantInventory() {
    const inventory = new Array(20).fill(null);
    const itemKeys = Object.keys(ITEM_TYPES);

    // Generate 5-10 random items
    const numItems = Math.floor(Math.random() * 6) + 5;

    for (let i = 0; i < numItems && i < 20; i++) {
        const randomItemKey = itemKeys[Math.floor(Math.random() * itemKeys.length)];
        const item = ITEM_TYPES[randomItemKey];
        const quantity = item.stackable ? Math.floor(Math.random() * 10) + 1 : 1;

        inventory[i] = {
            itemId: randomItemKey,
            quantity: quantity
        };
    }

    return inventory;
}

// Rotate planets and update suns
function updateCelestialObjects(camera) {
    const time = Date.now() * 0.001; // Convert to seconds

    // Rotate planets slowly (very slow spin for realism)
    planets.forEach(planet => {
        planet.rotation.y += 0.0001; // 10x slower
    });

    // Update shader uniforms for animation
    if (solarSystems.length > 0) {
        // Use first system's sun as main light source for planet shaders
        const mainSunPos = solarSystems[0].sun.position;
        updatePlanetShaders(shaderObjects.planets, time, mainSunPos);
    }

    // Update sun shaders for surface animation
    updateSunShaders(shaderObjects.suns, time, camera);

    // Update ring shaders for animation
    updateRingShaders(shaderObjects.rings, time);

    updateAtmosphereGlows(shaderObjects.atmospheres, time);


    // Update starfield twinkling
    if (shaderObjects.starfield) {
        updateStarfieldShader(shaderObjects.starfield, time);
    }
}