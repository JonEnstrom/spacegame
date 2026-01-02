// shaderUpdates.js
// Update functions for all shaders

// ===== UPDATE FUNCTIONS =====
// Call these in your animation loop

// Update all planet shaders (to animate surface and lighting)
function updatePlanetShaders(planets, time, sunPosition) {
    planets.forEach(planet => {
        if (planet.material.uniforms) {
            planet.material.uniforms.time.value = time;
            if (sunPosition) {
                planet.material.uniforms.lightPosition.value.copy(sunPosition);
            }
        }
    });
}

// Update all sun shaders (for animation)
function updateSunShaders(suns, time, camera) {
    suns.forEach(sun => {
        if (sun.material.uniforms) {
            sun.material.uniforms.time.value = time;
        }
    });
}

// Update starfield (for twinkling)
function updateStarfieldShader(starfield, time) {
    if (starfield.material.uniforms) {
        starfield.material.uniforms.time.value = time;
    }
}

// Update ring shaders (for animation)
function updateRingShaders(rings, time) {
    rings.forEach(ring => {
        if (ring.material.uniforms && ring.material.uniforms.time) {
            ring.material.uniforms.time.value = time;
        }
    });
}

// Update atmosphere glows (for animated haze)
function updateAtmosphereGlows(atmospheres, time) {
    atmospheres.forEach(atmosphere => {
        if (atmosphere.material.uniforms && atmosphere.material.uniforms.time) {
            atmosphere.material.uniforms.time.value = time;
        }
    });
}

// Enhanced starfield update for warp effect (star stretching)
function updateStarfieldWarp(starfield, warpIntensity) {
    if (starfield && starfield.geometry && starfield.geometry.attributes.size) {
        const sizes = starfield.geometry.attributes.size.array;
        const originalSizes = starfield.userData.originalSizes || sizes.slice();

        if (!starfield.userData.originalSizes) {
            starfield.userData.originalSizes = originalSizes;
        }

        // Stretch stars during warp
        for (let i = 0; i < sizes.length; i++) {
            sizes[i] = originalSizes[i] * (1.0 + warpIntensity * 2.0);
        }

        starfield.geometry.attributes.size.needsUpdate = true;
    }
}

