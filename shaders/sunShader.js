// sunShader.js
// Fractal noise sun shader with corona

const sunVertexShader = `
    varying vec3 vNormal;
    varying vec3 vPosition;
    varying vec3 vViewPosition;

    void main() {
        vNormal = normalize(normalMatrix * normal);
        vPosition = position;

        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPosition.xyz;

        gl_Position = projectionMatrix * mvPosition;
    }
`;

const sunFragmentShader = `
    uniform float time;
    uniform float intensity;

    varying vec3 vNormal;
    varying vec3 vPosition;
    varying vec3 vViewPosition;

    // Constants
    const int fractalIterations = 4;
    const float fractalScale = 10.0;
    const float fractalFreq = 2.0;
    const float sunBrightness = 0.60;
    const float redMean = 0.55;
    const float greenMean = 0.15;
    const float blueMean = 0.0;
    const vec3 coronaCol = vec3(0.8, 0.5, 0.1);
    const float coronaDropOff = 15.0;

    // Hash function
    float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }

    // 3D hash noise with smoothstep
    float hashNoise3(vec3 x) {
        vec3 p = floor(x);
        vec3 fr = fract(x);
        fr = fr * fr * (3.0 - 2.0 * fr); // smoothstep

        return mix(
            mix(
                mix(hash(p), hash(p + vec3(1.0, 0.0, 0.0)), fr.x),
                mix(hash(p + vec3(0.0, 1.0, 0.0)), hash(p + vec3(1.0, 1.0, 0.0)), fr.x),
                fr.y
            ),
            mix(
                mix(hash(p + vec3(0.0, 0.0, 1.0)), hash(p + vec3(1.0, 0.0, 1.0)), fr.x),
                mix(hash(p + vec3(0.0, 1.0, 1.0)), hash(p + vec3(1.0, 1.0, 1.0)), fr.x),
                fr.y
            ),
            fr.z
        );
    }

    // Fractal noise with octaves
    float fractalNoise3(vec3 pos) {
        float acc = 0.0;
        float scale = 1.0;
        for(int n = 0; n < fractalIterations; n++) {
            acc += hashNoise3(scale * pos) / scale;
            scale *= 2.0;
        }
        return acc / 2.0;
    }

    // Color mapping for sun using Gaussian distributions
    vec3 colorSun(float x) {
        vec3 result = vec3(0.0);
        result.x = exp(-(x - redMean) * (x - redMean) * 16.0);
        result.y = exp(-(x - greenMean) * (x - greenMean) * 16.0);
        // Add extra red when there's significant green
        if(result.y > 0.5) result.x += result.y;
        return result;
    }

    void main() {
        // Use normalized position as surface normal
        vec3 n = normalize(vPosition);

        // Sample fractal noise with time animation
        float timeOffset = 0.3 + 0.2 * sin(fractalFreq * time);
        vec3 noisePos = fractalScale * n + timeOffset + fractalFreq * vec3(time + 13.0);
        float f = fractalNoise3(noisePos);

        // Get sun color from noise value
        vec3 col = colorSun(f);

        // Add directional shading (darker on edges facing away)
        vec3 viewDir = normalize(vViewPosition);
        float ndotv = dot(viewDir, vNormal);
        col += ndotv * (1.0 - sunBrightness);

        // Corona effect at edges using fresnel
        float fresnel = 1.0 - abs(ndotv);
        fresnel = pow(fresnel, 2.0);

        // Apply corona glow with exponential falloff
        vec3 corona = pow(coronaCol, vec3(coronaDropOff * (1.0 - fresnel)));
        col += corona * fresnel * 0.5;

        // Apply intensity multiplier
        col *= intensity;

        // Clamp to reasonable values
        col = clamp(col, 0.0, 2.0);

        gl_FragColor = vec4(col, 1.0);
    }
`;

// Create sun material
function createSunMaterial(color, intensity = 2.5) {
    return new THREE.ShaderMaterial({
        vertexShader: sunVertexShader,
        fragmentShader: sunFragmentShader,
        uniforms: {
            time: { value: 0 },
            intensity: { value: intensity }
        },
        lights: false
    });
}
