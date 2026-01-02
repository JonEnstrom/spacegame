// thrusterShader.js
// Animated engine thruster/exhaust shader

const thrusterVertexShader = `
    varying vec2 vUv;
    varying vec3 vPosition;
    varying vec3 vNormal;

    void main() {
        vUv = uv;
        vPosition = position;
        vNormal = normalize(normalMatrix * normal);

        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const thrusterFragmentShader = `
    uniform float time;
    uniform vec3 thrustColor;
    uniform float intensity;

    varying vec2 vUv;
    varying vec3 vPosition;
    varying vec3 vNormal;

    // Hash function for noise
    float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }

    // 3D noise
    float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);

        return mix(
            mix(mix(hash(i + vec3(0, 0, 0)), hash(i + vec3(1, 0, 0)), f.x),
                mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
            mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
                mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
            f.z
        );
    }

    // Fractal Brownian Motion
    float fbm(vec3 p) {
        float value = 0.0;
        float amplitude = 0.5;

        for (int i = 0; i < 4; i++) {
            value += amplitude * noise(p);
            p *= 2.0;
            amplitude *= 0.5;
        }
        return value;
    }

    void main() {
        // Use UV coordinates - v goes from 0 (front/nozzle) to 1 (back/exhaust tip)
        float uvV = vUv.y;
        float uvU = vUv.x;

        // Distance from center (radial)
        float radial = abs(uvU - 0.5) * 2.0;

        // Create flowing noise pattern
        vec3 noiseCoord = vec3(uvU * 3.0, uvV * 5.0 - time * 2.0, time * 0.5);
        float n = fbm(noiseCoord);

        // Core brightness (brightest at nozzle, fades toward exhaust tip)
        float coreBrightness = (1.0 - uvV) * (1.0 - radial * 0.8);
        coreBrightness = pow(coreBrightness, 1.5);

        // Turbulent edges
        float turbulence = n * (1.0 - radial);
        turbulence *= smoothstep(0.0, 0.3, uvV); // Only show turbulence after nozzle

        // Plasma flickering
        float flicker = sin(time * 10.0 + uvV * 20.0) * 0.1 + 0.9;

        // Combine effects
        float brightness = (coreBrightness + turbulence * 0.5) * flicker;
        brightness = clamp(brightness, 0.0, 1.0);

        // Color gradient - hot white/blue at nozzle, to orange/red at tip
        vec3 hotColor = vec3(1.0, 1.0, 1.0);  // White hot
        vec3 midColor = vec3(0.3, 0.7, 1.0);   // Blue plasma
        vec3 coolColor = vec3(1.0, 0.4, 0.1);  // Orange exhaust

        vec3 color;
        if (uvV < 0.3) {
            color = mix(hotColor, midColor, uvV / 0.3);
        } else {
            color = mix(midColor, coolColor, (uvV - 0.3) / 0.7);
        }

        // Mix with thrust color
        color = mix(color, thrustColor, 0.3);

        // Apply brightness
        color *= brightness * intensity;

        // Add core glow
        float coreGlow = (1.0 - radial) * (1.0 - uvV * 0.7);
        coreGlow = pow(coreGlow, 3.0);
        color += coreGlow * vec3(0.5, 0.8, 1.0);

        // Fade out at the exhaust tip
        float alpha = brightness * smoothstep(1.0, 0.6, uvV);
        alpha = clamp(alpha, 0.0, 0.95);

        gl_FragColor = vec4(color, alpha);
    }
`;

// Create thruster material
function createThrusterMaterial(color = 0x00aaff, intensity = 1.5) {
    const thrustColor = new THREE.Color(color);

    return new THREE.ShaderMaterial({
        vertexShader: thrusterVertexShader,
        fragmentShader: thrusterFragmentShader,
        uniforms: {
            time: { value: 0 },
            thrustColor: { value: thrustColor },
            intensity: { value: intensity }
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
    });
}

// Create thruster cone geometry
function createThrusterCone(length = 3.0, radiusTop = 0.5) {
    const geometry = new THREE.ConeGeometry(radiusTop, length, 8, 4);
    // Rotate so it points backwards (in +Z direction for ship)
    geometry.rotateX(-Math.PI / 2);
    // Move so the narrow end is at origin
    geometry.translate(0, 0, length / 2);
    return geometry;
}
