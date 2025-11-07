// celestial.js
// Celestial object creation and management

// Arrays to store celestial objects
const planets = [];
const solarSystems = [];

// Create starfield (using enhanced shader from shaders.js)
function createStarfield() {
    const starfield = createEnhancedStarfield();
    shaderObjects.starfield = starfield;
    return starfield;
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
            
            ship.userData = {
                orbitPlanet: planet,
                orbitRadius: orbitDist,
                orbitAngle: angle,
                orbitSpeed: 0.0003 + Math.random() * 0.0002,
                orbitHeight: (Math.random() - 0.5) * 10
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
        
        // MODIFIED: Scale planets between 2x and 5x their original size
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

    return closestSystem.name;
}

// Rotate planets and pulse suns
function updateCelestialObjects() {
    const time = Date.now() * 0.001; // Convert to seconds
    
    // Rotate planets
    planets.forEach(planet => {
        planet.rotation.y += 0.001;
    });

    // Pulse the suns (scale effect)
    solarSystems.forEach(system => {
        const sunScale = 1 + Math.sin(time * 1.5) * 0.04;
        system.sun.scale.set(sunScale, sunScale, sunScale);
    });
    
    // Update shader uniforms for animation
    if (solarSystems.length > 0) {
        // Use first system's sun as main light source for planet shaders
        const mainSunPos = solarSystems[0].sun.position;
        updatePlanetShaders(shaderObjects.planets, time, mainSunPos);
    }
    
    // Update sun shaders for surface animation
    updateSunShaders(shaderObjects.suns, time);
    
    // Update ring shaders for animation
    updateRingShaders(shaderObjects.rings, time);

    updateAtmosphereGlows(shaderObjects.atmospheres, time);

    
    // Update starfield twinkling
    if (shaderObjects.starfield) {
        updateStarfieldShader(shaderObjects.starfield, time);
    }
}