// warpShader.js
// Warp tunnel shader for faster-than-light travel effect

// ===== WARP TUNNEL SHADER =====
// Creates a fractal warp tunnel effect for hyperspace travel
const warpVertexShader = `
    varying vec2 vUv;
    varying vec3 vPosition;

    void main() {
        vUv = uv;
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const warpFragmentShader = `
    uniform float time;
    uniform vec2 resolution;
    uniform float intensity;
    uniform float alpha;
    uniform vec3 color1;
    uniform vec3 color2;

    varying vec2 vUv;
    varying vec3 vPosition;

    void main() {
        // Adapted from Shadertoy code
        float s = 0.0, v = 0.0;

        // Convert vUv to fragCoord-like coordinates
        vec2 fragCoord = vUv * resolution;
        vec2 uv = (fragCoord / resolution) * 2.0 - 1.;

        float iTime = time;
        float timeValue = (iTime - 2.0) * 75.0;

        vec3 col = vec3(0);
        vec3 init = vec3(sin(timeValue * 0.0032) * 0.3, 0.35 - cos(timeValue * 0.005) * 0.3, timeValue * 0.002);

        for (int r = 0; r < 100; r++)
        {
            vec3 p = init + s * vec3(uv, 0.05);
            p.z = fract(p.z);
            // Thanks to Kali's little chaotic loop...
            for (int i = 0; i < 10; i++) p = abs(p * 2.04) / dot(p, p) - 0.9;
            v += pow(dot(p, p), 0.7) * 0.06;
            col += vec3(v * 0.2 + 0.4, 12. - s * 2., 0.1 + v * 1.) * v * 0.00003;
            s += 0.01;
        }

        vec3 finalColor = vec3(tanh(col.r), tanh(col.g), tanh(col.b));

        // Apply custom colors
        finalColor *= mix(color1, color2, length(finalColor) * 0.5);

        // Apply intensity
        finalColor *= intensity;

        gl_FragColor = vec4(tanh(finalColor), alpha);
    }
`;

// Create warp tunnel material
function createWarpMaterial(intensity = 1.0) {
    return new THREE.ShaderMaterial({
        vertexShader: warpVertexShader,
        fragmentShader: warpFragmentShader,
        uniforms: {
            time: { value: 0 },
            resolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
            intensity: { value: intensity },
            alpha: { value: 0.0 },
            color1: { value: new THREE.Color(0xffffff) }, // Purple
            color2: { value: new THREE.Color(0x44ffff) }  // Cyan
        },
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false
    });
}

// Create warp plane mesh (positioned in front of camera)
function createWarpPlane(distance = 10, size = 20) {
    const geometry = new THREE.PlaneGeometry(size, size);
    const material = createWarpMaterial(1.0);
    const warpPlane = new THREE.Mesh(geometry, material);

    // Position in front of camera
    warpPlane.position.z = -distance;

    // Make it invisible by default
    warpPlane.visible = false;

    return warpPlane;
}

// Update warp shader
function updateWarpShader(warpPlane, time, intensity = 1.0, alpha = 1.0) {
    if (warpPlane && warpPlane.material.uniforms) {
        warpPlane.material.uniforms.time.value = time;
        warpPlane.material.uniforms.intensity.value = intensity;
        warpPlane.material.uniforms.alpha.value = alpha;

        // Update resolution in case of window resize
        warpPlane.material.uniforms.resolution.value.set(
            window.innerWidth,
            window.innerHeight
        );
    }
}

// Store all shader-enabled objects for easy updating
const shaderObjects = {
    planets: [],
    suns: [],
    starfield: null,
    rings: [],
    atmospheres: [],
    warpPlane: null,
}
